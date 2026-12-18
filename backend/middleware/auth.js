const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config/env");
const User = require("../models/User");
const HttpError = require("../utils/HttpError");
const asyncHandler = require("../utils/asyncHandler");

async function userFromRequest(req) {
  const header = req.get("Authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new HttpError(401, "Invalid or expired token");
  }

  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, "User no longer exists");
  return user;
}

// Requires a valid token.
const auth = asyncHandler(async (req, res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw new HttpError(401, "Authentication required");
  req.user = user;
  next();
});

// Attaches the user if a valid token is sent; anonymous requests pass through.
auth.optional = asyncHandler(async (req, res, next) => {
  try {
    req.user = await userFromRequest(req);
  } catch {
    req.user = null;
  }
  next();
});

module.exports = auth;
