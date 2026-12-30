const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "employees",
      required: true,
    },

    // the day in the office time zone, "YYYY-MM-DD"
    date: {
      type: String,
      required: true,
    },

    checkIn: {
      type: Date,
      default: null,
    },

    checkOut: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: ["Present", "Late", "Absent", "Leave", "Holiday"],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// one record per person per day, also when two requests arrive together
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

const Attendance = mongoose.model("attendances", attendanceSchema);

module.exports = Attendance;
