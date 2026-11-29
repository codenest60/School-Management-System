const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  examName: { type: String, required: true, trim: true },
  className: { type: String, required: true },
  section: { type: String, default: 'All' },
  subject: { type: String, required: true, trim: true },
  date: { type: String, required: true },
  time: { type: String, default: '10:00 AM - 01:00 PM' },
  room: { type: String, default: 'Exam Hall 1' },
  totalMarks: { type: Number, default: 100 },
  passMarks: { type: Number, default: 33 },
  invigilator: { type: String, default: '' },
  syllabus: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Upcoming', 'Ongoing', 'Completed', 'Published'],
    default: 'Upcoming'
  }
}, { timestamps: true });

module.exports = mongoose.model('Exam', examSchema);
