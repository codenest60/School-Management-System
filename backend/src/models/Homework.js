const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true },
    submittedAt: { type: String, default: () => new Date().toISOString() },
    fileUrl: { type: String, default: null },
    grade: { type: String, default: null },
    feedback: { type: String, default: null }
  },
  { _id: false }
);

const homeworkSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    subject: { type: String, required: true },
    class: { type: String, required: true },
    section: { type: String, default: 'All' },
    teacherId: { type: String, required: true },
    teacherName: { type: String, required: true },
    dueDate: { type: String, required: true }, // ISO date string
    attachmentUrl: { type: String, default: null },
    submissions: [submissionSchema],
    status: {
      type: String,
      enum: ['Active', 'Closed'],
      default: 'Active'
    }
  },
  { timestamps: true }
);

homeworkSchema.index({ class: 1, section: 1, status: 1 });
homeworkSchema.index({ teacherId: 1 });

module.exports = mongoose.model('Homework', homeworkSchema);
