const mongoose = require('mongoose');

const schoolSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  schoolName: { type: String, default: 'Bornomala Ideal School' },
  bengaliName: { type: String, default: 'বর্ণমালা আইডিয়াল স্কুল' },
  shomityName: { type: String, default: 'Bornomala Bohumukhi Shomobay Shomity' },
  shomityNameBn: { type: String, default: 'বর্ণমালা বহুমুখী সমবায় সমিতি' },
  eiin: { type: String, default: '0' },
  schoolCode: { type: String, default: '0' },
  academicYear: { type: String, default: '2026' },
  address: { type: String, default: 'Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400' },
  campusAddressBn: { type: String, default: 'বর্ণমালা আইডিয়াল স্কুল, মেহেদীবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০, বাংলাদেশ' },
  officeHoursBn: { type: String, default: 'রবিবার থেকে বৃহস্পতিবার: সকাল ০৮:৩০ - বিকাল ০৩:৩০ (শুক্রবার ও সরকারি ছুটির দিন বন্ধ)' },
  phone: { type: String, default: '+880 2-9876543' },
  emergencyPhone: { type: String, default: '+880 1711-234567' },
  accountsPhone: { type: String, default: '+880 1819-876543' },
  email: { type: String, default: 'info@bornomalaschool.edu.bd' },
  tickerSpeed: { type: Number, default: 45, min: 10, max: 120 },
  bkashNumber: { type: String, default: '01819-876543' },
  bkashPendingNumber: { type: String, default: '' },
  bkashRequestedBy: { type: String, default: '' },
  bkashRequestedAt: { type: String, default: '' },
  bkashRequestStatus: {
    type: String,
    enum: ['none', 'pending', 'approved', 'rejected'],
    default: 'none'
  }
}, { timestamps: true });

module.exports = mongoose.model('SchoolSettings', schoolSettingsSchema);
