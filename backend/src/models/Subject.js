const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    classIds: [{ type: String }],
    teacherId: { type: String, default: null },
    type: {
      type: String,
      enum: ['Core', 'Elective', 'Lab'],
      default: 'Core'
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active'
    }
  },
  { timestamps: true }
);

subjectSchema.index({ code: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);
