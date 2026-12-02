const mongoose = require('mongoose');

const subjectResultSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    marks: { type: Number, required: true },
    total: { type: Number, required: true },
    percentage: { type: Number, required: true },
    grade: { type: String, required: true },
    remarks: { type: String, default: '' }
  },
  { _id: false }
);

const examResultSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true },
    studentName: { type: String, required: true },
    class: { type: String, required: true },
    section: { type: String, required: true, default: 'A' },
    roll: { type: String, required: true },
    examType: {
      type: String,
      enum: ['First Term', 'Half-Yearly', 'Annual', 'Class Test'],
      required: true
    },
    academicYear: { type: String, required: true }, // e.g. "2026"
    subjects: [subjectResultSchema],
    totalMarks: { type: Number, required: true },
    totalObtained: { type: Number, required: true },
    percentage: { type: Number, required: true },
    gpa: { type: Number, required: true },
    position: { type: Number, default: null },
    publishedAt: { type: String, default: null }
  },
  { timestamps: true }
);

examResultSchema.index({ studentId: 1, examType: 1, academicYear: 1 });
examResultSchema.index({ class: 1, section: 1, examType: 1, academicYear: 1 });

module.exports = mongoose.model('ExamResult', examResultSchema);
