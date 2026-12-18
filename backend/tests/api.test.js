// Integration tests. Needs a running MongoDB; set TEST_MONGO_URI
// (defaults to a local throwaway database that is dropped afterwards).
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");

const uri = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/skillshare-hub-test";
const future = () => new Date(Date.now() + 86400000).toISOString();

let hostToken, guestToken, sessionId;

before(async () => {
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  await mongoose.model("User").syncIndexes();
});
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("register hashes password and returns token without password", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Host", email: "Host@Example.com", password: "password123" })
    .expect(201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, "host@example.com");
  assert.equal(res.body.user.password, undefined);
  hostToken = res.body.token;

  const stored = await mongoose.model("User").findOne({ email: "host@example.com" }).select("+password");
  assert.notEqual(stored.password, "password123");
});

test("duplicate email is rejected with 409", async () => {
  await request(app)
    .post("/api/auth/register")
    .send({ name: "Dup", email: "host@example.com", password: "password123" })
    .expect(409);
});

test("short password fails validation", async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: "X", email: "x@example.com", password: "short" })
    .expect(400);
  assert.ok(res.body.details.password);
});

test("login works and wrong password is 401", async () => {
  await request(app).post("/api/auth/login").send({ email: "host@example.com", password: "nope-nope" }).expect(401);
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: "host@example.com", password: "password123" })
    .expect(200);
  assert.ok(res.body.token);

  const guest = await request(app)
    .post("/api/auth/register")
    .send({ name: "Guest", email: "guest@example.com", password: "password123" })
    .expect(201);
  guestToken = guest.body.token;
});

test("me requires a valid token", async () => {
  await request(app).get("/api/auth/me").expect(401);
  await request(app).get("/api/auth/me").set("Authorization", "Bearer garbage").expect(401);
  const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${hostToken}`).expect(200);
  assert.equal(res.body.user.name, "Host");
});

test("creating a session requires auth and valid data", async () => {
  const body = { title: "Intro to Rust", category: "Programming", description: "Ownership basics", datetime: future(), mode: "online", capacity: 1, location: "https://meet.example.com/secret" };
  await request(app).post("/api/sessions").send(body).expect(401);
  await request(app).post("/api/sessions").set("Authorization", `Bearer ${hostToken}`).send({ ...body, mode: "telepathy" }).expect(400);

  const res = await request(app).post("/api/sessions").set("Authorization", `Bearer ${hostToken}`).send(body).expect(201);
  assert.equal(res.body.host.name, "Host");
  assert.equal(res.body.spotsLeft, 1);
  assert.equal(res.body.location, "https://meet.example.com/secret", "host sees the link");
  sessionId = res.body.id;
});

test("list supports search and filters", async () => {
  const res = await request(app).get("/api/sessions?q=rust&category=Programming").expect(200);
  assert.equal(res.body.total, 1);
  const none = await request(app).get("/api/sessions?category=Music").expect(200);
  assert.equal(none.body.total, 0);
  await request(app).get("/api/sessions/not-an-id").expect(404);
  assert.equal(res.body.items[0].location, undefined, "anonymous users must not see the link");
  assert.equal(res.body.items[0].hasLocation, true);
  const asGuest = await request(app).get(`/api/sessions/${sessionId}`).set("Authorization", `Bearer ${guestToken}`).expect(200);
  assert.equal(asGuest.body.location, undefined, "non-attendees must not see the link");
});

test("join, capacity and leave", async () => {
  await request(app).post(`/api/sessions/${sessionId}/join`).set("Authorization", `Bearer ${hostToken}`).expect(400);
  const joined = await request(app).post(`/api/sessions/${sessionId}/join`).set("Authorization", `Bearer ${guestToken}`).expect(200);
  assert.equal(joined.body.spotsLeft, 0);
  assert.equal(joined.body.location, "https://meet.example.com/secret", "attendees see the link");
  const guestId = joined.body.attendees[0].id;
  const attending = await request(app).get(`/api/sessions?attendee=${guestId}`).expect(200);
  assert.equal(attending.body.total, 1);
  assert.equal(attending.body.items[0].host.email, undefined, "host email must not leak");
  await request(app).post(`/api/sessions/${sessionId}/join`).set("Authorization", `Bearer ${guestToken}`).expect(409);
  const left = await request(app).post(`/api/sessions/${sessionId}/leave`).set("Authorization", `Bearer ${guestToken}`).expect(200);
  assert.equal(left.body.attendees.length, 0);
});

test("only the host can edit or delete", async () => {
  await request(app).patch(`/api/sessions/${sessionId}`).set("Authorization", `Bearer ${guestToken}`).send({ title: "Hijacked" }).expect(403);
  const res = await request(app).patch(`/api/sessions/${sessionId}`).set("Authorization", `Bearer ${hostToken}`).send({ title: "Rust 101", host: "ignored" }).expect(200);
  assert.equal(res.body.title, "Rust 101");
  await request(app).delete(`/api/sessions/${sessionId}`).set("Authorization", `Bearer ${guestToken}`).expect(403);
  await request(app).delete(`/api/sessions/${sessionId}`).set("Authorization", `Bearer ${hostToken}`).expect(204);
});

test("tokens signed with another algorithm or secret are rejected", async () => {
  const jwt = require("jsonwebtoken");
  const forged = jwt.sign({ id: "000000000000000000000000" }, "wrong-secret");
  await request(app).get("/api/auth/me").set("Authorization", `Bearer ${forged}`).expect(401);
  const none = jwt.sign({ id: "000000000000000000000000" }, null, { algorithm: "none" });
  await request(app).get("/api/auth/me").set("Authorization", `Bearer ${none}`).expect(401);
});

test("query operator injection is neutralised", async () => {
  const res = await request(app).get("/api/sessions?category[$ne]=x").expect(200);
  assert.equal(res.body.total, 0);
  await request(app).post("/api/auth/login").send({ email: { $ne: null }, password: { $ne: null } }).expect(401);
});

test("passwords over 72 bytes are rejected", async () => {
  await request(app)
    .post("/api/auth/register")
    .send({ name: "Long", email: "long@example.com", password: "x".repeat(73) })
    .expect(400);
});

test("unknown api route is a JSON 404", async () => {
  const res = await request(app).get("/api/nope").expect(404);
  assert.equal(res.body.message, "Not found");
});
