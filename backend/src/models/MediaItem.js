const mongoose = require('mongoose');

const mediaItemSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  category: {
    type: String,
    enum: ['banner', 'gallery', 'committee', 'teacher', 'logo'],
    required: true,
    index: true
  },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  width: { type: Number, default: 0 },
  height: { type: Number, default: 0 },
  bytes: { type: Number, default: 0 },
  format: { type: String, default: '' },
  order: { type: Number, default: 0 },
  teacherId: { type: String, default: '' },
  uploadedBy: { type: String, default: 'Admin' }
}, { timestamps: true });

module.exports = mongoose.model('MediaItem', mediaItemSchema);
