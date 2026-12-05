const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // e.g. BIS-2026-001
  name: { type: String, required: true },
  class: { type: String, required: true },
  section: { type: String, required: true, default: 'A' },
  roll: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
  dob: { type: String, default: '2009-04-12' },
  bloodGroup: { type: String, default: 'B+' },
  religion: { type: String, default: 'Islam' },
  nationality: { type: String, default: 'Bangladeshi' },
  birthRegNo: { type: String },
  prevSchool: { type: String },
  photo: { type: String },
  classTeacher: { type: String, default: 'Mr. Farhan Hossain' },
  email: { type: String },
  phone: { type: String },
  secondaryPhone: { type: String },
  fatherName: { type: String },
  fatherPhone: { type: String },
  fatherOccupation: { type: String },
  motherName: { type: String },
  motherPhone: { type: String },
  motherOccupation: { type: String },
  address: { type: String, default: 'Khagrachari Sadar, Khagrachari' },
  permanentAddress: { type: String },
  avatarColor: { type: String, default: '#4f46e5' },
  avatarInitial: { type: String, default: 'RA' },
  attendance: { type: Number, default: 95.0 },
  feeStatus: { type: String, enum: ['paid', 'pending', 'overdue'], default: 'pending' },
  admissionFee: { type: Number, default: 0 },
  academicYear: { type: String, default: '2026' },
  enrolledFromAdmissionId: { type: String },
  status: { type: String, default: 'Active' },
  nextRoll: { type: String, default: null },
  nextRollExam: { type: String, default: null },
  showNextRoll: { type: Boolean, default: false },
  lastResultTotalObtained: { type: Number, default: 0 },
  promotionHistory: [{
    fromClass: String,
    fromSection: String,
    toClass: String,
    toSection: String,
    assignedRoll: String,
    rollMode: String,
    academicYear: String,
    promotedAt: String,
    promotedBy: String
  }],
  guardian: {
    name: { type: String },
    relation: { type: String, default: 'Father' },
    phone: { type: String },
    email: { type: String },
    occupation: { type: String }
  },
  attendanceMonthly: [{
    month: String,
    present: Number,
    absent: Number,
    late: Number,
    total: Number,
    rate: Number
  }],
  marks: [{
    subject: String,
    examType: String,
    marks: Number,
    total: Number,
    percentage: Number,
    grade: String,
    remarks: String
  }]
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
