// Attendance follows the office clock, not the clock of the server or browser.
const TIME_ZONE = process.env.OFFICE_TIME_ZONE || "Asia/Kolkata";

// a check-in after this time counts as late
const LATE_AFTER = process.env.OFFICE_LATE_AFTER || "10:00";

// days without work, 0 is Sunday and 6 is Saturday
const DAYS_OFF = (process.env.OFFICE_DAYS_OFF || "0,6").split(",").map(Number);

const getOfficeDate = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

const isLate = (date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date) > LATE_AFTER;

const isDayOff = (day) =>
  DAYS_OFF.includes(new Date(`${day}T00:00:00Z`).getUTCDay());

const addDays = (day, count) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
};

const isRealDay = (day) =>
  typeof day === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) &&
  addDays(day, 0) === day;

module.exports = {
  TIME_ZONE,
  getOfficeDate,
  isLate,
  isDayOff,
  addDays,
  isRealDay,
};
