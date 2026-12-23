/**
 * academicController.js
 * Bornomala Ideal School — Academic, Attendance, Homework, Results,
 * Dashboard Stats, Analytics, Classes, Exams, Routines, Settings, and User management endpoints.
 */

const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Homework = require('../models/Homework');
const ExamResult = require('../models/ExamResult');
const AuditLog = require('../models/AuditLog');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Staff = require('../models/Staff');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const FeeInvoice = require('../models/FeeInvoice');
const AdmissionApplication = require('../models/AdmissionApplication');
const AcademicClass = require('../models/AcademicClass');
const Exam = require('../models/Exam');
const ClassRoutine = require('../models/ClassRoutine');
const SchoolSettings = require('../models/SchoolSettings');
const runtimeStore = require('../config/runtimeStore');
const {
  encryptPassword,
  hashPassword,
  serializeUserForSuperAdmin
} = require('../utils/credentialCrypto');
const { issueAuthToken } = require('./authController');
const {
  getExamDefaults,
  matchesExamName,
  evaluateSubjectGrade,
  percentageToGPA,
  marksToGrade,
} = require('../utils/examGrading');

/* ─────────────────────────── helpers ─────────────────────────── */

async function audit(req, action, resource, resourceId, details) {
  const user = req.user || {};
  const entry = {
    userId: user.userId || user.id || 'system',
    userName: user.name || 'System',
    role: user.role || 'System',
    action,
    resource,
    resourceId: resourceId ? String(resourceId) : null,
    details: details || null,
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

function today() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}

function summarizeAttendanceRecords(records) {
  const total = records.length;
  const present = records.filter(r => r.status === 'Present').length;
  const absent = records.filter(r => r.status === 'Absent').length;
  const late = records.filter(r => r.status === 'Late').length;
  const excused = records.filter(r => r.status === 'Excused').length;
  return { total, present, absent, late, excused };
}

function normalizeAttendanceStatus(status) {
  const map = { P: 'Present', A: 'Absent', L: 'Late', E: 'Excused' };
  if (map[status]) return map[status];
  if (['Present', 'Absent', 'Late', 'Excused'].includes(status)) return status;
  return 'Present';
}

function buildUserLookupFilter(paramId) {
  const raw = String(paramId || '').trim();
  const conds = [{ id: raw }, { userId: raw }, { phone: raw }, { email: raw.toLowerCase() }];
  if (/^[a-f0-9]{24}$/i.test(raw)) {
    conds.unshift({ _id: raw });
  }
  return { $or: conds };
}

/* ══════════════════════════════════════════════════════════════════
   SUBJECTS
══════════════════════════════════════════════════════════════════ */

exports.getSubjects = async (req, res) => {
  try {
    if (!runtimeStore.isDbConnected()) {
      const list = (runtimeStore.subjects || []).filter(s => {
        if (req.query.classId && !(s.classIds || []).includes(String(req.query.classId))) return false;
        if (req.query.type && s.type !== req.query.type) return false;
        if (req.query.status && s.status !== req.query.status) return false;
        if (req.query.teacherId && s.teacherId !== req.query.teacherId) return false;
        return true;
      }).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
      return res.json({ success: true, count: list.length, data: list });
    }
    const filter = {};
    if (req.query.classId) filter.classIds = req.query.classId;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.teacherId) filter.teacherId = req.query.teacherId;

    let subjects = await Subject.find(filter).sort({ name: 1 }).lean();
    if (subjects.length === 0 && !req.query.classId && !req.query.type && !req.query.status) {
      const defaults = runtimeStore.subjects || [];
      if (defaults.length > 0) {
        await Subject.insertMany(defaults, { ordered: false }).catch(() => {});
        subjects = await Subject.find(filter).sort({ name: 1 }).lean();
      }
    }
    res.json({ success: true, count: subjects.length, data: subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const cleanName = String(req.body.name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ success: false, message: 'Subject name is required' });
    }
    const rawCode = String(req.body.code || '').trim().toUpperCase();
    const generatedCode =
      rawCode ||
      `${cleanName.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'SUB'}-${Date.now().toString().slice(-4)}`;
    const id = String(req.body.id || `SUB-${Date.now().toString().slice(-6)}`).trim();
    const classIds = Array.isArray(req.body.classIds)
      ? req.body.classIds.map(c => String(c).replace(/^Class\s+/i, '').trim()).filter(Boolean)
      : [];
    const payload = {
      id,
      name: cleanName,
      code: generatedCode,
      classIds,
      teacherId: req.body.teacherId || null,
      type: ['Core', 'Elective', 'Lab'].includes(req.body.type) ? req.body.type : 'Core',
      status: req.body.status === 'Inactive' ? 'Inactive' : 'Active'
    };

    if (!runtimeStore.isDbConnected()) {
      const list = runtimeStore.subjects || [];
      const dup = list.find(s => s.id === payload.id || s.code === payload.code);
      if (dup) {
        return res.status(409).json({ success: false, message: 'Subject with this code already exists' });
      }
      list.push(payload);
      runtimeStore.subjects = list;
      return res.status(201).json({ success: true, data: payload });
    }

    const existing = await Subject.findOne({ $or: [{ id: payload.id }, { code: payload.code }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Subject with this id or code already exists' });
    }
    const subject = await Subject.create(payload);
    runtimeStore.subjects = [...(runtimeStore.subjects || []), subject.toObject()];
    await audit(req, 'CREATE', 'Subject', subject.id, `Created subject ${cleanName}`);
    res.status(201).json({ success: true, data: subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const updateBody = { ...req.body };
    delete updateBody._id;
    if (Array.isArray(updateBody.classIds)) {
      updateBody.classIds = updateBody.classIds
        .map(c => String(c).replace(/^Class\s+/i, '').trim())
        .filter(Boolean);
    }
    if (updateBody.code) updateBody.code = String(updateBody.code).trim().toUpperCase();

    if (!runtimeStore.isDbConnected()) {
      const list = runtimeStore.subjects || [];
      const idx = list.findIndex(s => s.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Subject not found' });
      list[idx] = { ...list[idx], ...updateBody };
      return res.json({ success: true, data: list[idx] });
    }

    const subject = await Subject.findOneAndUpdate(
      { id: req.params.id },
      { $set: updateBody },
      { new: true, runValidators: true }
    );
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    runtimeStore.subjects = (runtimeStore.subjects || []).map(s =>
      s.id === req.params.id ? subject.toObject() : s
    );
    await audit(req, 'UPDATE', 'Subject', req.params.id, `Updated subject ${subject.name}`);
    res.json({ success: true, data: subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    if (!runtimeStore.isDbConnected()) {
      const prev = (runtimeStore.subjects || []).length;
      runtimeStore.subjects = (runtimeStore.subjects || []).filter(s => s.id !== req.params.id);
      if (runtimeStore.subjects.length === prev) {
        return res.status(404).json({ success: false, message: 'Subject not found' });
      }
      return res.json({ success: true, message: 'Subject deleted successfully' });
    }

    const subject = await Subject.findOneAndDelete({ id: req.params.id });
    runtimeStore.subjects = (runtimeStore.subjects || []).filter(s => s.id !== req.params.id);
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    await audit(req, 'DELETE', 'Subject', req.params.id, `Deleted subject ${subject.name}`);
    res.json({ success: true, message: 'Subject deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   ATTENDANCE
══════════════════════════════════════════════════════════════════ */

exports.getAttendance = async (req, res) => {
  try {
    const targetDate = req.query.date || (!req.query.class ? today() : null);

    if (!runtimeStore.isDbConnected()) {
      const records = (runtimeStore.attendance || [])
        .filter(r => {
          if (targetDate && r.date !== targetDate) return false;
          if (req.query.class && String(r.class) !== String(req.query.class)) return false;
          if (req.query.section && String(r.section).toUpperCase() !== String(req.query.section).toUpperCase()) return false;
          if (req.query.status && r.status !== req.query.status) return false;
          return true;
        })
        .sort((a, b) => String(a.studentName || '').localeCompare(String(b.studentName || '')));

      return res.json({
        success: true,
        count: records.length,
        summary: summarizeAttendanceRecords(records),
        data: records
      });
    }

    const filter = {};
    if (targetDate) filter.date = targetDate;
    if (req.query.class) filter.class = req.query.class;
    if (req.query.section) filter.section = req.query.section;
    if (req.query.status) filter.status = req.query.status;

    const records = await Attendance.find(filter).sort({ studentName: 1 }).lean();
    res.json({
      success: true,
      count: records.length,
      summary: summarizeAttendanceRecords(records),
      data: records
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createAttendance = async (req, res) => {
  try {
    const { date, records, takenBy } = req.body;
    if (!Array.isArray(records) || !records.length) {
      return res.status(400).json({ success: false, message: 'records[] are required' });
    }

    const resolvedDate = date || records[0]?.date || today();
    const resolvedTakenBy =
      takenBy ||
      req.user?.name ||
      req.user?.userId ||
      'Class Teacher';

    const dbConnected = runtimeStore.isDbConnected();
    const stuLookupList = dbConnected
      ? await Student.find({ id: { $in: records.map(r => r.studentId).filter(Boolean) } })
          .select('id name class section')
          .lean()
      : runtimeStore.students;
    const stuMap = new Map(stuLookupList.map(s => [s.id, s]));

    const normalizedEntries = records.map(r => {
      const stu = stuMap.get(r.studentId);
      const recordDate = r.date || resolvedDate;
      return {
        studentId: r.studentId,
        studentName: r.studentName || stu?.name || r.studentId,
        class: String(r.class || req.body.class || stu?.class || '10'),
        section: String(r.section || req.body.section || stu?.section || 'A').toUpperCase(),
        date: recordDate,
        status: normalizeAttendanceStatus(r.status),
        takenBy: resolvedTakenBy,
        subject: r.subject || null
      };
    });

    // Always mirror into runtimeStore.attendance for fallback & instant read consistency
    if (!Array.isArray(runtimeStore.attendance)) runtimeStore.attendance = [];
    for (const entry of normalizedEntries) {
      const idx = runtimeStore.attendance.findIndex(
        a => a.studentId === entry.studentId && a.date === entry.date
      );
      if (idx >= 0) {
        runtimeStore.attendance[idx] = { ...runtimeStore.attendance[idx], ...entry };
      } else {
        runtimeStore.attendance.push(entry);
      }
    }

    if (!dbConnected) {
      await audit(req, 'BULK_CREATE', 'Attendance', null,
        `Marked attendance (in-memory) for ${normalizedEntries.length} students on ${resolvedDate}`);
      return res.status(201).json({
        success: true,
        message: `Attendance recorded for ${normalizedEntries.length} students`,
        upserted: normalizedEntries.length,
        modified: 0,
        data: normalizedEntries
      });
    }

    const ops = normalizedEntries.map(entry => ({
      updateOne: {
        filter: { studentId: entry.studentId, date: entry.date },
        update: { $set: entry },
        upsert: true
      }
    }));

    const result = await Attendance.bulkWrite(ops);
    await audit(req, 'BULK_CREATE', 'Attendance', null,
      `Marked attendance for ${normalizedEntries.length} students on ${resolvedDate}`);
    res.status(201).json({
      success: true,
      message: `Attendance recorded for ${normalizedEntries.length} students`,
      upserted: result.upsertedCount,
      modified: result.modifiedCount,
      data: normalizedEntries
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    if (!runtimeStore.isDbConnected()) {
      const records = (runtimeStore.attendance || [])
        .filter(r => {
          if (r.studentId !== studentId) return false;
          if (req.query.month && !String(r.date || '').startsWith(req.query.month)) return false;
          return true;
        })
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      const counts = summarizeAttendanceRecords(records);
      return res.json({
        success: true,
        studentId,
        summary: {
          ...counts,
          attendanceRate: counts.total ? (((counts.present + counts.late) / counts.total) * 100).toFixed(2) : '0.00'
        },
        data: records
      });
    }

    const filter = { studentId };
    if (req.query.month) {
      filter.date = { $regex: `^${req.query.month}` };
    }

    const records = await Attendance.find(filter).sort({ date: -1 }).lean();
    const counts = summarizeAttendanceRecords(records);

    res.json({
      success: true,
      studentId,
      summary: {
        ...counts,
        attendanceRate: counts.total ? (((counts.present + counts.late) / counts.total) * 100).toFixed(2) : '0.00'
      },
      data: records
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   HOMEWORK
══════════════════════════════════════════════════════════════════ */

exports.getHomework = async (req, res) => {
  try {
    if (!runtimeStore.isDbConnected()) {
      return res.json({ success: true, count: 0, data: [] });
    }
    const filter = {};
    if (req.query.class) filter.class = req.query.class;
    if (req.query.section) filter.section = { $in: [req.query.section, 'All'] };
    if (req.query.teacherId) filter.teacherId = req.query.teacherId;
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.status) filter.status = req.query.status;

    const homeworks = await Homework.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, count: homeworks.length, data: homeworks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createHomework = async (req, res) => {
  try {
    const { id, title, description, subject, class: cls, section,
      teacherId, teacherName, dueDate, attachmentUrl } = req.body;

    if (!title || !subject || !cls || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'title, subject, class and dueDate are required'
      });
    }

    const hwId = id || `HW-${Date.now().toString().slice(-5)}`;
    const hw = await Homework.create({
      id: hwId,
      title,
      description: description || title,
      subject,
      class: cls,
      section: section || 'All',
      teacherId: teacherId || req.user?.userId || req.user?.id || 'T-01',
      teacherName: teacherName || req.user?.name || 'Teacher',
      dueDate,
      attachmentUrl: attachmentUrl || null,
      status: 'Active'
    });

    await audit(req, 'CREATE', 'Homework', hw.id, `Created homework: ${title}`);
    res.status(201).json({ success: true, data: hw });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'Homework with this id already exists' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.submitHomework = async (req, res) => {
  try {
    const { studentId, fileUrl, submissionText } = req.body;
    const resolvedStudentId = studentId || req.user?.studentId || req.user?.userId;
    if (!resolvedStudentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    const hw = await Homework.findOne({ id: req.params.id });
    if (!hw) return res.status(404).json({ success: false, message: 'Homework not found' });
    if (hw.status === 'Closed') {
      return res.status(400).json({ success: false, message: 'This homework is closed for submissions' });
    }

    const submittedContent = fileUrl || submissionText || 'Submitted online';
    const existing = hw.submissions.find(s => s.studentId === resolvedStudentId);
    if (existing) {
      existing.submittedAt = new Date().toISOString();
      existing.fileUrl = submittedContent;
    } else {
      hw.submissions.push({ studentId: resolvedStudentId, submittedAt: new Date().toISOString(), fileUrl: submittedContent });
    }

    await hw.save();
    res.json({ success: true, message: 'Homework submitted successfully', data: hw });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.gradeSubmission = async (req, res) => {
  try {
    const { studentId, grade, feedback } = req.body;
    if (!studentId || !grade) {
      return res.status(400).json({ success: false, message: 'studentId and grade are required' });
    }

    const hw = await Homework.findOne({ id: req.params.id });
    if (!hw) return res.status(404).json({ success: false, message: 'Homework not found' });

    const submission = hw.submissions.find(s => s.studentId === studentId);
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found for this student' });
    }

    submission.grade = grade;
    submission.feedback = feedback || null;

    await hw.save();
    await audit(req, 'GRADE', 'Homework', hw.id, `Graded submission for student ${studentId}`);
    res.json({ success: true, message: 'Submission graded', data: hw });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   EXAM RESULTS
══════════════════════════════════════════════════════════════════ */

exports.getResults = async (req, res) => {
  try {
    if (!runtimeStore.isDbConnected()) {
      return res.json({ success: true, count: 0, data: [] });
    }
    const filter = {};
    if (req.query.studentId) filter.studentId = req.query.studentId;
    if (req.query.class) filter.class = req.query.class;
    if (req.query.section) filter.section = req.query.section;
    if (req.query.examType) filter.examType = req.query.examType;
    if (req.query.academicYear) filter.academicYear = req.query.academicYear;

    const results = await ExamResult.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.lookupPublicResult = async (req, res) => {
  try {
    const { class: cls, section, exam, roll } = req.query;
    if (!cls || !roll) {
      return res.status(400).json({ success: false, message: 'class and roll are required' });
    }
    const normRoll = String(roll).trim();
    const paddedRoll = normRoll.padStart(2, '0');
    const examNorm = String(exam || '').replace(/\s*examination$/i, '').trim();

    if (!runtimeStore.isDbConnected()) {
      const stu = (runtimeStore.students || []).find(s =>
        String(s.class) === String(cls) &&
        (!section || String(s.section || 'A') === String(section)) &&
        [normRoll, paddedRoll].includes(String(s.roll || '').trim())
      );
      const resultDoc = (runtimeStore.results || []).find(r =>
        String(r.class) === String(cls) &&
        (!section || String(r.section || 'A') === String(section)) &&
        [normRoll, paddedRoll].includes(String(r.roll || '').trim()) &&
        (!examNorm || matchesExamName(r.examType, examNorm))
      );
      if (!stu && !resultDoc) {
        return res.json({ success: true, data: null });
      }
      const subjects = resultDoc?.subjects?.length
        ? resultDoc.subjects
        : (stu?.marks || []).filter(m => !examNorm || matchesExamName(m.examType, examNorm));
      const showNext = Boolean(resultDoc?.showNextRoll || stu?.showNextRoll);
      const nextRoll = showNext ? (resultDoc?.nextRoll || stu?.nextRoll || null) : null;
      return res.json({
        success: true,
        data: {
          student: stu
            ? {
                id: stu.id,
                name: stu.name,
                class: stu.class,
                section: stu.section,
                roll: stu.roll,
                nextRoll,
                nextRollExam: stu.nextRollExam || resultDoc?.examType || null,
                showNextRoll: showNext
              }
            : null,
          subjects
        }
      });
    }

    const stu = await Student.findOne({
      class: String(cls),
      ...(section ? { section: String(section) } : {}),
      roll: { $in: [normRoll, paddedRoll] }
    }).lean();

    const resultDocs = await ExamResult.find({
      class: String(cls),
      ...(section ? { section: String(section) } : {}),
      roll: { $in: [normRoll, paddedRoll] }
    }).lean();
    const resultDoc = examNorm
      ? resultDocs.find(r => matchesExamName(r.examType, examNorm)) || null
      : resultDocs[0] || null;

    if (!stu && !resultDoc) {
      return res.json({ success: true, data: null });
    }

    const subjects = resultDoc?.subjects?.length
      ? resultDoc.subjects
      : (stu?.marks || []).filter(m => !examNorm || matchesExamName(m.examType, examNorm));

    const showNext = Boolean(resultDoc?.showNextRoll || stu?.showNextRoll);
    const nextRoll = showNext ? (resultDoc?.nextRoll || stu?.nextRoll || null) : null;

    res.json({
      success: true,
      data: {
        student: stu
          ? {
              id: stu.id,
              name: stu.name,
              class: stu.class,
              section: stu.section,
              roll: stu.roll,
              nextRoll,
              nextRollExam: stu.nextRollExam || resultDoc?.examType || null,
              showNextRoll: showNext
            }
          : null,
        subjects
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createResult = async (req, res) => {
  try {
    // Format A: Bulk subject scores from Teacher Portal: { class, section, subject, examType, maxMarks, scores, remarks? }
    if (req.body.scores && typeof req.body.scores === 'object' && req.body.subject) {
      const { class: cls, section = 'A', subject, examType, maxMarks = 100, scores, remarks = {}, academicYear } = req.body;
      const year = String(academicYear || new Date().getFullYear());
      const studentIds = Object.keys(scores);

      if (!runtimeStore.isDbConnected()) {
        for (const sid of studentIds) {
          const stu = (runtimeStore.students || []).find(s => s.id === sid);
          const rawScore = Number(scores[sid]);
          const obtained = Number.isFinite(rawScore) ? Math.round(rawScore * 100) / 100 : 0;
          const totalNum = Number(maxMarks);
          const defaults = getExamDefaults(examType);
          const total = Number.isFinite(totalNum) && totalNum > 0 ? totalNum : defaults.fullMarks;
          const evalInfo = evaluateSubjectGrade({ marks: obtained, total, examType });
          const pct = evalInfo.percentage;
          const grade = evalInfo.grade;
          const remarkText = typeof remarks?.[sid] === 'string' ? remarks[sid].trim() : '';

          if (stu) {
            stu.marks = [
              ...(stu.marks || []).filter(m => !(m.subject === subject && m.examType === examType)),
              { subject, examType, marks: obtained, total, percentage: pct, grade, remarks: remarkText }
            ];
          }
        }
        return res.status(201).json({
          success: true,
          count: studentIds.length,
          message: `Saved ${subject} (${examType}) marks offline for ${studentIds.length} students`,
          data: []
        });
      }

      const dbStudents = await Student.find({ id: { $in: studentIds } }).lean();
      const stuMap = new Map(dbStudents.map(s => [s.id, s]));

      const savedDocs = [];
      for (const sid of studentIds) {
        const rawScore = Number(scores[sid]);
        const obtained = Number.isFinite(rawScore) ? Math.round(rawScore * 100) / 100 : 0;
        const totalNum = Number(maxMarks);
        const defaults = getExamDefaults(examType);
        const total = Number.isFinite(totalNum) && totalNum > 0 ? totalNum : defaults.fullMarks;
        const evalInfo = evaluateSubjectGrade({ marks: obtained, total, examType });
        const pct = evalInfo.percentage;
        const grade = evalInfo.grade;
        const remarkText = typeof remarks?.[sid] === 'string' ? remarks[sid].trim() : '';
        const stu = stuMap.get(sid);

        let doc = await ExamResult.findOne({ studentId: sid, examType, academicYear: year });
        if (!doc) {
          doc = new ExamResult({
            studentId: sid,
            studentName: stu?.name || sid,
            class: String(cls || stu?.class || '10'),
            section: section || stu?.section || 'A',
            roll: stu?.roll || '01',
            examType,
            academicYear: year,
            subjects: [{ name: subject, marks: obtained, total, percentage: pct, grade, remarks: remarkText }],
            totalMarks: total,
            totalObtained: obtained,
            percentage: pct,
            gpa: evalInfo.point
          });
        } else {
          const existingSub = doc.subjects.find(s => s.name === subject);
          if (existingSub) {
            existingSub.marks = obtained;
            existingSub.total = total;
            existingSub.percentage = pct;
            existingSub.grade = grade;
            if (remarkText) existingSub.remarks = remarkText;
          } else {
            doc.subjects.push({ name: subject, marks: obtained, total, percentage: pct, grade, remarks: remarkText });
          }
          doc.totalMarks = doc.subjects.reduce((acc, s) => acc + s.total, 0);
          doc.totalObtained = doc.subjects.reduce((acc, s) => acc + s.marks, 0);
          doc.percentage = doc.totalMarks > 0 ? parseFloat(((doc.totalObtained / doc.totalMarks) * 100).toFixed(2)) : 0;
          const evalList = doc.subjects.map(s => evaluateSubjectGrade({ marks: s.marks, total: s.total, examType }));
          doc.gpa = evalList.some(e => !e.passed)
            ? 0.0
            : parseFloat((evalList.reduce((acc, e) => acc + e.point, 0) / (evalList.length || 1)).toFixed(2));
        }
        await doc.save();
        savedDocs.push(doc);

        // Sync marks array on Student document too so Student Portal & Admin Drawer reflect updates
        if (stu) {
          const updatedMarks = [...(stu.marks || []).filter(m => !(m.subject === subject && m.examType === examType))];
          updatedMarks.push({ subject, examType, marks: obtained, total, percentage: pct, grade, remarks: remarkText });
          await Student.updateOne({ id: sid }, { $set: { marks: updatedMarks } });
        }
      }

      await audit(req, 'CREATE', 'ExamResult', `${cls}-${section}-${subject}`,
        `Saved ${subject} (${examType}) marks for ${savedDocs.length} students`);
      return res.status(201).json({ success: true, count: savedDocs.length, data: savedDocs });
    }

    // Format B: Single student result document
    const {
      studentId, studentName, class: cls, section, roll,
      examType, academicYear, subjects
    } = req.body;

    if (!studentId || !cls || !examType || !academicYear || !Array.isArray(subjects)) {
      return res.status(400).json({
        success: false,
        message: 'studentId, class, examType, academicYear and subjects[] are required'
      });
    }

    const enriched = subjects.map(s => {
      const evalInfo = evaluateSubjectGrade({ marks: s.marks, total: s.total, examType });
      return {
        name: s.name,
        marks: s.marks,
        total: s.total,
        percentage: evalInfo.percentage,
        grade: s.grade || evalInfo.grade,
        _point: evalInfo.point,
        _passed: evalInfo.passed
      };
    });

    const totalMarks = enriched.reduce((acc, s) => acc + s.total, 0);
    const totalObtained = enriched.reduce((acc, s) => acc + s.marks, 0);
    const percentage = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(2)) : 0;
    const anyFailed = enriched.some(s => !s._passed);
    const gpa = anyFailed
      ? 0.0
      : parseFloat((enriched.reduce((acc, s) => acc + s._point, 0) / (enriched.length || 1)).toFixed(2));
    const cleanedSubjects = enriched.map(({ _point, _passed, ...rest }) => rest);

    const result = await ExamResult.create({
      studentId, studentName, class: cls, section: section || 'A',
      roll, examType, academicYear,
      subjects: cleanedSubjects, totalMarks, totalObtained, percentage, gpa
    });

    await audit(req, 'CREATE', 'ExamResult', result._id.toString(),
      `Result created for ${studentName} — ${examType} ${academicYear}`);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.publishResults = async (req, res) => {
  try {
    const { examType, academicYear, class: cls } = req.body;
    if (!examType || !academicYear) {
      return res.status(400).json({ success: false, message: 'examType and academicYear required' });
    }

    const filter = { examType, academicYear };
    if (cls) filter.class = cls;

    const publishedAt = new Date().toISOString();
    const updated = await ExamResult.updateMany(filter, { $set: { publishedAt } });

    await audit(req, 'PUBLISH', 'ExamResult', null,
      `Published ${examType} ${academicYear} results (${updated.modifiedCount} records)`);
    res.json({
      success: true,
      message: 'Results published successfully',
      count: updated.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.saveMeritRolls = async (req, res) => {
  try {
    const {
      class: cls,
      section = 'A',
      examType = 'Annual',
      academicYear = '2026',
      showNextRoll = true,
      entries = []
    } = req.body;

    if (!cls || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Class and student merit roll entries are required'
      });
    }

    const dbOk = runtimeStore.isDbConnected();
    const publishedAt = showNextRoll ? new Date().toISOString() : null;
    const updatedStudents = [];

    for (const item of entries) {
      const sid = String(item.studentId || '').trim();
      if (!sid) continue;
      const nextRollStr = item.nextRoll
        ? String(item.nextRoll).trim().padStart(2, '0')
        : null;
      const totalObtained = Number(item.totalObtained) || 0;
      const rank = Number(item.rank) || null;

      if (dbOk) {
        const stuDoc = await Student.findOneAndUpdate(
          { id: sid },
          {
            $set: {
              nextRoll: nextRollStr,
              nextRollExam: examType,
              showNextRoll: Boolean(showNextRoll),
              lastResultTotalObtained: totalObtained
            }
          },
          { new: true }
        ).lean();
        if (stuDoc) updatedStudents.push(stuDoc);

        await ExamResult.updateMany(
          { studentId: sid, academicYear: String(academicYear) },
          {
            $set: {
              nextRoll: nextRollStr,
              showNextRoll: Boolean(showNextRoll),
              ...(rank ? { position: rank } : {}),
              ...(publishedAt ? { publishedAt } : {})
            }
          }
        );
      }

      const rtStu = (runtimeStore.students || []).find(s => s.id === sid);
      if (rtStu) {
        rtStu.nextRoll = nextRollStr;
        rtStu.nextRollExam = examType;
        rtStu.showNextRoll = Boolean(showNextRoll);
        rtStu.lastResultTotalObtained = totalObtained;
        if (!dbOk) updatedStudents.push(rtStu);
      }
    }

    await audit(
      req,
      'SAVE_MERIT_ROLLS',
      'ExamResult',
      `${cls}-${section}`,
      `Updated merit/next class rolls (${examType}) for ${updatedStudents.length} students (show=${Boolean(showNextRoll)})`
    );

    res.json({
      success: true,
      message: showNextRoll
        ? 'Next class merit rolls saved & shown on published results (active upon class upgrade).'
        : 'Next class merit rolls saved (hidden from public view until enabled).',
      data: updatedStudents
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   DASHBOARD STATS
══════════════════════════════════════════════════════════════════ */

exports.getDashboardStats = async (req, res) => {
  try {
    if (!runtimeStore.isDbConnected()) {
      const todayStr = today();
      const todayAtt = (runtimeStore.attendance || []).filter(a => a.date === todayStr);
      return res.json({
        success: true,
        data: {
          totalStudents: runtimeStore.students.length,
          totalTeachers: runtimeStore.teachers.length,
          totalStaff: runtimeStore.staff.length,
          todayPresent: todayAtt.filter(a => a.status === 'Present' || a.status === 'Late').length,
          todayAbsent: todayAtt.filter(a => a.status === 'Absent').length,
          monthlyRevenue: runtimeStore.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0),
          monthlyExpenses: runtimeStore.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0),
          outstandingFees: runtimeStore.invoices.reduce((s, i) => s + (Number(i.dueAmount) || 0), 0),
          recentPayments: runtimeStore.payments.slice(0, 5),
          recentAdmissions: runtimeStore.admissions.slice(0, 5)
        }
      });
    }

    const todayStr = today();
    const [
      totalStudents,
      totalTeachers,
      totalStaff,
      todayAttendance,
      paymentSum,
      expenseSum,
      dueSum,
      recentPayments,
      recentAdmissions
    ] = await Promise.all([
      Student.countDocuments(),
      Teacher.countDocuments(),
      Staff.countDocuments(),
      Attendance.find({ date: todayStr }).lean(),
      Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]),
      FeeInvoice.aggregate([{ $group: { _id: null, total: { $sum: '$dueAmount' } } }]),
      Payment.find().sort({ createdAt: -1 }).limit(5).lean(),
      AdmissionApplication.find().sort({ createdAt: -1 }).limit(6).lean()
    ]);

    res.json({
      success: true,
      data: {
        totalStudents,
        totalTeachers,
        totalStaff,
        todayPresent: todayAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length,
        todayAbsent: todayAttendance.filter(a => a.status === 'Absent').length,
        monthlyRevenue: paymentSum[0]?.total ?? 0,
        monthlyExpenses: expenseSum[0]?.total ?? 0,
        outstandingFees: dueSum[0]?.total ?? 0,
        recentPayments,
        recentAdmissions
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   ANALYTICS
══════════════════════════════════════════════════════════════════ */

exports.getAnalytics = async (req, res) => {
  try {
    const academicYear = req.query.academicYear || new Date().getFullYear().toString();
    if (!runtimeStore.isDbConnected()) {
      return res.json({
        success: true,
        academicYear,
        data: { academic: { classPerformance: [], subjectFailRate: [], topStudents: [] }, attendance: { classWiseAttendance: [], mostAbsentStudents: [] }, finance: { monthlyTrend: [], collectionRate: 0 } }
      });
    }

    const [classPerformanceRaw, subjectFailRateRaw, topStudentsRaw, cwAttendanceRaw, mostAbsentRaw, totalInvoiced, totalCollected] = await Promise.all([
      ExamResult.aggregate([
        { $match: { academicYear } },
        {
          $group: {
            _id: '$class',
            avgGPA: { $avg: '$gpa' },
            avgPct: { $avg: '$percentage' },
            totalStudents: { $addToSet: '$studentId' },
            passed: { $sum: { $cond: [{ $gte: ['$gpa', 1.0] }, 1, 0] } }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      ExamResult.aggregate([
        { $match: { academicYear } },
        { $unwind: '$subjects' },
        {
          $group: {
            _id: '$subjects.name',
            total: { $sum: 1 },
            failed: { $sum: { $cond: [{ $lt: ['$subjects.percentage', 33] }, 1, 0] } }
          }
        },
        { $sort: { failed: -1 } },
        { $limit: 10 }
      ]),
      ExamResult.aggregate([
        { $match: { academicYear } },
        { $sort: { gpa: -1, percentage: -1 } },
        { $limit: 5 },
        { $project: { _id: 0, studentId: 1, studentName: 1, class: 1, gpa: 1, percentage: 1 } }
      ]),
      Attendance.aggregate([
        {
          $group: {
            _id: '$class',
            total: { $sum: 1 },
            present: { $sum: { $cond: [{ $in: ['$status', ['Present', 'Late']] }, 1, 0] } },
            absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Attendance.aggregate([
        { $match: { status: 'Absent' } },
        {
          $group: {
            _id: '$studentId',
            studentName: { $first: '$studentName' },
            class: { $first: '$class' },
            absences: { $sum: 1 }
          }
        },
        { $sort: { absences: -1 } },
        { $limit: 5 }
      ]),
      FeeInvoice.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }])
    ]);

    const invoicedAmt = totalInvoiced[0]?.total || 0;
    const collectedAmt = totalCollected[0]?.total || 0;

    res.json({
      success: true,
      academicYear,
      data: {
        academic: {
          classPerformance: classPerformanceRaw.map(r => ({
            class: r._id,
            avgGPA: parseFloat((r.avgGPA || 0).toFixed(2)),
            avgPercentage: parseFloat((r.avgPct || 0).toFixed(1)),
            totalStudents: r.totalStudents.length,
            passed: r.passed
          })),
          subjectFailRate: subjectFailRateRaw.map(r => ({
            subject: r._id,
            failRate: r.total > 0 ? parseFloat(((r.failed / r.total) * 100).toFixed(1)) : 0
          })),
          topStudents: topStudentsRaw
        },
        attendance: {
          classWiseAttendance: cwAttendanceRaw.map(r => ({
            class: r._id,
            rate: r.total > 0 ? parseFloat(((r.present / r.total) * 100).toFixed(1)) : 0,
            present: r.present,
            absent: r.absent,
            total: r.total
          })),
          mostAbsentStudents: mostAbsentRaw.map(r => ({
            studentId: r._id,
            studentName: r.studentName,
            class: r.class,
            absences: r.absences
          }))
        },
        finance: {
          monthlyTrend: [],
          collectionRate: invoicedAmt > 0 ? parseFloat(((collectedAmt / invoicedAmt) * 100).toFixed(1)) : 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   USERS  (SuperAdmin-only credential & user management)
══════════════════════════════════════════════════════════════════ */

function findRuntimeUserIndex(paramId) {
  const raw = String(paramId || '').trim();
  const lower = raw.toLowerCase();
  return runtimeStore.users.findIndex(
    u =>
      String(u._id || '') === raw ||
      u.id === raw ||
      (u.userId && u.userId.toLowerCase() === lower) ||
      (u.email && u.email.toLowerCase() === lower) ||
      (u.phone && u.phone.toLowerCase() === lower)
  );
}

function isEmailFormat(val) {
  return typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sendUserWriteError(res, err) {
  if (err && err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'This Login ID, Email, or Phone is already assigned to another user.'
    });
  }
  return res.status(500).json({ success: false, message: err?.message || 'Internal Server Error' });
}

function isSelfUser(actor, target) {
  if (!actor || !target) return false;
  const pairs = [
    [actor._id, target._id],
    [actor.id, target.id],
    [actor.userId, target.userId]
  ];
  return pairs.some(([a, b]) => a && b && String(a) === String(b));
}

async function hasIdentifierConflict({ dbOk, excludeMongoId, excludeRuntimeIdx, userId, email, phone }) {
  const checks = [];
  const normId = userId ? String(userId).trim() : '';
  const normEmail = email ? String(email).trim().toLowerCase() : '';
  const normPhone = phone ? String(phone).trim() : '';

  if (dbOk) {
    const orConds = [];
    if (normId) {
      const idRegex = new RegExp(`^${escapeRegex(normId)}$`, 'i');
      orConds.push({ userId: idRegex }, { email: normId.toLowerCase() }, { phone: normId });
    }
    if (normEmail) {
      const emailRegex = new RegExp(`^${escapeRegex(normEmail)}$`, 'i');
      orConds.push({ email: normEmail }, { userId: emailRegex });
    }
    if (normPhone) {
      orConds.push({ phone: normPhone }, { userId: normPhone });
    }
    if (orConds.length === 0) return false;
    const query = { $or: orConds };
    if (excludeMongoId) query._id = { $ne: excludeMongoId };
    const hit = await User.findOne(query).lean();
    return Boolean(hit);
  }

  const values = [normId, normEmail, normPhone].filter(Boolean).map(v => v.toLowerCase());
  return runtimeStore.users.some((u, idx) => {
    if (idx === excludeRuntimeIdx) return false;
    const existing = [u.userId, u.email, u.phone].filter(Boolean).map(v => String(v).trim().toLowerCase());
    return values.some(v => existing.includes(v));
  });
}

const PORTAL_USER_ROLES = ['SuperAdmin', 'Admin', 'Accountant', 'Teacher'];

exports.getUsers = async (req, res) => {
  try {
    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    } else {
      filter.role = { $nin: ['Student', 'Parent', 'Staff'] };
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { userId: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    if (runtimeStore.isDbConnected()) {
      const users = await User.find(filter)
        .select('+encryptedPassword -password')
        .sort({ createdAt: -1 })
        .lean();
      const safeUsers = users.map(serializeUserForSuperAdmin);
      return res.json({ success: true, count: safeUsers.length, data: safeUsers });
    }

    const q = (req.query.search || '').toLowerCase();
    const users = runtimeStore.users
      .filter(u => {
        const matchRole = req.query.role
          ? u.role === req.query.role
          : (u.role !== 'Student' && u.role !== 'Parent' && u.role !== 'Staff');
        const matchStatus = !req.query.status || u.status === req.query.status;
        const matchSearch =
          !q ||
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.userId?.toLowerCase().includes(q) ||
          u.phone?.toLowerCase().includes(q);
        return matchRole && matchStatus && matchSearch;
      })
      .map(serializeUserForSuperAdmin);

    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const {
      id,
      userId,
      teacherId,
      staffId,
      name,
      email,
      password,
      role,
      phone,
      avatar,
      department,
      studentId,
      status
    } = req.body;

    const cleanLoginId = String(userId || email || phone || '').trim();
    const cleanEmail = email ? String(email).trim().toLowerCase() : (isEmailFormat(cleanLoginId) ? cleanLoginId.toLowerCase() : undefined);
    const cleanPhone = phone ? String(phone).trim() : undefined;

    if (!name || !cleanLoginId || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, login ID (email/phone/ID), password, and role are required'
      });
    }
    if (String(password).length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 4 characters long'
      });
    }

    if (!PORTAL_USER_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be one of: ${PORTAL_USER_ROLES.join(', ')}`
      });
    }

    const finalId = id || `U-${Date.now().toString().slice(-5)}`;
    const dbOk = runtimeStore.isDbConnected();

    if (await hasIdentifierConflict({ dbOk, userId: cleanLoginId, email: cleanEmail, phone: cleanPhone })) {
      return res.status(409).json({
        success: false,
        message: 'This ID, Email, or Phone is already assigned to another user'
      });
    }

    if (teacherId) {
      const existingTeacherUser = dbOk
        ? await User.findOne({ teacherId, role: 'Teacher' }).lean()
        : runtimeStore.users.find(u => u.teacherId === teacherId && u.role === 'Teacher');
      if (existingTeacherUser) {
        return res.status(409).json({
          success: false,
          message: 'This teacher already has login credentials assigned'
        });
      }
    }

    if (staffId) {
      const existingStaffUser = dbOk
        ? await User.findOne({ staffId, role: 'Accountant' }).lean()
        : runtimeStore.users.find(u => u.staffId === staffId && u.role === 'Accountant');
      if (existingStaffUser) {
        return res.status(409).json({
          success: false,
          message: 'This account assistant already has Accountant login credentials assigned'
        });
      }
    }

    if (dbOk) {
      const createDoc = {
        id: finalId,
        userId: cleanLoginId,
        name: name.trim(),
        password: String(password),
        role,
        avatar: avatar || name.trim().slice(0, 2).toUpperCase(),
        status: status || 'Active',
        ...(teacherId ? { teacherId } : {}),
        ...(staffId ? { staffId } : {}),
        ...(cleanEmail ? { email: cleanEmail } : {}),
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        ...(department ? { department } : {}),
        ...(studentId ? { studentId } : {})
      };
      const userDoc = await User.create(createDoc);

      const reloaded = await User.findById(userDoc._id).select('+encryptedPassword -password').lean();
      const safeUser = serializeUserForSuperAdmin(reloaded);
      runtimeStore.users.unshift({
        ...reloaded,
        password: userDoc.password
      });

      await audit(req, 'CREATE_USER', 'User', safeUser._id?.toString() || finalId,
        `Created ${role} credentials for ${name} (ID: ${cleanLoginId})`);
      return res.status(201).json({ success: true, data: safeUser });
    }

    const passwordHash = await hashPassword(String(password));
    const encrypted = encryptPassword(String(password));
    const runtimePayload = {
      id: finalId,
      userId: cleanLoginId,
      name: name.trim(),
      password: passwordHash,
      encryptedPassword: encrypted,
      role,
      avatar: avatar || name.trim().slice(0, 2).toUpperCase(),
      status: status || 'Active',
      ...(teacherId ? { teacherId } : {}),
      ...(staffId ? { staffId } : {}),
      ...(cleanPhone ? { phone: cleanPhone } : {}),
      ...(department ? { department } : {}),
      ...(studentId ? { studentId } : {})
    };
    runtimeStore.users.unshift(runtimePayload);
    await audit(req, 'CREATE_USER', 'User', finalId,
      `Created ${role} credentials for ${name} (ID: ${cleanLoginId})`);
    res.status(201).json({ success: true, data: serializeUserForSuperAdmin(runtimePayload) });
  } catch (err) {
    return sendUserWriteError(res, err);
  }
};

exports.updateUserCredentials = async (req, res) => {
  try {
    const { userId, email, phone, password, name, department, role } = req.body;
    const hasNewId = userId !== undefined && String(userId).trim() !== '';
    const hasNewPassword = password !== undefined && String(password) !== '';

    if (hasNewPassword && String(password).length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 4 characters long'
      });
    }

    const dbOk = runtimeStore.isDbConnected();

    if (dbOk) {
      const targetDoc = await User.findOne(buildUserLookupFilter(req.params.id)).select('+encryptedPassword');
      if (!targetDoc) {
        return res.status(404).json({ success: false, message: 'User not found in database' });
      }

      const nextUserId = hasNewId ? String(userId).trim() : targetDoc.userId;
      const idChanged = hasNewId && nextUserId !== targetDoc.userId;

      let nextEmail = targetDoc.email;
      if (email !== undefined) {
        nextEmail = email ? String(email).trim().toLowerCase() : undefined;
      } else if (idChanged) {
        nextEmail = isEmailFormat(nextUserId) ? nextUserId.toLowerCase() : undefined;
      }

      let nextPhone = targetDoc.phone;
      if (phone !== undefined) {
        nextPhone = phone ? String(phone).trim() : undefined;
      } else if (idChanged && targetDoc.phone === targetDoc.userId) {
        nextPhone = undefined;
      }

      if (await hasIdentifierConflict({
        dbOk: true,
        excludeMongoId: targetDoc._id,
        userId: nextUserId,
        email: nextEmail,
        phone: nextPhone
      })) {
        return res.status(409).json({
          success: false,
          message: 'Another user already uses that ID, email, or phone'
        });
      }

      if (name !== undefined && name.trim()) targetDoc.name = name.trim();
      if (department !== undefined) targetDoc.department = department;
      if (role !== undefined && PORTAL_USER_ROLES.includes(role)) {
        if (targetDoc.role === 'SuperAdmin' && role !== 'SuperAdmin') {
          const saCount = await User.countDocuments({ role: 'SuperAdmin' });
          if (saCount <= 1) {
            return res.status(400).json({ success: false, message: 'Cannot downgrade the sole Super Admin account' });
          }
        }
        targetDoc.role = role;
      }

      targetDoc.userId = nextUserId;
      targetDoc.email = nextEmail;
      targetDoc.phone = nextPhone;

      if (hasNewPassword) {
        targetDoc.password = String(password);
        targetDoc.tokenVersion = (targetDoc.tokenVersion || 0) + 1;
        targetDoc.passwordChangedAt = new Date();
      } else if (idChanged) {
        targetDoc.tokenVersion = (targetDoc.tokenVersion || 0) + 1;
      }

      await targetDoc.save();

      const reloaded = await User.findById(targetDoc._id).select('+encryptedPassword -password').lean();
      const safeUser = serializeUserForSuperAdmin(reloaded);

      const rIdx = findRuntimeUserIndex(req.params.id);
      if (rIdx !== -1) {
        runtimeStore.users[rIdx] = { ...reloaded, password: targetDoc.password };
      }

      const refreshedToken = isSelfUser(req.user, targetDoc) ? issueAuthToken(targetDoc) : undefined;

      await audit(req, 'UPDATE_CREDENTIALS', 'User', targetDoc._id.toString(),
        `Updated credentials for ${targetDoc.name} (${targetDoc.role}, ID: ${nextUserId})${hasNewPassword ? ' [password rotated]' : ''}`);

      return res.json({ success: true, data: safeUser, refreshedToken });
    }

    const rIdx = findRuntimeUserIndex(req.params.id);
    if (rIdx === -1) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const target = runtimeStore.users[rIdx];
    const nextUserId = hasNewId ? String(userId).trim() : target.userId;
    const idChanged = hasNewId && nextUserId !== target.userId;

    let nextEmail = target.email;
    if (email !== undefined) {
      nextEmail = email ? String(email).trim().toLowerCase() : undefined;
    } else if (idChanged) {
      nextEmail = isEmailFormat(nextUserId) ? nextUserId.toLowerCase() : undefined;
    }

    let nextPhone = target.phone;
    if (phone !== undefined) {
      nextPhone = phone ? String(phone).trim() : undefined;
    } else if (idChanged && target.phone === target.userId) {
      nextPhone = undefined;
    }

    if (await hasIdentifierConflict({
      dbOk: false,
      excludeRuntimeIdx: rIdx,
      userId: nextUserId,
      email: nextEmail,
      phone: nextPhone
    })) {
      return res.status(409).json({
        success: false,
        message: 'Another user already uses that ID, email, or phone'
      });
    }

    if (role !== undefined && PORTAL_USER_ROLES.includes(role)) {
      if (target.role === 'SuperAdmin' && role !== 'SuperAdmin') {
        const saCount = runtimeStore.users.filter(u => u.role === 'SuperAdmin').length;
        if (saCount <= 1) {
          return res.status(400).json({ success: false, message: 'Cannot downgrade the sole Super Admin account' });
        }
      }
      target.role = role;
    }

    if (name !== undefined && name.trim()) target.name = name.trim();
    if (department !== undefined) target.department = department;
    target.userId = nextUserId;
    target.email = nextEmail;
    target.phone = nextPhone;

    if (hasNewPassword) {
      target.password = await hashPassword(String(password));
      target.encryptedPassword = encryptPassword(String(password));
      target.tokenVersion = (target.tokenVersion || 0) + 1;
      target.passwordChangedAt = new Date().toISOString();
    } else if (idChanged) {
      target.tokenVersion = (target.tokenVersion || 0) + 1;
    }

    const refreshedToken = isSelfUser(req.user, target) ? issueAuthToken(target) : undefined;

    await audit(req, 'UPDATE_CREDENTIALS', 'User', target.id || target.userId,
      `Updated credentials for ${target.name} (${target.role}, ID: ${nextUserId})${hasNewPassword ? ' [password rotated]' : ''}`);

    res.json({ success: true, data: serializeUserForSuperAdmin(target), refreshedToken });
  } catch (err) {
    return sendUserWriteError(res, err);
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Active', 'Suspended', 'Pending'];
    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `status must be one of: ${allowedStatuses.join(', ')}`
      });
    }

    if (runtimeStore.isDbConnected()) {
      const existing = await User.findOne(buildUserLookupFilter(req.params.id));
      if (!existing) return res.status(404).json({ success: false, message: 'User not found in database' });

      if (existing.role === 'SuperAdmin' && status === 'Suspended') {
        const activeSuperAdmins = await User.countDocuments({ role: 'SuperAdmin', status: 'Active' });
        if (activeSuperAdmins <= 1) {
          return res.status(400).json({ success: false, message: 'Cannot suspend the sole active Super Admin account' });
        }
      }

      const user = await User.findByIdAndUpdate(
        existing._id,
        { $set: { status } },
        { new: true }
      ).select('+encryptedPassword -password').lean();

      const rIdx = findRuntimeUserIndex(req.params.id);
      if (rIdx !== -1) runtimeStore.users[rIdx].status = status;

      await audit(req, 'UPDATE_STATUS', 'User', user._id?.toString() || user.userId,
        `Status of ${user.name} changed to ${status}`);
      return res.json({ success: true, data: serializeUserForSuperAdmin(user) });
    }

    const rIdx = findRuntimeUserIndex(req.params.id);
    if (rIdx === -1) return res.status(404).json({ success: false, message: 'User not found' });
    const rUser = runtimeStore.users[rIdx];

    if (rUser.role === 'SuperAdmin' && status === 'Suspended') {
      const activeSuperAdmins = runtimeStore.users.filter(u => u.role === 'SuperAdmin' && u.status === 'Active').length;
      if (activeSuperAdmins <= 1) {
        return res.status(400).json({ success: false, message: 'Cannot suspend the sole active Super Admin account' });
      }
    }

    rUser.status = status;
    await audit(req, 'UPDATE_STATUS', 'User', rUser.id || rUser.userId,
      `Status of ${rUser.name} changed to ${status}`);
    res.json({ success: true, data: serializeUserForSuperAdmin(rUser) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const target = await User.findOne(buildUserLookupFilter(req.params.id));
      if (!target) return res.status(404).json({ success: false, message: 'User not found in database' });

      if (target.role === 'SuperAdmin') {
        const saCount = await User.countDocuments({ role: 'SuperAdmin' });
        if (saCount <= 1) {
          return res.status(400).json({ success: false, message: 'Cannot delete the sole Super Admin account' });
        }
      }

      // Deletes ONLY the login User document; Teacher/Staff profile records remain intact.
      await User.findByIdAndDelete(target._id);
      const rIdx = findRuntimeUserIndex(req.params.id);
      if (rIdx !== -1) runtimeStore.users.splice(rIdx, 1);

      await audit(req, 'DELETE_USER', 'User', target._id.toString(),
        `Deleted login credentials for ${target.name} (${target.role}, ID: ${target.userId || target.email})`);
      return res.json({ success: true, message: 'Login credentials removed successfully' });
    }

    const rIdx = findRuntimeUserIndex(req.params.id);
    if (rIdx === -1) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const target = runtimeStore.users[rIdx];
    if (target.role === 'SuperAdmin') {
      const saCount = runtimeStore.users.filter(u => u.role === 'SuperAdmin').length;
      if (saCount <= 1) {
        return res.status(400).json({ success: false, message: 'Cannot delete the sole Super Admin account' });
      }
    }

    runtimeStore.users.splice(rIdx, 1);
    await audit(req, 'DELETE_USER', 'User', target.id || target.userId,
      `Deleted login credentials for ${target.name} (${target.role}, ID: ${target.userId || target.email})`);
    res.json({ success: true, message: 'Login credentials removed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getUserAuditLogs = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const logs = await AuditLog.find({ resource: 'User' })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      return res.json({ success: true, data: logs });
    }
    const logs = runtimeStore.auditLogs.filter(l => l.resource === 'User').slice(0, 100);
    res.json({ success: true, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   CLASSES, EXAMS, ROUTINES & SETTINGS (MongoDB Backed)
══════════════════════════════════════════════════════════════════ */

function sortAcademicClasses(list = []) {
  return [...list].sort((a, b) => {
    const numA = /^\d+$/.test(String(a.classId || '')) ? Number(a.classId) : null;
    const numB = /^\d+$/.test(String(b.classId || '')) ? Number(b.classId) : null;
    if (numA !== null && numB !== null) return numA - numB;
    const ordA = Number.isFinite(Number(a.order)) ? Number(a.order) : (numA !== null ? numA * 10 : 1000);
    const ordB = Number.isFinite(Number(b.order)) ? Number(b.order) : (numB !== null ? numB * 10 : 1000);
    if (ordA !== ordB) return ordA - ordB;
    return String(a.name || a.classId).localeCompare(String(b.name || b.classId));
  });
}

exports.getClasses = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const classes = await AcademicClass.find().lean();
      return res.json({ success: true, data: sortAcademicClasses(classes) });
    }
    res.json({ success: true, data: sortAcademicClasses(runtimeStore.classes || []) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createClass = async (req, res) => {
  try {
    const rawName = String(req.body.name || '').trim();
    if (!rawName) {
      return res.status(400).json({ success: false, message: 'Class name is required' });
    }

    const derivedIdMatch = rawName.match(/^class\s+(\d+)$/i);
    const rawClassId = String(
      req.body.classId || (derivedIdMatch ? derivedIdMatch[1] : rawName.replace(/\s+/g, '-'))
    ).trim();
    if (!rawClassId) {
      return res.status(400).json({ success: false, message: 'Valid classId is required' });
    }

    const rawSections = Array.isArray(req.body.sections)
      ? Array.from(new Set(req.body.sections.map(s => String(s || '').trim().toUpperCase()).filter(Boolean)))
      : ['A'];
    const sections = rawSections.length > 0 ? rawSections : ['A'];

    const isNumeric = /^\d+$/.test(rawClassId);
    const payload = {
      classId: rawClassId,
      name: rawName,
      sections,
      totalStudents: Number(req.body.totalStudents) || 0,
      classTeacher: String(req.body.classTeacher || '').trim(),
      sectionTeachers: req.body.sectionTeachers && typeof req.body.sectionTeachers === 'object' ? req.body.sectionTeachers : {},
      room: String(req.body.room || '').trim(),
      order: Number.isFinite(Number(req.body.order))
        ? Number(req.body.order)
        : isNumeric
        ? Number(rawClassId) * 10
        : 5
    };

    const dbOk = runtimeStore.isDbConnected();
    if (dbOk) {
      const existing = await AcademicClass.findOne({
        $or: [{ classId: rawClassId }, { name: new RegExp(`^${rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }]
      }).lean();
      if (existing) {
        return res.status(409).json({
          success: false,
          message: `Class "${rawName}" (${rawClassId}) already exists.`
        });
      }
      const created = await AcademicClass.create(payload);
      runtimeStore.classes = sortAcademicClasses([...(runtimeStore.classes || []), created.toObject()]);
      await audit(req, 'CREATE_CLASS', 'AcademicClass', created.classId, `Created Class ${created.name}`);
      return res.status(201).json({ success: true, data: created });
    }

    const dup = (runtimeStore.classes || []).find(
      c => String(c.classId).toLowerCase() === rawClassId.toLowerCase() || String(c.name).toLowerCase() === rawName.toLowerCase()
    );
    if (dup) {
      return res.status(409).json({
        success: false,
        message: `Class "${rawName}" (${rawClassId}) already exists.`
      });
    }
    runtimeStore.classes = sortAcademicClasses([...(runtimeStore.classes || []), payload]);
    res.status(201).json({ success: true, data: payload });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.updateClass = async (req, res) => {
  try {
    const payload = { ...req.body, classId: req.params.classId };
    delete payload._id;

    if (runtimeStore.isDbConnected()) {
      const updated = await AcademicClass.findOneAndUpdate(
        { classId: req.params.classId },
        { $set: payload },
        { new: true, upsert: true }
      );
      const rtList = runtimeStore.classes || [];
      const rtIdx = rtList.findIndex(c => String(c.classId) === String(req.params.classId));
      if (rtIdx !== -1) rtList[rtIdx] = updated.toObject();
      else rtList.push(updated.toObject());
      runtimeStore.classes = sortAcademicClasses(rtList);
      await audit(req, 'UPDATE_CLASS', 'AcademicClass', req.params.classId, `Updated Class ${updated.name}`);
      return res.json({ success: true, data: updated });
    }

    const rtList = runtimeStore.classes || [];
    const rtIdx = rtList.findIndex(c => String(c.classId) === String(req.params.classId));
    if (rtIdx !== -1) rtList[rtIdx] = { ...rtList[rtIdx], ...payload };
    else rtList.push(payload);
    runtimeStore.classes = sortAcademicClasses(rtList);
    res.json({ success: true, data: payload });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteClass = async (req, res) => {
  try {
    const targetId = String(req.params.classId || '').trim();
    if (runtimeStore.isDbConnected()) {
      const deleted = await AcademicClass.findOneAndDelete({ classId: targetId });
      runtimeStore.classes = (runtimeStore.classes || []).filter(c => String(c.classId) !== targetId);
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Class not found in database' });
      }
      await audit(req, 'DELETE_CLASS', 'AcademicClass', targetId, `Deleted Class ${deleted.name}`);
      return res.json({ success: true, message: `Class ${deleted.name} deleted successfully` });
    }

    const prev = (runtimeStore.classes || []).length;
    runtimeStore.classes = (runtimeStore.classes || []).filter(c => String(c.classId) !== targetId);
    if (runtimeStore.classes.length === prev) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }
    res.json({ success: true, message: 'Class deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getExams = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const exams = await Exam.find().sort({ createdAt: -1, date: 1 }).lean();
      return res.json({ success: true, data: exams });
    }
    res.json({ success: true, data: runtimeStore.exams });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createExam = async (req, res) => {
  try {
    const id = req.body.id || `EXM-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;
    const defaults = getExamDefaults(req.body.examName);
    const payload = {
      ...req.body,
      id,
      totalMarks: Number(req.body.totalMarks) || defaults.fullMarks,
      passMarks: Number(req.body.passMarks) || defaults.passMarks,
    };

    if (runtimeStore.isDbConnected()) {
      const exam = await Exam.create(payload);
      runtimeStore.exams.unshift(exam.toObject());
      await audit(req, 'CREATE_EXAM', 'Exam', exam.id, `Created exam ${exam.examName} (${exam.subject})`);
      return res.status(201).json({ success: true, data: exam });
    }

    runtimeStore.exams.unshift(payload);
    res.status(201).json({ success: true, data: payload });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.updateExam = async (req, res) => {
  try {
    const updateBody = { ...req.body };
    delete updateBody._id;

    if (runtimeStore.isDbConnected()) {
      let updated = await Exam.findOneAndUpdate(
        { id: req.params.id },
        { $set: updateBody },
        { new: true, runValidators: true }
      );
      if (!updated && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        updated = await Exam.findByIdAndUpdate(req.params.id, { $set: updateBody }, { new: true, runValidators: true });
      }
      if (!updated) return res.status(404).json({ success: false, message: 'Exam not found' });
      await audit(req, 'UPDATE_EXAM', 'Exam', req.params.id, `Updated exam ${updated.subject}`);
      return res.json({ success: true, data: updated });
    }

    runtimeStore.exams = runtimeStore.exams.map(e => (e.id === req.params.id ? { ...e, ...updateBody } : e));
    res.json({ success: true, data: { id: req.params.id, ...updateBody } });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.deleteExam = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let deleted = await Exam.findOneAndDelete({ id: req.params.id });
      if (!deleted && /^[a-f0-9]{24}$/i.test(req.params.id)) {
        deleted = await Exam.findByIdAndDelete(req.params.id);
      }
      runtimeStore.exams = runtimeStore.exams.filter(e => e.id !== req.params.id);
      if (!deleted) return res.status(404).json({ success: false, message: 'Exam not found in database' });
      await audit(req, 'DELETE_EXAM', 'Exam', req.params.id, `Deleted exam ${req.params.id}`);
      return res.json({ success: true, message: 'Exam deleted from MongoDB successfully' });
    }

    const prev = runtimeStore.exams.length;
    runtimeStore.exams = runtimeStore.exams.filter(e => e.id !== req.params.id);
    if (runtimeStore.exams.length === prev) return res.status(404).json({ success: false, message: 'Exam not found' });
    res.json({ success: true, message: 'Exam deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getRoutines = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const docs = await ClassRoutine.find().lean();
      const map = {};
      for (const doc of docs) {
        map[doc.routineKey] = doc.periods || [];
      }
      return res.json({ success: true, data: map });
    }
    res.json({ success: true, data: runtimeStore.routines });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.saveRoutine = async (req, res) => {
  try {
    const periods = Array.isArray(req.body.periods) ? req.body.periods : [];
    const routineKey = req.params.key;

    if (runtimeStore.isDbConnected()) {
      const doc = await ClassRoutine.findOneAndUpdate(
        { routineKey },
        { $set: { routineKey, periods } },
        { new: true, upsert: true }
      );
      runtimeStore.routines[routineKey] = doc.periods;
      await audit(req, 'SAVE_ROUTINE', 'ClassRoutine', routineKey, `Saved routine for ${routineKey}`);
      return res.json({ success: true, data: doc.periods });
    }

    runtimeStore.routines[routineKey] = periods;
    res.json({ success: true, data: periods });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.getSettings = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      let settings = await SchoolSettings.findOne({ key: 'default' }).lean();
      if (!settings) {
        settings = await SchoolSettings.create(runtimeStore.settings);
      }
      return res.json({ success: true, data: settings });
    }
    res.json({ success: true, data: runtimeStore.settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const payload = { ...req.body, key: 'default' };
    delete payload._id;
    // bKash number changes MUST go through SuperAdmin approval workflow
    delete payload.bkashNumber;
    delete payload.bkashPendingNumber;
    delete payload.bkashRequestedBy;
    delete payload.bkashRequestedAt;
    delete payload.bkashRequestStatus;

    if (runtimeStore.isDbConnected()) {
      const settings = await SchoolSettings.findOneAndUpdate(
        { key: 'default' },
        { $set: payload },
        { new: true, upsert: true }
      );
      runtimeStore.settings = settings.toObject();
      await audit(req, 'UPDATE_SETTINGS', 'SchoolSettings', 'default', 'Updated school institutional settings');
      return res.json({ success: true, data: settings });
    }

    runtimeStore.settings = { ...runtimeStore.settings, ...payload };
    res.json({ success: true, data: runtimeStore.settings });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.requestBkashChange = async (req, res) => {
  try {
    const requestedNumber = String(req.body?.requestedNumber || '').trim();
    if (!requestedNumber || requestedNumber.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid bKash number (at least 6 characters).'
      });
    }

    const currentSettings = runtimeStore.isDbConnected()
      ? (await SchoolSettings.findOne({ key: 'default' }).lean()) || runtimeStore.settings
      : runtimeStore.settings;

    if (String(currentSettings?.bkashNumber || '').trim() === requestedNumber) {
      return res.status(400).json({
        success: false,
        message: 'New bKash number must be different from the currently active bKash number.'
      });
    }

    const requestedBy = req.user?.name || req.user?.userId || 'Admin';
    const requestedAt = new Date().toLocaleString('en-US', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const patch = {
      bkashPendingNumber: requestedNumber,
      bkashRequestedBy: requestedBy,
      bkashRequestedAt: requestedAt,
      bkashRequestStatus: 'pending'
    };

    if (runtimeStore.isDbConnected()) {
      const settings = await SchoolSettings.findOneAndUpdate(
        { key: 'default' },
        { $set: patch },
        { new: true, upsert: true }
      );
      runtimeStore.settings = settings.toObject();
      await audit(
        req,
        'REQUEST_BKASH_CHANGE',
        'SchoolSettings',
        'default',
        `Admin ${requestedBy} requested bKash change to ${requestedNumber}`
      );
      return res.json({ success: true, data: settings });
    }

    runtimeStore.settings = { ...runtimeStore.settings, ...patch };
    res.json({ success: true, data: runtimeStore.settings });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.approveBkashChange = async (req, res) => {
  try {
    const currentSettings = runtimeStore.isDbConnected()
      ? await SchoolSettings.findOne({ key: 'default' }).lean()
      : runtimeStore.settings;

    const pendingNum = String(currentSettings?.bkashPendingNumber || '').trim();
    if (!pendingNum || currentSettings?.bkashRequestStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'No pending bKash number change request found.'
      });
    }

    const patch = {
      bkashNumber: pendingNum,
      bkashPendingNumber: '',
      bkashRequestStatus: 'approved'
    };

    if (runtimeStore.isDbConnected()) {
      const settings = await SchoolSettings.findOneAndUpdate(
        { key: 'default' },
        { $set: patch },
        { new: true, upsert: true }
      );
      runtimeStore.settings = settings.toObject();
      await audit(
        req,
        'APPROVE_BKASH_CHANGE',
        'SchoolSettings',
        'default',
        `SuperAdmin approved bKash number update to ${pendingNum}`
      );
      return res.json({ success: true, data: settings });
    }

    runtimeStore.settings = { ...runtimeStore.settings, ...patch };
    res.json({ success: true, data: runtimeStore.settings });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.rejectBkashChange = async (req, res) => {
  try {
    const currentSettings = runtimeStore.isDbConnected()
      ? await SchoolSettings.findOne({ key: 'default' }).lean()
      : runtimeStore.settings;

    if (currentSettings?.bkashRequestStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'No pending bKash number change request found.'
      });
    }

    const rejectedNum = currentSettings?.bkashPendingNumber || '';
    const patch = {
      bkashPendingNumber: '',
      bkashRequestStatus: 'rejected'
    };

    if (runtimeStore.isDbConnected()) {
      const settings = await SchoolSettings.findOneAndUpdate(
        { key: 'default' },
        { $set: patch },
        { new: true, upsert: true }
      );
      runtimeStore.settings = settings.toObject();
      await audit(
        req,
        'REJECT_BKASH_CHANGE',
        'SchoolSettings',
        'default',
        `SuperAdmin rejected bKash number change (${rejectedNum})`
      );
      return res.json({ success: true, data: settings });
    }

    runtimeStore.settings = { ...runtimeStore.settings, ...patch };
    res.json({ success: true, data: runtimeStore.settings });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
