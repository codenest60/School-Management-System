const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, default: 'Staff' },
  designation: { type: String, required: true, trim: true },
  department: { type: String, default: 'Administration' },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, default: '' },
  experience: { type: String, default: '2 Years' },
  qualification: { type: String, default: 'Graduate' },
  status: { type: String, default: 'Active' },
  avatarBg: { type: String, default: '#0d9488' },
  salary: { type: Number, default: 30000 },
  joiningDate: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Staff', staffSchema);
