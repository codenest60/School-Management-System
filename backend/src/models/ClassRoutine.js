const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  subject: { type: String, default: 'Free / Study' },
  teacher: { type: String, default: '' }
}, { _id: false });

const periodSchema = new mongoose.Schema({
  period: { type: Number, required: true },
  time: { type: String, required: true },
  sat: { type: slotSchema, default: () => ({}) },
  sun: { type: slotSchema, default: () => ({}) },
  mon: { type: slotSchema, default: () => ({}) },
  tue: { type: slotSchema, default: () => ({}) },
  wed: { type: slotSchema, default: () => ({}) },
  thu: { type: slotSchema, default: () => ({}) }
}, { _id: false });

const classRoutineSchema = new mongoose.Schema({
  routineKey: { type: String, required: true, unique: true }, // e.g. "10-A"
  periods: [periodSchema]
}, { timestamps: true });

module.exports = mongoose.model('ClassRoutine', classRoutineSchema);
