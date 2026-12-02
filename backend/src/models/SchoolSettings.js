const mongoose = require('mongoose');

const schoolSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  schoolName: { type: String, default: 'Bornomala Ideal School' },
  bengaliName: { type: String, default: 'বর্ণমালা আইডিয়াল স্কুল' },
  eiin: { type: String, default: '0' },
  schoolCode: { type: String, default: '0' },
  academicYear: { type: String, default: '2026' },
  address: { type: String, default: 'Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400' },
  phone: { type: String, default: '+880 2-9876543' },
  email: { type: String, default: 'info@bornomala.edu.bd' }
}, { timestamps: true });

module.exports = mongoose.model('SchoolSettings', schoolSettingsSchema);
