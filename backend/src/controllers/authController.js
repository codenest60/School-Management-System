const jwt = require('jsonwebtoken');
const User = require('../models/User');
const runtimeStore = require('../config/runtimeStore');
const {
  verifyPassword,
  hashPassword,
  encryptPassword,
  isBcryptHash,
  sanitizeUser
} = require('../utils/credentialCrypto');

const JWT_SECRET = process.env.JWT_SECRET || 'bornomala_secret_jwt_key_2026';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function issueAuthToken(user) {
  return jwt.sign(
    {
      id: user._id ? String(user._id) : user.id || user.userId || user.email,
      userId: user.userId,
      teacherId: user.teacherId,
      email: user.email,
      phone: user.phone,
      role: user.role,
      name: user.name,
      studentId: user.studentId,
      tokenVersion: user.tokenVersion || 0
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * Ensures the default SuperAdmin (01518925767 / 01518925767) exists in MongoDB
 * and migrates any legacy plaintext visiblePassword fields to AES-256-GCM + bcrypt.
 */
exports.ensureSuperAdminBootstrap = async () => {
  if (!runtimeStore.isDbConnected()) return;
  try {
    const existingSuperAdmin = await User.findOne({ role: 'SuperAdmin' }).lean();
    if (!existingSuperAdmin) {
      await User.create({
        id: 'U-00',
        userId: '01518925767',
        phone: '01518925767',
        name: 'Super Admin',
        password: '01518925767',
        role: 'SuperAdmin',
        avatar: 'SA',
        department: 'System Root Control',
        status: 'Active'
      });
    }

    // Remove legacy non-portal Staff login accounts (Staff stays in HR directory only)
    await User.deleteMany({ role: 'Staff' });

    // Ensure unique indexes on email/userId are sparse and unset null/empty sparse keys
    await User.collection.updateMany({ email: { $in: [null, ''] } }, { $unset: { email: '' } });
    await User.collection.updateMany({ userId: { $in: [null, ''] } }, { $unset: { userId: '' } });
    await User.collection.updateMany({ phone: { $in: [null, ''] } }, { $unset: { phone: '' } });
    try {
      const existingIndexes = await User.collection.indexes();
      for (const idx of existingIndexes) {
        if (idx.name && idx.name !== '_id_' && idx.unique && !idx.sparse && (idx.key?.email || idx.key?.userId || idx.key?.phone)) {
          await User.collection.dropIndex(idx.name);
        }
      }
      await User.syncIndexes();
    } catch (_) {}

    const legacyDocs = await User.collection
      .find({
        $or: [
          { encryptedPassword: { $exists: false } },
          { encryptedPassword: '' },
          { visiblePassword: { $exists: true } }
        ]
      })
      .toArray();

    for (const raw of legacyDocs) {
      const updates = {};
      const plain = typeof raw.visiblePassword === 'string' && raw.visiblePassword
        ? raw.visiblePassword
        : !isBcryptHash(raw.password) && typeof raw.password === 'string'
        ? raw.password
        : '';

      if (plain) {
        if (!raw.encryptedPassword) {
          updates.encryptedPassword = encryptPassword(plain);
        }
        if (!isBcryptHash(raw.password)) {
          updates.password = await hashPassword(plain);
        }
      }

      if (!raw.teacherId && (raw.userId === 'TCH-001' || raw.id === 'U-04')) {
        updates.teacherId = 'T-01';
      } else if (!raw.teacherId && (raw.userId === 'TCH-002' || raw.id === 'U-05')) {
        updates.teacherId = 'T-02';
      }

      const op = { $unset: { visiblePassword: '' } };
      if (Object.keys(updates).length > 0) {
        op.$set = updates;
      }
      await User.collection.updateOne({ _id: raw._id }, op);
    }
  } catch (err) {
    console.error('[SuperAdmin Bootstrap Warning]:', err.message);
  }
};

exports.login = async (req, res) => {
  try {
    const { email, identifier, userId, phone, password } = req.body;
    const loginKey = String(identifier || email || userId || phone || '').trim();
    if (!loginKey || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'ID/Email/Phone and password are required' });
    }

    const exactRegex = new RegExp(`^${escapeRegex(loginKey)}$`, 'i');
    let user = null;

    if (runtimeStore.isDbConnected()) {
      user = await User.findOne({
        $or: [
          { email: loginKey.toLowerCase() },
          { userId: exactRegex },
          { phone: loginKey },
          { id: exactRegex }
        ]
      });
    } else {
      const lowerKey = loginKey.toLowerCase();
      user = runtimeStore.users.find(
        u =>
          (u.email && u.email.toLowerCase() === lowerKey) ||
          (u.userId && u.userId.toLowerCase() === lowerKey) ||
          (u.phone && u.phone.toLowerCase() === lowerKey) ||
          (u.id && u.id.toLowerCase() === lowerKey)
      );
    }

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isPasswordValid = runtimeStore.isDbConnected() && typeof user.comparePassword === 'function'
      ? await user.comparePassword(password)
      : await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.role === 'Student' || user.role === 'Parent' || user.role === 'Staff') {
      return res.status(403).json({
        success: false,
        message: 'Login is restricted to SuperAdmin, Admin, Accountant, and Teachers.'
      });
    }

    if (user.status === 'Suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact Super Admin.'
      });
    }

    const token = issueAuthToken(user);
    return res.json({
      success: true,
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

exports.issueAuthToken = issueAuthToken;
