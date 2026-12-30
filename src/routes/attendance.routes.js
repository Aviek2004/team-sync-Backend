const express = require("express");
const {
  getMyAttendanceController,
  checkInController,
  checkOutController,
  getDayAttendanceController,
  markAttendanceController,
} = require("../controllers/attendance.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");

const router = express.Router();

router.use(authMiddleware);

router.get("/me", roleMiddleware("employee"), getMyAttendanceController);
router.post("/check-in", roleMiddleware("employee"), checkInController);
router.post("/check-out", roleMiddleware("employee"), checkOutController);

router.get("/", roleMiddleware("admin"), getDayAttendanceController);
router.patch("/mark", roleMiddleware("admin"), markAttendanceController);

module.exports = router;
