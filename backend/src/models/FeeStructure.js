const mongoose = require('mongoose');

const feeStructureSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  classGroup: { type: String, required: true },
  tuition: { type: Number, default: 0 },
  exam: { type: Number, default: 0 },
  transport: { type: Number, default: 0 },
  computer: { type: Number, default: 0 },
  lab: { type: Number, default: 0 },
  other: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('FeeStructure', feeStructureSchema);
