const mongoose = require('mongoose');

const admissionApplicationSchema = new mongoose.Schema({
  appId: { type: String, required: true, unique: true },
  studentName: { type: String, required: true },
  name: { type: String },
  applyingClass: { type: String, required: true },
  class: { type: String },
  section: { type: String, default: 'A' },
  dob: { type: String },
  gender: { type: String, default: 'Male' },
  bloodGroup: { type: String, default: 'B+' },
  religion: { type: String, default: 'Islam' },
  nationality: { type: String, default: 'Bangladeshi' },
  birthRegNo: { type: String },
  photo: { type: String },
  email: { type: String },
  phone: { type: String, required: true },
  secondaryPhone: { type: String },
  fatherName: { type: String },
  fatherPhone: { type: String },
  fatherOccupation: { type: String },
  motherName: { type: String },
  motherPhone: { type: String },
  motherOccupation: { type: String },
  guardianName: { type: String },
  guardianEmail: { type: String },
  address: { type: String, required: true },
  permanentAddress: { type: String },
  prevSchool: { type: String },
  status: { type: String, enum: ['Pending Verification', 'Under Review', 'Approved', 'Rejected'], default: 'Pending Verification' },
  date: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('AdmissionApplication', admissionApplicationSchema);
