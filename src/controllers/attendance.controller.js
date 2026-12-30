const {
  getMyAttendanceService,
  checkInService,
  checkOutService,
  getDayAttendanceService,
  markAttendanceService,
} = require("../services/attendance.service");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const getMyAttendanceController = asyncHandler(async (req, res) => {
  const result = await getMyAttendanceService(req.employee, req.query.month);

  res.status(200).json(new ApiResponse(200, "Attendance fetched", result));
});

const checkInController = asyncHandler(async (req, res) => {
  const record = await checkInService(req.employee._id);

  res.status(201).json(new ApiResponse(201, "Checked in", record));
});

const checkOutController = asyncHandler(async (req, res) => {
  const record = await checkOutService(req.employee._id);

  res.status(200).json(new ApiResponse(200, "Checked out", record));
});

const getDayAttendanceController = asyncHandler(async (req, res) => {
  const result = await getDayAttendanceService(req.query.date);

  res.status(200).json(new ApiResponse(200, "Attendance fetched", result));
});

const markAttendanceController = asyncHandler(async (req, res) => {
  await markAttendanceService(req.body);

  res.status(200).json(new ApiResponse(200, "Attendance updated"));
});

module.exports = {
  getMyAttendanceController,
  checkInController,
  checkOutController,
  getDayAttendanceController,
  markAttendanceController,
};
