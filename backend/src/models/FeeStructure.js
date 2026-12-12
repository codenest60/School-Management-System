const mongoose = require('mongoose');

const feeStructureSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  classId: { type: String },
  classGroup: { type: String, required: true },
  tuition: { type: Number, default: 0 },
  exam: { type: Number, default: 0 },
  transport: { type: Number, default: 0 },
  computer: { type: Number, default: 0 },
  lab: { type: Number, default: 0 },
  other: { type: Number, default: 0 },
  customFees: [{
    id: { type: String },
    name: { type: String, trim: true },
    amount: { type: Number, default: 0 },
    frequency: { type: String, enum: ['monthly', 'one_time', 'twice_yearly', 'custom'], default: 'monthly' },
    timesPerYear: { type: Number, default: 12, min: 1, max: 12 }
  }],
  total: { type: Number, default: 0 },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('FeeStructure', feeStructureSchema);
