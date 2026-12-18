require("dotenv").config();

const required = ["MONGO_URI", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);
const isServerless = Boolean(process.env.VERCEL);
let configError = null;

if (missing.length && process.env.NODE_ENV !== "test") {
  configError = `Missing required environment variables: ${missing.join(", ")}`;
} else if (process.env.NODE_ENV === "production" && (process.env.JWT_SECRET || "").length < 32) {
  configError = "JWT_SECRET must be at least 32 characters in production.";
}

if (configError) {
  console.error(configError);
  // A long-running server should refuse to start; a serverless function reports it per request instead.
  if (!isServerless) {
    console.error("Copy backend/.env.example to backend/.env and fill it in.");
    process.exit(1);
  }
}

module.exports = {
  configError,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  port: Number(process.env.PORT) || 5000,
  // Number of reverse proxies in front of the app (e.g. 1 on Render/Heroku), so rate limiting sees real client IPs
  // Vercel sits behind one proxy layer.
  trustProxy: Number(process.env.TRUST_PROXY) || (isServerless ? 1 : 0),
  clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
};
