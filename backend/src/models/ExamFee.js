const mongoose = require('mongoose');

const examFeeSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  classId: { type: String, default: 'all' },
  className: { type: String, default: 'All Classes' },
  examType: { type: String, enum: ['Half Yearly', 'Annual'], default: 'Half Yearly' },
  examName: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  frequency: { type: String, enum: ['one_time', 'twice_yearly', 'custom'], default: 'one_time' },
  timesPerYear: { type: Number, default: 1, min: 1, max: 12 },
  order: { type: Number, default: 1 },
  academicYear: { type: String, default: '2026' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('ExamFee', examFeeSchema);
