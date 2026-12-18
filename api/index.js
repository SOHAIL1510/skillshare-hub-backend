// Vercel serverless entry: runs the Express API from backend/ on /api/*.
// Everything is required through backend/ so packages resolve from backend/node_modules.
const { configError } = require("../backend/config/env");
const { connect } = require("../backend/db");
const app = require("../backend/app");

module.exports = async (req, res) => {
  if (configError) {
    return res.status(503).json({ message: `Server is not configured: ${configError}` });
  }
  try {
    await connect();
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    return res.status(503).json({ message: "Database unavailable. Check MONGO_URI and Atlas network access." });
  }
  return app(req, res);
};
