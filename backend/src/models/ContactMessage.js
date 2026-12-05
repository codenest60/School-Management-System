const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
  messageId: { type: String, required: true, unique: true },
  senderName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  subject: { type: String, default: 'General Inquiry', trim: true },
  message: { type: String, required: true, trim: true },
  submittedAt: { type: String },
  status: { type: String, enum: ['Unread', 'Read'], default: 'Unread' }
}, { timestamps: true });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
