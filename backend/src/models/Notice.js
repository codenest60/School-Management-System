const mongoose = require('mongoose');

const noticeSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  date: { type: String, required: true },
  category: { type: String, default: 'Academic' },
  priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
  author: { type: String, default: 'Administration' },
  targetAudience: { type: String, enum: ['All', 'Teachers', 'Public'], default: 'All' },
  content: { type: String, required: true },
  isPublished: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Notice', noticeSchema);
