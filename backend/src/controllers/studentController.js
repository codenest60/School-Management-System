const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const runtimeStore = require('../config/runtimeStore');

async function auditStudent(req, action, resourceId, details) {
  const user = req.user || {};
  const entry = {
    userId: user.userId || user.id || 'system',
    userName: user.name || 'System',
    role: user.role || 'System',
    action,
    resource: 'Student',
    resourceId: resourceId ? String(resourceId) : null,
    details,
    ip: req.ip || req.headers['x-forwarded-for'] || null,
    timestamp: new Date().toISOString()
  };
  runtimeStore.auditLogs.unshift(entry);
  if (runtimeStore.isDbConnected()) {
    try {
      await AuditLog.create(entry);
    } catch (_) {}
  }
}

exports.getStudents = async (req, res) => {
  try {
    const { search, class: classFilter, status, page = 1, limit = 50 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { id: { $regex: search, $options: 'i' } },
        { roll: { $regex: search, $options: 'i' } }
      ];
    }
    if (classFilter && classFilter !== 'all') {
      query.class = classFilter;
    }
    if (status && status !== 'all') {
      query.feeStatus = status;
    }

    const dbOk = runtimeStore.isDbConnected();
    let students = dbOk
      ? await Student.find(query)
          .skip((page - 1) * Number(limit))
          .limit(Number(limit))
          .sort({ roll: 1 })
          .lean()
          .catch(() => [])
      : [];

    let total = 0;
    if (students && students.length > 0) {
      total = dbOk ? await Student.countDocuments(query).catch(() => students.length) : students.length;
    } else {
      const q = (search || '').toLowerCase();
      students = runtimeStore.students.filter(s => {
        const matchSearch =
          !q ||
          s.name?.toLowerCase().includes(q) ||
          s.id?.toLowerCase().includes(q) ||
          s.roll?.toLowerCase().includes(q);
        const matchCls = !classFilter || classFilter === 'all' || String(s.class) === String(classFilter);
        const matchStatus = !status || status === 'all' || s.feeStatus === status;
        return matchSearch && matchCls && matchStatus;
      });
      total = students.length;
    }

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
      data: students
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStudentById = async (req, res) => {
  try {
    // Enforce student self-access when authenticated as Student
    if (req.user?.role === 'Student' && req.user?.studentId && req.user.studentId !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: students may only view their own profile'
      });
    }

    let student = runtimeStore.isDbConnected()
      ? await Student.findOne({ id: req.params.id }).lean().catch(() => null)
      : null;
    if (!student) {
      student = runtimeStore.students.find(s => s.id === req.params.id);
    }
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createStudent = async (req, res) => {
  try {
    const count = await Student.countDocuments().catch(() => runtimeStore.students.length);
    const id = req.body.id || `BIS-2026-${String(Math.max(count, runtimeStore.students.length) + 1).padStart(3, '0')}`;
    const payload = { ...req.body, id };
    const student = new Student(payload);
    await student.save().catch(() => {});
    if (!runtimeStore.students.some(s => s.id === id)) {
      runtimeStore.students.push(payload);
    }
    await auditStudent(req, 'CREATE_STUDENT', id, `Created student ${payload.name} (Class ${payload.class})`);
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateStudent = async (req, res) => {
  try {
    let student = await Student.findOneAndUpdate({ id: req.params.id }, req.body, { new: true }).catch(() => null);
    const idx = runtimeStore.students.findIndex(s => s.id === req.params.id);
    if (idx !== -1) {
      runtimeStore.students[idx] = { ...runtimeStore.students[idx], ...req.body };
      if (!student) student = runtimeStore.students[idx];
    }
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    await auditStudent(req, 'UPDATE_STUDENT', req.params.id, `Updated student record ${req.params.id}`);
    res.json({ success: true, data: student });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.deleteStudent = async (req, res) => {
  try {
    await Student.findOneAndDelete({ id: req.params.id }).catch(() => null);
    const prevLen = runtimeStore.students.length;
    runtimeStore.students = runtimeStore.students.filter(s => s.id !== req.params.id);
    if (runtimeStore.students.length === prevLen) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }
    await auditStudent(req, 'DELETE_STUDENT', req.params.id, `Removed student ${req.params.id}`);
    res.json({ success: true, message: 'Student removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.promoteStudents = async (req, res) => {
  try {
    const {
      studentIds,
      targetClass,
      targetSection = 'A',
      academicYear = '2027',
      resetFeeStatus = false,
      newClassTeacher
    } = req.body;

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Select at least one student to promote'
      });
    }

    const allowedClasses = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Graduated'];
    if (!targetClass || !allowedClasses.includes(String(targetClass))) {
      return res.status(400).json({
        success: false,
        message: `Invalid target class. Allowed: ${allowedClasses.join(', ')}`
      });
    }

    const promotedDate = new Date().toISOString().split('T')[0];
    const promotedBy = req.user?.name || 'Admin';
    const promotedRecords = [];

    // Calculate starting roll in destination class-section
    const existingInTarget = runtimeStore.students.filter(
      s => String(s.class) === String(targetClass) && s.section === targetSection && !studentIds.includes(s.id)
    );
    let nextRollNum = existingInTarget.length + 1;

    for (const sid of studentIds) {
      const runtimeStu = runtimeStore.students.find(s => s.id === sid);
      const dbStu = runtimeStore.isDbConnected() ? await Student.findOne({ id: sid }).catch(() => null) : null;
      const source = dbStu || runtimeStu;
      if (!source) continue;

      const historyEntry = {
        fromClass: String(source.class),
        fromSection: source.section || 'A',
        toClass: String(targetClass),
        toSection: targetSection,
        academicYear: String(academicYear),
        promotedAt: promotedDate,
        promotedBy
      };

      const assignedRoll =
        studentIds.length === 1 && req.body.newRoll
          ? String(req.body.newRoll).padStart(2, '0')
          : String(nextRollNum++).padStart(2, '0');

      const updateFields = {
        class: String(targetClass),
        section: targetSection,
        roll: assignedRoll,
        academicYear: String(academicYear),
        ...(newClassTeacher ? { classTeacher: newClassTeacher } : {}),
        ...(resetFeeStatus ? { feeStatus: 'pending' } : {})
      };

      if (dbStu) {
        Object.assign(dbStu, updateFields);
        dbStu.promotionHistory = [...(dbStu.promotionHistory || []), historyEntry];
        await dbStu.save().catch(() => {});
      }

      if (runtimeStu) {
        Object.assign(runtimeStu, updateFields);
        runtimeStu.promotionHistory = [...(runtimeStu.promotionHistory || []), historyEntry];
        promotedRecords.push(runtimeStu);
      }
    }

    await auditStudent(
      req,
      'PROMOTE_STUDENTS',
      studentIds.join(','),
      `Promoted ${studentIds.length} student(s) to Class ${targetClass}-${targetSection} (${academicYear})`
    );

    res.json({
      success: true,
      message: `Promoted ${promotedRecords.length || studentIds.length} student(s) to Class ${targetClass}-${targetSection}`,
      data: promotedRecords
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
