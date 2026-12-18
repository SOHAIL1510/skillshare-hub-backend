const express = require("express");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const ctrl = require("../controllers/sessionController");

const router = express.Router();

router.get("/meta", ctrl.getMeta);
router.get("/", auth.optional, asyncHandler(ctrl.listSessions));
router.get("/:id", auth.optional, asyncHandler(ctrl.getSession));
router.post("/", auth, asyncHandler(ctrl.createSession));
router.patch("/:id", auth, asyncHandler(ctrl.updateSession));
router.delete("/:id", auth, asyncHandler(ctrl.deleteSession));
router.post("/:id/join", auth, asyncHandler(ctrl.joinSession));
router.post("/:id/leave", auth, asyncHandler(ctrl.leaveSession));

module.exports = router;
