const mongoose = require("mongoose");
const Attendance = require("../models/attendance.model");
const Employee = require("../models/employee.Model");
const ApiError = require("../utils/ApiError");
const {
  TIME_ZONE,
  getOfficeDate,
  isLate,
  isDayOff,
  addDays,
  isRealDay,
} = require("../utils/officeTime");

const STATUSES = Attendance.schema.path("status").enumValues;

const formatRecord = (record) => ({
  date: record.date,
  checkIn: record.checkIn,
  checkOut: record.checkOut,
  status: record.status,
});

// days before the first record of the company are unknown, not absences
const getFirstDay = async () =>
  (await Attendance.findOne().sort({ date: 1 }))?.date;

// a past working day without a record, after the person joined
const isAbsence = (day, employee, firstDay, today) =>
  Boolean(firstDay) &&
  day >= firstDay &&
  day >= getOfficeDate(employee.createdAt) &&
  day < today &&
  !isDayOff(day);

const getMyAttendanceService = async (employee, month) => {
  const today = getOfficeDate();
  const selected = month || today.slice(0, 7);

  if (!isRealDay(`${selected}-01`)) throw new ApiError(400, "Invalid month");

  const records = await Attendance.find({
    employee: employee._id,
    date: { $gte: `${selected}-01`, $lte: `${selected}-31` },
  });
  const byDate = new Map(records.map((record) => [record.date, record]));
  const firstDay = await getFirstDay();
  const result = [];

  for (
    let day = `${selected}-01`;
    day.startsWith(selected);
    day = addDays(day, 1)
  ) {
    if (byDate.has(day)) {
      result.push(formatRecord(byDate.get(day)));
    } else if (isAbsence(day, employee, firstDay, today)) {
      result.push({ date: day, checkIn: null, checkOut: null, status: "Absent" });
    }
  }

  return { today, timeZone: TIME_ZONE, records: result.reverse() };
};

const checkInService = async (empId) => {
  const now = new Date();

  try {
    // a day that an admin marked before has a record without a check-in.
    // with a check-in nothing matches, and the unique index refuses a second one
    const record = await Attendance.findOneAndUpdate(
      { employee: empId, date: getOfficeDate(now), checkIn: null },
      { $set: { checkIn: now, status: isLate(now) ? "Late" : "Present" } },
      { upsert: true, returnDocument: "after" }
    );
    return formatRecord(record);
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "You have already checked in today");
    }
    throw error;
  }
};

const checkOutService = async (empId) => {
  const now = new Date();
  const date = getOfficeDate(now);

  const record = await Attendance.findOneAndUpdate(
    { employee: empId, date, checkIn: { $ne: null }, checkOut: null },
    { $set: { checkOut: now } },
    { returnDocument: "after" }
  );

  if (!record) {
    const existing = await Attendance.findOne({ employee: empId, date });
    throw new ApiError(
      409,
      existing?.checkOut
        ? "You have already checked out today"
        : "You haven't checked in today"
    );
  }

  return formatRecord(record);
};

// everyone on one day, for the admin
const getDayAttendanceService = async (date) => {
  const today = getOfficeDate();
  const day = date || today;

  if (!isRealDay(day)) throw new ApiError(400, "Invalid date");

  const [employees, records, firstDay] = await Promise.all([
    Employee.find({ role: "employee", status: "active" })
      .select("name email avatar department createdAt")
      .sort({ name: 1 }),
    Attendance.find({ date: day }),
    getFirstDay(),
  ]);
  const byEmployee = new Map(
    records.map((record) => [String(record.employee), record])
  );

  return {
    date: day,
    today,
    timeZone: TIME_ZONE,
    isDayOff: isDayOff(day),
    records: employees.map((employee) => {
      const { _id, name, email, avatar, department } = employee;
      const record = byEmployee.get(String(_id));

      return {
        employee: { _id, name, email, avatar, department },
        checkIn: record?.checkIn || null,
        checkOut: record?.checkOut || null,
        // null: nothing is known (yet)
        status:
          record?.status ||
          (isAbsence(day, employee, firstDay, today) ? "Absent" : null),
      };
    }),
  };
};

const markAttendanceService = async ({ date, status, employees } = {}) => {
  if (!isRealDay(date)) throw new ApiError(400, "Invalid date");
  if (!STATUSES.includes(status)) throw new ApiError(400, "Invalid status");
  if (
    !Array.isArray(employees) ||
    !employees.length ||
    !employees.every((id) => typeof id === "string" && mongoose.isValidObjectId(id))
  ) {
    throw new ApiError(400, "Choose at least one employee");
  }

  const ids = [...new Set(employees)];
  if ((await Employee.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw new ApiError(404, "Employee not found");
  }

  await Attendance.bulkWrite(
    ids.map((employee) => ({
      updateOne: {
        filter: { employee, date },
        update: { $set: { status } },
        upsert: true,
      },
    }))
  );

  return null;
};

module.exports = {
  getMyAttendanceService,
  checkInService,
  checkOutService,
  getDayAttendanceService,
  markAttendanceService,
};
