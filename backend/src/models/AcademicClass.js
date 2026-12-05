const mongoose = require('mongoose');

const academicClassSchema = new mongoose.Schema({
  classId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  sections: [{ type: String }],
  totalStudents: { type: Number, default: 0 },
  classTeacher: { type: String },
  sectionTeachers: { type: mongoose.Schema.Types.Mixed, default: {} },
  room: { type: String },
  order: { type: Number, default: 100 }
}, { timestamps: true });

module.exports = mongoose.model('AcademicClass', academicClassSchema);
