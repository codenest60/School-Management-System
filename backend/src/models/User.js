const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const {
  encryptPassword,
  hashPassword,
  verifyPassword,
  isBcryptHash
} = require('../utils/credentialCrypto');

const userSchema = new mongoose.Schema({
  id: { type: String, trim: true, index: true },
  userId: { type: String, trim: true, unique: true, sparse: true },
  teacherId: { type: String, trim: true, sparse: true, index: true },
  staffId: { type: String, trim: true, sparse: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  phone: { type: String, trim: true, sparse: true, index: true },
  password: { type: String, required: true },
  encryptedPassword: { type: String, select: false },
  role: {
    type: String,
    required: true,
    enum: ['SuperAdmin', 'Admin', 'Accountant', 'Teacher', 'Student', 'Parent'],
    default: 'Teacher'
  },
  department: { type: String, trim: true },
  studentId: { type: String, trim: true },
  avatar: { type: String, default: 'US' },
  status: { type: String, enum: ['Active', 'Suspended', 'Pending'], default: 'Active' },
  tokenVersion: { type: Number, default: 0 },
  passwordChangedAt: { type: Date }
}, { timestamps: true });

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.encryptedPassword;
  delete obj.visiblePassword;
  delete obj.__v;
  return obj;
};

userSchema.pre('save', async function() {
  // Keep sparse unique fields undefined when blank so MongoDB does not reject multiple empty values
  if (typeof this.email === 'string' && !this.email.trim()) this.email = undefined;
  if (typeof this.userId === 'string' && !this.userId.trim()) this.userId = undefined;
  if (typeof this.phone === 'string' && !this.phone.trim()) this.phone = undefined;
  if (typeof this.teacherId === 'string' && !this.teacherId.trim()) this.teacherId = undefined;
  if (typeof this.staffId === 'string' && !this.staffId.trim()) this.staffId = undefined;

  if (!this.isModified('password')) return;
  if (!isBcryptHash(this.password)) {
    const plain = this.password;
    this.encryptedPassword = encryptPassword(plain);
    this.password = await hashPassword(plain);
  }
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return verifyPassword(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
