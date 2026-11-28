const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true },
    studentName: { type: String, required: true },
    class: { type: String, required: true },
    section: { type: String, required: true, default: 'A' },
    date: { type: String, required: true }, // ISO date string e.g. "2026-11-22"
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late', 'Excused'],
      required: true,
      default: 'Present'
    },
    takenBy: { type: String, required: true }, // teacherId
    subject: { type: String, default: null }
  },
  { timestamps: true }
);

// Compound index to prevent duplicate attendance entry per student per date
attendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, class: 1, section: 1 });
attendanceSchema.index({ studentId: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
