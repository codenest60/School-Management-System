const jwt = require('jsonwebtoken');
const User = require('../models/User');
const runtimeStore = require('../config/runtimeStore');

const JWT_SECRET = process.env.JWT_SECRET || 'bornomala_secret_jwt_key_2026';

exports.login = async (req, res) => {
  try {
    const { email, identifier, password } = req.body;
    const loginKey = (identifier || email || '').trim();
    if (!loginKey || !password) {
      return res.status(400).json({ success: false, message: 'User ID/Email and password are required' });
    }

    let user = null;
    if (runtimeStore.isDbConnected()) {
      user = await User.findOne({
        $or: [
          { email: loginKey.toLowerCase() },
          { userId: loginKey },
          { id: loginKey }
        ]
      });
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not found or invalid credentials' });
      }
      if (user.status === 'Suspended') {
        return res.status(403).json({ success: false, message: 'Account has been suspended by Administrator' });
      }
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
      }
    } else {
      const runtimeMatch = runtimeStore.users.find(
        u =>
          (u.email?.toLowerCase() === loginKey.toLowerCase() || u.userId?.toLowerCase() === loginKey.toLowerCase()) &&
          (u.password === password || u.visiblePassword === password)
      );
      if (!runtimeMatch) {
        return res.status(401).json({ success: false, message: 'User not found or invalid credentials' });
      }
      if (runtimeMatch.status === 'Suspended') {
        return res.status(403).json({ success: false, message: 'Account has been suspended by Administrator' });
      }
      user = runtimeMatch;
    }

    if (user.role === 'Student' || user.role === 'Parent') {
      return res.status(403).json({
        success: false,
        message: 'Student portal has been disabled. Please visit the public website for routines and results.'
      });
    }

    const token = jwt.sign(
      {
        id: user._id || user.id || user.email,
        userId: user.userId,
        email: user.email,
        role: user.role,
        name: user.name,
        studentId: user.studentId
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        avatar: user.avatar || user.name.slice(0, 2).toUpperCase()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};
