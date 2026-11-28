const mongoose = require('mongoose');

const feeInvoiceSchema = new mongoose.Schema({
  invoiceId: { type: String, required: true, unique: true },
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  class: { type: String, required: true },
  section: { type: String, default: 'A' },
  roll: { type: String, required: true },
  month: { type: String, required: true },
  items: [{
    name: { type: String, required: true },
    amount: { type: Number, required: true }
  }],
  totalAmount: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  dueAmount: { type: Number, required: true },
  status: { type: String, enum: ['paid', 'partial', 'pending', 'overdue'], default: 'pending' },
  dueDate: { type: String },
  lastPaymentDate: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('FeeInvoice', feeInvoiceSchema);
