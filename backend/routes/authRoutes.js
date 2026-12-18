const express = require("express");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const ctrl = require("../controllers/authController");

const router = express.Router();

router.post("/register", asyncHandler(ctrl.register));
router.post("/login", asyncHandler(ctrl.login));
router.get("/me", auth, asyncHandler(ctrl.me));
router.patch("/me", auth, asyncHandler(ctrl.updateMe));

module.exports = router;
