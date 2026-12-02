const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  serialNo: { type: Number },
  voucherNo: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    enum: [
      'Teacher Salaries',
      'Staff Salaries',
      'Utilities',
      'Maintenance',
      'Supplies & Other',
      'Events & Exam',
      'Infrastructure'
    ],
    default: 'Supplies & Other'
  },
  amount: { type: Number, required: true, min: 1 },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Bank', 'bKash', 'Nagad', 'Cheque'],
    default: 'Cash'
  },
  expenseDate: { type: String, required: true },
  vendor: { type: String, trim: true },
  notes: { type: String, trim: true },
  recordedBy: { type: String, required: true },
  recordedByUserId: { type: String },
  recordedByRole: { type: String },
  status: { type: String, enum: ['Approved', 'Verified', 'Pending'], default: 'Verified' },
  integrityHash: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);
