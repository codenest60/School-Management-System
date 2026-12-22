const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  designation: { type: String, required: true },
  classTeacher: { type: String },
  email: { type: String, required: true },
  phone: { type: String },
  experience: { type: String },
  qualification: { type: String },
  status: { type: String, default: 'Active' },
  avatarBg: { type: String, default: '#4f46e5' },
  photoUrl: { type: String, default: '' },
  photoPublicId: { type: String, default: '' },
  salary: { type: Number, default: 45000 },
  joiningDate: { type: String },
  subjects: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Teacher', teacherSchema);
