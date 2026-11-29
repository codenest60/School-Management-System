const jwt = require('jsonwebtoken');
const User = require('../models/User');
const runtimeStore = require('../config/runtimeStore');

const JWT_SECRET = process.env.JWT_SECRET || 'bornomala_secret_jwt_key_2026';

exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required: missing Bearer token' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role === 'Student' || decoded.role === 'Parent') {
      return res.status(403).json({
        success: false,
        message: 'Student portal access has been disabled'
      });
    }

    if (runtimeStore.isDbConnected()) {
      const orConds = [];
      if (decoded.email) orConds.push({ email: decoded.email.toLowerCase() });
      if (decoded.userId) orConds.push({ userId: decoded.userId });
      if (decoded.id && /^[a-f0-9]{24}$/i.test(String(decoded.id))) orConds.push({ _id: decoded.id });

      if (orConds.length > 0) {
        const dbUser = await User.findOne({ $or: orConds }).select('status role userId studentId name email').lean().catch(() => null);
        if (dbUser && dbUser.status === 'Suspended') {
          return res.status(403).json({ success: false, message: 'Account is suspended by administrator' });
        }
      }
    } else {
      const matchedUser = runtimeStore.users.find(
        u =>
          (decoded.email && u.email?.toLowerCase() === decoded.email.toLowerCase()) ||
          (decoded.userId && u.userId === decoded.userId)
      );
      if (matchedUser && matchedUser.status === 'Suspended') {
        return res.status(403).json({ success: false, message: 'Account is suspended by administrator' });
      }
    }

    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token is invalid or expired' });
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
