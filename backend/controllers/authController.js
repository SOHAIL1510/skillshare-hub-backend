const jwt = require("jsonwebtoken");
const User = require("../models/User");
const HttpError = require("../utils/HttpError");
const { jwtSecret, jwtExpiresIn } = require("../config/env");

const signToken = (user) =>
  jwt.sign({ id: user._id.toString() }, jwtSecret, { expiresIn: jwtExpiresIn, algorithm: "HS256" });

exports.register = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) throw new HttpError(400, "Name, email and password are required");

  const user = await User.create({ name: String(name), email: String(email), password: String(password) });
  res.status(201).json({ token: signToken(user), user });
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw new HttpError(400, "Email and password are required");

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(String(password)))) {
    throw new HttpError(401, "Invalid email or password");
  }
  res.json({ token: signToken(user), user });
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};

exports.updateMe = async (req, res) => {
  const { name, bio, skills } = req.body || {};
  if (name !== undefined) req.user.name = String(name);
  if (bio !== undefined) req.user.bio = String(bio);
  if (skills !== undefined) {
    if (!Array.isArray(skills)) throw new HttpError(400, "Skills must be an array");
    req.user.skills = skills.slice(0, 20).map(String);
  }
  await req.user.save();
  res.json({ user: req.user });
};
