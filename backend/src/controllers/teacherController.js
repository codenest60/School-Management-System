const Teacher = require('../models/Teacher');
const Staff = require('../models/Staff');
const runtimeStore = require('../config/runtimeStore');

exports.getPublicTeachers = async (req, res) => {
  try {
    const sanitize = (list) =>
      (list || [])
        .filter(t => String(t.status || 'Active').toLowerCase() !== 'inactive')
        .map(t => ({
          id: t.id,
          name: t.name || '',
          designation: t.designation || '',
          photoUrl: t.photoUrl || '',
          avatarBg: t.avatarBg || '#0f2e5a'
        }));

    if (runtimeStore.isDbConnected()) {
      const teachers = await Teacher.find(
        { status: { $ne: 'Inactive' } },
        { id: 1, name: 1, designation: 1, photoUrl: 1, avatarBg: 1, status: 1, _id: 0 }
      )
        .sort({ createdAt: 1, id: 1 })
        .lean();
      return res.json({ success: true, data: sanitize(teachers) });
    }
    return res.json({ success: true, data: sanitize(runtimeStore.teachers) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getTeachers = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const teachers = await Teacher.find().sort({ createdAt: -1, id: 1 }).lean();
      return res.json({ success: true, data: teachers });
    }
    res.json({ success: true, data: runtimeStore.teachers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createTeacher = async (req, res) => {
  try {
    const id = req.body.id || `T-${Date.now().toString().slice(-5)}`;
    const payload = { ...req.body, id };

    if (runtimeStore.isDbConnected()) {
      const teacher = await Teacher.create(payload);
      if (!runtimeStore.teachers.some(t => t.id === teacher.id)) {
        runtimeStore.teachers.unshift(teacher.toObject());
      }
      return res.status(201).json({ success: true, data: teacher });
    }

    runtimeStore.teachers.unshift(payload);
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateTeacher = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let teacher = await Teacher.findOneAndUpdate({ id: req.params.id }, { $set: req.body }, { new: true, runValidators: true });
      if (!teacher && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        teacher = await Teacher.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
      }
      if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found' });
      const rtIdx = runtimeStore.teachers.findIndex(t => t.id === teacher.id);
      if (rtIdx !== -1) runtimeStore.teachers[rtIdx] = teacher.toObject ? teacher.toObject() : teacher;
      return res.json({ success: true, data: teacher });
    }

    const idx = runtimeStore.teachers.findIndex(t => t.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Teacher not found' });
    runtimeStore.teachers[idx] = { ...runtimeStore.teachers[idx], ...req.body };
    res.json({ success: true, data: runtimeStore.teachers[idx] });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteTeacher = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let deleted = await Teacher.findOneAndDelete({ id: req.params.id });
      if (!deleted && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        deleted = await Teacher.findByIdAndDelete(req.params.id);
      }
      runtimeStore.teachers = runtimeStore.teachers.filter(t => t.id !== req.params.id);
      if (!deleted) return res.status(404).json({ success: false, message: 'Teacher not found' });
      return res.json({ success: true, message: 'Teacher deleted from MongoDB successfully' });
    }

    const prev = runtimeStore.teachers.length;
    runtimeStore.teachers = runtimeStore.teachers.filter(t => t.id !== req.params.id);
    if (runtimeStore.teachers.length === prev) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }
    res.json({ success: true, message: 'Teacher deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStaff = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const staff = await Staff.find().sort({ createdAt: -1, id: 1 }).lean();
      return res.json({ success: true, data: staff });
    }
    res.json({ success: true, data: runtimeStore.staff });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createStaff = async (req, res) => {
  try {
    const id = req.body.id || `S-${Date.now().toString().slice(-5)}`;
    const payload = { ...req.body, id, type: 'Staff' };

    if (runtimeStore.isDbConnected()) {
      const member = await Staff.create(payload);
      if (!runtimeStore.staff.some(s => s.id === member.id)) {
        runtimeStore.staff.unshift(member.toObject());
      }
      return res.status(201).json({ success: true, data: member });
    }

    runtimeStore.staff.unshift(payload);
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateStaff = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let member = await Staff.findOneAndUpdate({ id: req.params.id }, { $set: req.body }, { new: true, runValidators: true });
      if (!member && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        member = await Staff.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
      }
      if (!member) return res.status(404).json({ success: false, message: 'Staff member not found' });
      const rtIdx = runtimeStore.staff.findIndex(s => s.id === member.id);
      if (rtIdx !== -1) runtimeStore.staff[rtIdx] = member.toObject ? member.toObject() : member;
      return res.json({ success: true, data: member });
    }

    const idx = runtimeStore.staff.findIndex(s => s.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Staff member not found' });
    runtimeStore.staff[idx] = { ...runtimeStore.staff[idx], ...req.body };
    res.json({ success: true, data: runtimeStore.staff[idx] });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteStaff = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let deleted = await Staff.findOneAndDelete({ id: req.params.id });
      if (!deleted && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        deleted = await Staff.findByIdAndDelete(req.params.id);
      }
      runtimeStore.staff = runtimeStore.staff.filter(s => s.id !== req.params.id);
      if (!deleted) return res.status(404).json({ success: false, message: 'Staff member not found' });
      return res.json({ success: true, message: 'Staff member deleted from MongoDB successfully' });
    }

    const prev = runtimeStore.staff.length;
    runtimeStore.staff = runtimeStore.staff.filter(s => s.id !== req.params.id);
    if (runtimeStore.staff.length === prev) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }
    res.json({ success: true, message: 'Staff member deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
