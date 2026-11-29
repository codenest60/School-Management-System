const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  id: { type: String, trim: true, index: true },
  userId: { type: String, trim: true, unique: true, sparse: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  visiblePassword: { type: String },
  role: { 
    type: String, 
    required: true, 
    enum: ['Admin', 'Accountant', 'Staff', 'Teacher', 'Student', 'Parent'],
    default: 'Teacher'
  },
  department: { type: String },
  studentId: { type: String },
  avatar: { type: String, default: 'US' },
  phone: { type: String },
  status: { type: String, enum: ['Active', 'Suspended', 'Pending'], default: 'Active' }
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
