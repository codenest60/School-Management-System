const mongoose = require('mongoose');

const urgentNoticeSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  text: { type: String, required: true, trim: true },
  isActive: { type: Boolean, default: true },
  createdBy: { type: String, default: 'Administration' }
}, { timestamps: true });

module.exports = mongoose.model('UrgentNotice', urgentNoticeSchema);
