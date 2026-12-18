const mongoose = require("mongoose");
const Session = require("../models/Session");
const HttpError = require("../utils/HttpError");

const EDITABLE_FIELDS = ["title", "category", "description", "datetime", "durationMinutes", "mode", "location", "capacity"];
const HOST_FIELDS = "name bio skills"; // never expose emails publicly
const ATTENDEE_FIELDS = "name";

const pick = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function findSessionOr404(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Session not found");
  const session = await Session.findById(id);
  if (!session) throw new HttpError(404, "Session not found");
  return session;
}

// Only the host and attendees may see where a session happens (meeting links, addresses).
function toPublic(session, user) {
  const json = session.toJSON();
  const uid = user?._id?.toString();
  // Works whether host/attendees are populated documents or raw ObjectIds (both expose _id).
  const idOf = (x) => (x?._id ?? x)?.toString();
  const isHost = uid && idOf(session.host) === uid;
  const attending = uid && session.attendees.some((a) => idOf(a) === uid);
  const canSeeLocation = isHost || attending;
  if (!canSeeLocation) {
    json.hasLocation = Boolean(json.location);
    delete json.location;
  }
  return json;
}

const populate = (doc) =>
  doc.populate([
    { path: "host", select: HOST_FIELDS },
    { path: "attendees", select: ATTENDEE_FIELDS },
  ]);

exports.getMeta = (req, res) => {
  res.json({ categories: Session.CATEGORIES, modes: Session.MODES });
};

exports.listSessions = async (req, res) => {
  const { q, category, mode, upcoming, host, attendee, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (category) filter.category = String(category);
  if (mode) filter.mode = String(mode);
  if (upcoming === "true") filter.datetime = { $gte: new Date() };
  if (host) {
    if (!mongoose.isValidObjectId(host)) throw new HttpError(400, "Invalid host");
    filter.host = host;
  }
  if (attendee) {
    if (!mongoose.isValidObjectId(attendee)) throw new HttpError(400, "Invalid attendee");
    filter.attendees = attendee;
  }
  if (q) {
    const rx = new RegExp(escapeRegex(String(q).slice(0, 100)), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Session.find(filter)
      .sort({ datetime: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("host", HOST_FIELDS),
    Session.countDocuments(filter),
  ]);

  res.json({
    items: items.map((s) => toPublic(s, req.user)),
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
  });
};

exports.getSession = async (req, res) => {
  const session = await findSessionOr404(req.params.id);
  await populate(session);
  res.json(toPublic(session, req.user));
};

exports.createSession = async (req, res) => {
  const data = pick(req.body || {}, EDITABLE_FIELDS);
  if (data.datetime && new Date(data.datetime) < new Date()) {
    throw new HttpError(400, "Session must be scheduled in the future");
  }
  const session = await Session.create({ ...data, host: req.user._id });
  await populate(session);
  res.status(201).json(toPublic(session, req.user));
};

exports.updateSession = async (req, res) => {
  const session = await findSessionOr404(req.params.id);
  if (!session.host.equals(req.user._id)) throw new HttpError(403, "Only the host can edit this session");

  const updates = pick(req.body || {}, EDITABLE_FIELDS);
  if (updates.capacity !== undefined && Number(updates.capacity) < session.attendees.length) {
    throw new HttpError(400, "Capacity cannot be lower than the current number of attendees");
  }
  session.set(updates);
  await session.save();
  await populate(session);
  res.json(toPublic(session, req.user));
};

exports.deleteSession = async (req, res) => {
  const session = await findSessionOr404(req.params.id);
  if (!session.host.equals(req.user._id)) throw new HttpError(403, "Only the host can delete this session");
  await session.deleteOne();
  res.status(204).end();
};

exports.joinSession = async (req, res) => {
  const existing = await findSessionOr404(req.params.id);
  if (existing.host.equals(req.user._id)) throw new HttpError(400, "You are hosting this session");
  if (existing.datetime < new Date()) throw new HttpError(400, "This session has already started");
  if (existing.attendees.some((a) => a.equals(req.user._id))) {
    throw new HttpError(409, "You have already joined this session");
  }

  // Atomic update so two people can't take the last spot at once.
  const session = await Session.findOneAndUpdate(
    {
      _id: existing._id,
      attendees: { $ne: req.user._id },
      $expr: { $lt: [{ $size: "$attendees" }, "$capacity"] },
    },
    { $push: { attendees: req.user._id } },
    { new: true }
  );
  if (!session) throw new HttpError(409, "This session is full");
  await populate(session);
  res.json(toPublic(session, req.user));
};

exports.leaveSession = async (req, res) => {
  await findSessionOr404(req.params.id);
  const session = await Session.findByIdAndUpdate(
    req.params.id,
    { $pull: { attendees: req.user._id } },
    { new: true }
  );
  await populate(session);
  res.json(toPublic(session, req.user));
};
