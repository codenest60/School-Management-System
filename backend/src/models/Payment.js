const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  receiptNo: { type: String, required: true, unique: true },
  invoiceId: { type: String, required: true },
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  class: { type: String, required: true },
  roll: { type: String, required: true },
  baseAmount: { type: Number, min: 1 },
  lateFine: { type: Number, default: 0, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  amount: { type: Number, required: true, min: 1 },
  method: { type: String, enum: ['Cash', 'bKash', 'Nagad', 'Bank', 'Card'], default: 'Cash' },
  trxId: { type: String },
  date: { type: String },
  paymentDateIso: { type: String },
  academicYear: { type: String, default: '2026' },
  paidMonths: [{ type: String }],
  paidExams: [{ type: String }],
  paidCustomFees: [{ type: String }],
  anyAmount: { type: Number, default: 0, min: 0 },
  anyNote: { type: String, default: '' },
  items: [{
    name: { type: String },
    amount: { type: Number }
  }],
  remarks: { type: String },
  receivedBy: { type: String, default: 'Mr. Akram Khan (Accountant)' },
  createdByUserId: { type: String },
  securityCode: { type: String },
  integrityHash: { type: String },
  status: { type: String, default: 'Confirmed' }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
