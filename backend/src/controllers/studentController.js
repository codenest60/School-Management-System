const Student = require('../models/Student');
const ExamResult = require('../models/ExamResult');
const AuditLog = require('../models/AuditLog');
const runtimeStore = require('../config/runtimeStore');
const { rankStudentsByMerit } = require('../utils/meritRollHelper');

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

async function generateNextStudentId() {
  const year = new Date().getFullYear();
  const prefix = `BIS-${year}-`;
  if (runtimeStore.isDbConnected()) {
    const existing = await Student.find({ id: { $regex: `^${prefix}` } }).select('id').lean();
    let maxNum = 0;
    for (const s of existing) {
      const tail = parseInt(String(s.id).replace(prefix, ''), 10);
      if (!Number.isNaN(tail) && tail > maxNum) maxNum = tail;
    }
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  }
  let maxNum = 0;
  for (const s of runtimeStore.students) {
    const tail = parseInt(String(s.id || '').replace(prefix, ''), 10);
    if (!Number.isNaN(tail) && tail > maxNum) maxNum = tail;
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

exports.getStudents = async (req, res) => {
  try {
    const { search, class: classFilter, status, page = 1, limit = 200 } = req.query;

    if (runtimeStore.isDbConnected()) {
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

      const [students, total] = await Promise.all([
        Student.find(query)
          .skip((page - 1) * Number(limit))
          .limit(Number(limit))
          .sort({ class: 1, roll: 1, createdAt: -1 })
          .lean(),
        Student.countDocuments(query)
      ]);

      return res.json({
        success: true,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)) || 1,
        data: students
      });
    }

    const q = (search || '').toLowerCase();
    const students = runtimeStore.students.filter(s => {
      const matchSearch =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.id?.toLowerCase().includes(q) ||
        s.roll?.toLowerCase().includes(q);
      const matchCls = !classFilter || classFilter === 'all' || String(s.class) === String(classFilter);
      const matchStatus = !status || status === 'all' || s.feeStatus === status;
      return matchSearch && matchCls && matchStatus;
    });

    res.json({
      success: true,
      total: students.length,
      page: Number(page),
      pages: Math.ceil(students.length / Number(limit)) || 1,
      data: students
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStudentById = async (req, res) => {
  try {
    if (req.user?.role === 'Student' && req.user?.studentId && req.user.studentId !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: students may only view their own profile'
      });
    }

    let student = null;
    if (runtimeStore.isDbConnected()) {
      student = await Student.findOne({ id: req.params.id }).lean();
      if (!student && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        student = await Student.findById(req.params.id).lean();
      }
    } else {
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
    const id = (req.body.id && String(req.body.id).trim()) || (await generateNextStudentId());
    let assignedRoll = req.body.roll ? String(req.body.roll).trim() : '';
    if (!assignedRoll && req.body.class) {
      const clsStr = String(req.body.class);
      const secStr = String(req.body.section || 'A');
      const peerList = runtimeStore.isDbConnected()
        ? await Student.find({ class: clsStr, section: secStr }).select('roll').lean()
        : runtimeStore.students.filter(s => String(s.class) === clsStr && s.section === secStr);
      const maxRoll = peerList.reduce((max, s) => {
        const n = parseInt(String(s.roll || '0'), 10);
        return !Number.isNaN(n) && n > max ? n : max;
      }, 0);
      assignedRoll = String(maxRoll + 1).padStart(2, '0');
    }
    const payload = { ...req.body, id, roll: assignedRoll || '01' };

    if (runtimeStore.isDbConnected()) {
      const existing = await Student.findOne({ id }).lean();
      if (existing) {
        payload.id = await generateNextStudentId();
      }
      const student = await Student.create(payload);
      if (!runtimeStore.students.some(s => s.id === student.id)) {
        runtimeStore.students.push(student.toObject());
      }
      await auditStudent(req, 'CREATE_STUDENT', student.id, `Created student ${student.name} (Class ${student.class})`);
      return res.status(201).json({ success: true, data: student });
    }

    if (runtimeStore.students.some(s => s.id === id)) {
      return res.status(409).json({ success: false, message: `Student with ID ${id} already exists` });
    }
    runtimeStore.students.push(payload);
    await auditStudent(req, 'CREATE_STUDENT', id, `Created student ${payload.name} (Class ${payload.class})`);
    res.status(201).json({ success: true, data: payload });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateStudent = async (req, res) => {
  try {
    let student = null;
    if (runtimeStore.isDbConnected()) {
      student = await Student.findOneAndUpdate({ id: req.params.id }, { $set: req.body }, { new: true, runValidators: true });
      if (!student && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        student = await Student.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
      }
      if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    }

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
    if (runtimeStore.isDbConnected()) {
      let deleted = await Student.findOneAndDelete({ id: req.params.id });
      if (!deleted && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        deleted = await Student.findByIdAndDelete(req.params.id);
      }
      runtimeStore.students = runtimeStore.students.filter(s => s.id !== req.params.id);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Student not found in database' });
      }
      await auditStudent(req, 'DELETE_STUDENT', req.params.id, `Removed student ${req.params.id}`);
      return res.json({ success: true, message: 'Student removed from MongoDB successfully', id: deleted.id });
    }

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
      newClassTeacher,
      rollMode = 'merit',
      meritExam = 'Annual',
      rollAssignments = {}
    } = req.body;

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Select at least one student to promote'
      });
    }

    const targetClassStr = String(targetClass || '').trim();
    if (!targetClassStr) {
      return res.status(400).json({
        success: false,
        message: 'Target class is required'
      });
    }

    const promotedDate = new Date().toISOString().split('T')[0];
    const promotedBy = req.user?.name || 'Admin';
    const promotedRecords = [];
    const dbOk = runtimeStore.isDbConnected();

    const targetPool = dbOk
      ? await Student.find({
          class: String(targetClass),
          section: targetSection,
          id: { $nin: studentIds }
        }).select('roll').lean()
      : runtimeStore.students.filter(
          s => String(s.class) === String(targetClass) && s.section === targetSection && !studentIds.includes(s.id)
        );

    const maxExistingTargetRoll = targetPool.reduce((max, s) => {
      const n = parseInt(String(s.roll || '0'), 10);
      return !Number.isNaN(n) && n > max ? n : max;
    }, 0);
    let nextRollNum = maxExistingTargetRoll + 1;

    const dbSelectedStudents = dbOk
      ? await Student.find({ id: { $in: studentIds } })
      : [];
    const dbStuMap = new Map(dbSelectedStudents.map(doc => [doc.id, doc]));

    const sourceList = studentIds
      .map(sid => dbStuMap.get(sid) || runtimeStore.students.find(s => s.id === sid))
      .filter(Boolean);

    let meritRollMap = new Map();
    if (rollMode === 'merit') {
      const examResults = dbOk
        ? await ExamResult.find({ studentId: { $in: studentIds } }).lean()
        : runtimeStore.results || [];
      const ranked = rankStudentsByMerit(
        sourceList.map(s => (typeof s.toObject === 'function' ? s.toObject() : s)),
        examResults,
        { meritExam, startRoll: nextRollNum, preferTeacherNextRoll: true }
      );
      meritRollMap = new Map(ranked.map(r => [r.studentId, r]));
    }

    for (const sid of studentIds) {
      const runtimeStu = runtimeStore.students.find(s => s.id === sid);
      const dbStu = dbStuMap.get(sid) || null;
      const source = dbStu || runtimeStu;
      if (!source) continue;

      const explicitManual =
        rollAssignments && typeof rollAssignments === 'object' && rollAssignments[sid]
          ? String(rollAssignments[sid]).trim()
          : '';
      const meritEntry = meritRollMap.get(sid);

      let assignedRoll;
      if (explicitManual) {
        assignedRoll = explicitManual.padStart(2, '0');
      } else if (studentIds.length === 1 && req.body.newRoll) {
        assignedRoll = String(req.body.newRoll).trim().padStart(2, '0');
      } else if (rollMode === 'merit' && meritEntry?.assignedRoll) {
        assignedRoll = meritEntry.assignedRoll;
      } else {
        assignedRoll = String(nextRollNum++).padStart(2, '0');
      }

      const historyEntry = {
        fromClass: String(source.class),
        fromSection: source.section || 'A',
        toClass: String(targetClass),
        toSection: targetSection,
        assignedRoll,
        rollMode,
        academicYear: String(academicYear),
        promotedAt: promotedDate,
        promotedBy
      };

      const updateFields = {
        class: String(targetClass),
        section: targetSection,
        roll: assignedRoll,
        nextRoll: null,
        nextRollExam: null,
        showNextRoll: false,
        academicYear: String(academicYear),
        ...(newClassTeacher ? { classTeacher: newClassTeacher } : {}),
        ...(resetFeeStatus ? { feeStatus: 'pending' } : {})
      };

      if (dbStu) {
        Object.assign(dbStu, updateFields);
        dbStu.promotionHistory = [...(dbStu.promotionHistory || []), historyEntry];
        await dbStu.save();
        promotedRecords.push(dbStu.toObject());
      }

      if (runtimeStu) {
        Object.assign(runtimeStu, updateFields);
        runtimeStu.promotionHistory = [...(runtimeStu.promotionHistory || []), historyEntry];
        if (!dbStu) promotedRecords.push(runtimeStu);
      }
    }

    await auditStudent(
      req,
      'PROMOTE_STUDENTS',
      studentIds.join(','),
      `Promoted ${studentIds.length} student(s) to Class ${targetClass}-${targetSection} (${academicYear}) [mode=${rollMode}]`
    );

    res.json({
      success: true,
      message: `Promoted ${promotedRecords.length} student(s) to Class ${targetClass}-${targetSection}`,
      data: promotedRecords
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
