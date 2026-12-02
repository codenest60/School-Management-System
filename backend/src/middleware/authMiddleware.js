const jwt = require('jsonwebtoken');
const User = require('../models/User');
const runtimeStore = require('../config/runtimeStore');
const { sanitizeUser } = require('../utils/credentialCrypto');

const JWT_SECRET = process.env.JWT_SECRET || 'bornomala_secret_jwt_key_2026';

function findRuntimeUserByDecoded(decoded) {
  const targetId = decoded.id ? String(decoded.id) : '';
  const targetUserId = decoded.userId ? String(decoded.userId).toLowerCase() : '';
  const targetEmail = decoded.email ? String(decoded.email).toLowerCase() : '';

  return runtimeStore.users.find(u =>
    (targetId && (u.id === targetId || (u._id && String(u._id) === targetId))) ||
    (targetUserId && u.userId && u.userId.toLowerCase() === targetUserId) ||
    (targetEmail && u.email && u.email.toLowerCase() === targetEmail)
  );
}

exports.protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    if (decoded.role === 'Student' || decoded.role === 'Parent') {
      return res.status(403).json({
        success: false,
        message: 'Student/Parent portal accounts cannot access management APIs'
      });
    }

    let liveUser = null;
    if (runtimeStore.isDbConnected()) {
      const conds = [];
      if (decoded.id && /^[a-f0-9]{24}$/i.test(String(decoded.id))) {
        conds.push({ _id: decoded.id });
      }
      if (decoded.id) conds.push({ id: String(decoded.id) });
      if (decoded.userId) conds.push({ userId: String(decoded.userId) });
      if (decoded.email) conds.push({ email: String(decoded.email).toLowerCase() });

      if (conds.length > 0) {
        liveUser = await User.findOne({ $or: conds }).lean();
      }
    } else {
      liveUser = findRuntimeUserByDecoded(decoded);
    }

    if (!liveUser) {
      return res.status(401).json({
        success: false,
        message: 'Session expired or account removed. Please sign in again.'
      });
    }

    if (liveUser.status === 'Suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Contact Super Admin.'
      });
    }

    // Invalidate tokens issued before the latest password/credential change
    if ((decoded.tokenVersion ?? 0) !== (liveUser.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message: 'Credentials updated. Please log in again.'
      });
    }

    req.user = sanitizeUser(liveUser);
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role ${req.user?.role || 'Unknown'} is not authorized to access this resource`
      });
    }
    next();
  };
};
