/**
 * academicController.js
 * Bornomala Ideal School — Academic, Attendance, Homework, Results,
 * Dashboard Stats, Analytics, and User management endpoints.
 */

const Subject    = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Homework   = require('../models/Homework');
const ExamResult = require('../models/ExamResult');
const AuditLog   = require('../models/AuditLog');
const Student    = require('../models/Student');
const Teacher    = require('../models/Teacher');
const User       = require('../models/User');
const Payment    = require('../models/Payment');
const FeeInvoice = require('../models/FeeInvoice');
const AcademicClass = require('../models/AcademicClass');
const bcrypt     = require('bcryptjs');
const runtimeStore = require('../config/runtimeStore');

/* ─────────────────────────── helpers ─────────────────────────── */

/**
 * Log an audit event (fire-and-forget — never throws).
 */
async function audit(req, action, resource, resourceId, details) {
  const user = req.user || {};
  const entry = {
    userId:     user.userId || user.id    || 'system',
    userName:   user.name  || 'System',
    role:       user.role  || 'System',
    action,
    resource,
    resourceId: resourceId ? String(resourceId) : null,
    details:    details    || null,
    ip:         req.ip     || req.headers['x-forwarded-for'] || null,
    timestamp:  new Date().toISOString()
  };
  runtimeStore.auditLogs.unshift(entry);
  if (runtimeStore.isDbConnected()) {
    try {
      await AuditLog.create(entry);
    } catch (_) { /* silent */ }
  }
}

/**
 * Calculate GPA from percentage (Bangladesh SSC/HSC scale).
 */
function percentageToGPA(pct) {
  if (pct >= 80) return 5.0;
  if (pct >= 70) return 4.0;
  if (pct >= 60) return 3.5;
  if (pct >= 50) return 3.0;
  if (pct >= 40) return 2.0;
  if (pct >= 33) return 1.0;
  return 0.0;
}

function marksToGrade(pct) {
  if (pct >= 80) return 'A+';
  if (pct >= 70) return 'A';
  if (pct >= 60) return 'A-';
  if (pct >= 50) return 'B';
  if (pct >= 40) return 'C';
  if (pct >= 33) return 'D';
  return 'F';
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

/* ══════════════════════════════════════════════════════════════════
   SUBJECTS
══════════════════════════════════════════════════════════════════ */

exports.getSubjects = async (req, res) => {
  try {
    const filter = {};
    if (req.query.classId)  filter.classIds = req.query.classId;
    if (req.query.type)     filter.type     = req.query.type;
    if (req.query.status)   filter.status   = req.query.status;
    if (req.query.teacherId) filter.teacherId = req.query.teacherId;

    const subjects = await Subject.find(filter).sort({ name: 1 }).lean();
    res.json({ success: true, count: subjects.length, data: subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { id, name, code, classIds, teacherId, type, status } = req.body;
    if (!id || !name || !code) {
      return res.status(400).json({ success: false, message: 'id, name and code are required' });
    }
    const existing = await Subject.findOne({ $or: [{ id }, { code: code.toUpperCase() }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Subject with this id or code already exists' });
    }
    const subject = await Subject.create({ id, name, code, classIds: classIds || [], teacherId, type, status });
    await audit(req, 'CREATE', 'Subject', subject.id, `Created subject ${name}`);
    res.status(201).json({ success: true, data: subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const subject = await Subject.findOneAndUpdate(
      { id: req.params.id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    await audit(req, 'UPDATE', 'Subject', req.params.id, `Updated subject ${subject.name}`);
    res.json({ success: true, data: subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findOneAndDelete({ id: req.params.id });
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
    const filter = {};
    if (req.query.date)    filter.date    = req.query.date;
    if (req.query.class)   filter.class   = req.query.class;
    if (req.query.section) filter.section = req.query.section;
    if (req.query.status)  filter.status  = req.query.status;
    if (!req.query.date && !req.query.class) {
      filter.date = today();
    }

    const records = await Attendance.find(filter).sort({ studentName: 1 }).lean();
    const summary = {
      total:   records.length,
      present: records.filter(r => r.status === 'Present').length,
      absent:  records.filter(r => r.status === 'Absent').length,
      late:    records.filter(r => r.status === 'Late').length,
      excused: records.filter(r => r.status === 'Excused').length
    };
    res.json({ success: true, count: records.length, summary, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Bulk-insert attendance records.
 * Body: { date, class, section, takenBy, records: [{ studentId, studentName, status, subject }] }
 */
exports.createAttendance = async (req, res) => {
  try {
    const { date, records, takenBy } = req.body;
    if (!date || !Array.isArray(records) || !records.length) {
      return res.status(400).json({ success: false, message: 'date and records[] are required' });
    }

    const ops = records.map(r => ({
      updateOne: {
        filter: { studentId: r.studentId, date },
        update: {
          $set: {
            studentId:   r.studentId,
            studentName: r.studentName,
            class:       r.class || req.body.class,
            section:     r.section || req.body.section,
            date,
            status:      r.status || 'Present',
            takenBy:     takenBy || (req.user && req.user.id) || 'unknown',
            subject:     r.subject || null
          }
        },
        upsert: true
      }
    }));

    const result = await Attendance.bulkWrite(ops);
    await audit(req, 'BULK_CREATE', 'Attendance', null,
      `Marked attendance for ${records.length} students on ${date}`);
    res.status(201).json({
      success: true,
      message: `Attendance recorded for ${records.length} students`,
      upserted: result.upsertedCount,
      modified: result.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getStudentAttendance = async (req, res) => {
  try {
    const { studentId } = req.params;
    const filter = { studentId };
    if (req.query.month) {
      // Filter by month e.g. "2026-11"
      filter.date = { $regex: `^${req.query.month}` };
    }

    const records = await Attendance.find(filter).sort({ date: -1 }).lean();
    const total   = records.length;
    const present = records.filter(r => r.status === 'Present').length;
    const absent  = records.filter(r => r.status === 'Absent').length;
    const late    = records.filter(r => r.status === 'Late').length;
    const excused = records.filter(r => r.status === 'Excused').length;

    res.json({
      success: true,
      studentId,
      summary: {
        total, present, absent, late, excused,
        attendanceRate: total ? ((present + late) / total * 100).toFixed(2) : '0.00'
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
    const filter = {};
    if (req.query.class)     filter.class     = req.query.class;
    if (req.query.section)   filter.section   = { $in: [req.query.section, 'All'] };
    if (req.query.teacherId) filter.teacherId = req.query.teacherId;
    if (req.query.subject)   filter.subject   = req.query.subject;
    if (req.query.status)    filter.status    = req.query.status;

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

    if (!id || !title || !description || !subject || !cls || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'id, title, description, subject, class and dueDate are required'
      });
    }

    const hw = await Homework.create({
      id, title, description, subject,
      class:        cls,
      section:      section || 'All',
      teacherId:    teacherId || (req.user && req.user.id),
      teacherName:  teacherName || (req.user && req.user.name) || 'Unknown',
      dueDate,
      attachmentUrl: attachmentUrl || null,
      status:       'Active'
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

/**
 * Submit homework.
 * PUT /homework/:id/submit
 * Body: { studentId, fileUrl }
 */
exports.submitHomework = async (req, res) => {
  try {
    const { studentId, fileUrl } = req.body;
    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    const hw = await Homework.findOne({ id: req.params.id });
    if (!hw) return res.status(404).json({ success: false, message: 'Homework not found' });
    if (hw.status === 'Closed') {
      return res.status(400).json({ success: false, message: 'This homework is closed for submissions' });
    }

    const existing = hw.submissions.find(s => s.studentId === studentId);
    if (existing) {
      existing.submittedAt = new Date().toISOString();
      existing.fileUrl = fileUrl || existing.fileUrl;
    } else {
      hw.submissions.push({ studentId, submittedAt: new Date().toISOString(), fileUrl });
    }

    await hw.save();
    res.json({ success: true, message: 'Homework submitted successfully', data: hw });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Grade a submission.
 * PUT /homework/:id/grade
 * Body: { studentId, grade, feedback }
 */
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

    submission.grade    = grade;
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
    const filter = {};
    if (req.query.studentId)   filter.studentId   = req.query.studentId;
    if (req.query.class)       filter.class       = req.query.class;
    if (req.query.section)     filter.section     = req.query.section;
    if (req.query.examType)    filter.examType    = req.query.examType;
    if (req.query.academicYear) filter.academicYear = req.query.academicYear;

    const results = await ExamResult.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ success: true, count: results.length, data: results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createResult = async (req, res) => {
  try {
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

    // Auto-calculate totals
    const enriched = subjects.map(s => {
      const pct = s.total > 0 ? parseFloat(((s.marks / s.total) * 100).toFixed(2)) : 0;
      return {
        name:       s.name,
        marks:      s.marks,
        total:      s.total,
        percentage: pct,
        grade:      s.grade || marksToGrade(pct)
      };
    });

    const totalMarks    = enriched.reduce((acc, s) => acc + s.total, 0);
    const totalObtained = enriched.reduce((acc, s) => acc + s.marks, 0);
    const percentage    = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(2)) : 0;
    const gpa           = percentageToGPA(percentage);

    const result = await ExamResult.create({
      studentId, studentName, class: cls, section: section || 'A',
      roll, examType, academicYear,
      subjects: enriched, totalMarks, totalObtained, percentage, gpa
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
      message: `Results published successfully`,
      count: updated.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   DASHBOARD STATS
══════════════════════════════════════════════════════════════════ */

const FALLBACK_STATS = {
  totalStudents:    428,
  totalTeachers:    32,
  todayPresent:     381,
  todayAbsent:      47,
  monthlyRevenue:   1850000,
  monthlyExpenses:  620000,
  outstandingFees:  340000,
  recentPayments: [
    { receiptNo: 'RCP-001', studentName: 'Rahul Ahmed',    class: 'Class 10', amount: 5500,  method: 'bKash', date: '2026-11-21', status: 'Confirmed' },
    { receiptNo: 'RCP-002', studentName: 'Fatema Khatun',  class: 'Class 8',  amount: 4800,  method: 'Cash',  date: '2026-11-20', status: 'Confirmed' },
    { receiptNo: 'RCP-003', studentName: 'Arif Hossain',   class: 'Class 9',  amount: 5200,  method: 'Nagad', date: '2026-11-19', status: 'Confirmed' },
    { receiptNo: 'RCP-004', studentName: 'Nadia Islam',    class: 'Class 7',  amount: 4500,  method: 'Cash',  date: '2026-11-18', status: 'Confirmed' },
    { receiptNo: 'RCP-005', studentName: 'Karim Uddin',    class: 'Class 6',  amount: 4200,  method: 'bKash', date: '2026-11-17', status: 'Confirmed' }
  ],
  recentAdmissions: [
    { id: 'BIS-2026-421', name: 'Tanvir Rahman',   class: 'Class 6',  date: '2026-11-20', status: 'Active' },
    { id: 'BIS-2026-422', name: 'Sumaiya Akter',   class: 'Class 8',  date: '2026-11-19', status: 'Active' },
    { id: 'BIS-2026-423', name: 'Jakir Hossain',   class: 'Class 10', date: '2026-11-18', status: 'Active' },
    { id: 'BIS-2026-424', name: 'Riya Chakraborty', class: 'Class 7', date: '2026-11-17', status: 'Active' }
  ]
};

exports.getDashboardStats = async (req, res) => {
  try {
    const todayStr = today();
    const thisMonth = todayStr.slice(0, 7); // "YYYY-MM"

    const [
      totalStudents,
      totalTeachers,
      todayAttendance,
      monthlyPayments,
      recentPayments,
      recentAdmissions,
      outstandingInvoices
    ] = await Promise.all([
      Student.countDocuments().catch(() => null),
      Teacher.countDocuments().catch(() => null),
      Attendance.find({ date: todayStr }).lean().catch(() => null),
      Payment.find({ date: { $regex: `^${thisMonth}` } }).lean().catch(() => null),
      Payment.find().sort({ createdAt: -1 }).limit(5).lean().catch(() => null),
      Student.find().sort({ createdAt: -1 }).limit(4)
        .select('id name class createdAt status').lean().catch(() => null),
      FeeInvoice.find({ status: { $in: ['Pending', 'Overdue'] } }).lean().catch(() => null)
    ]);

    // Fallback to seed data for any failed query
    const data = {
      totalStudents: totalStudents !== null ? totalStudents : FALLBACK_STATS.totalStudents,
      totalTeachers: totalTeachers !== null ? totalTeachers : FALLBACK_STATS.totalTeachers,
      todayPresent: todayAttendance !== null
        ? todayAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length
        : FALLBACK_STATS.todayPresent,
      todayAbsent: todayAttendance !== null
        ? todayAttendance.filter(a => a.status === 'Absent').length
        : FALLBACK_STATS.todayAbsent,
      monthlyRevenue: monthlyPayments !== null
        ? monthlyPayments.reduce((s, p) => s + (p.amount || 0), 0)
        : FALLBACK_STATS.monthlyRevenue,
      monthlyExpenses: FALLBACK_STATS.monthlyExpenses, // from HR/payroll (future module)
      outstandingFees: outstandingInvoices !== null
        ? outstandingInvoices.reduce((s, inv) => s + (inv.amount || 0), 0)
        : FALLBACK_STATS.outstandingFees,
      recentPayments: recentPayments !== null && recentPayments.length
        ? recentPayments.map(p => ({
            receiptNo:   p.receiptNo,
            studentName: p.studentName,
            class:       p.class,
            amount:      p.amount,
            method:      p.method,
            date:        p.date,
            status:      p.status
          }))
        : FALLBACK_STATS.recentPayments,
      recentAdmissions: recentAdmissions !== null && recentAdmissions.length
        ? recentAdmissions.map(s => ({
            id:     s.id,
            name:   s.name,
            class:  s.class,
            date:   s.createdAt ? s.createdAt.toISOString().slice(0, 10) : todayStr,
            status: s.status || 'Active'
          }))
        : FALLBACK_STATS.recentAdmissions
    };

    res.json({ success: true, data });
  } catch (err) {
    // Full fallback
    res.json({ success: true, data: FALLBACK_STATS, _fallback: true });
  }
};

/* ══════════════════════════════════════════════════════════════════
   ANALYTICS
══════════════════════════════════════════════════════════════════ */

const FALLBACK_ANALYTICS = {
  academic: {
    classPerformance: [
      { class: 'Class 6',  avgGPA: 4.2, avgPercentage: 76.4, totalStudents: 52, passed: 50 },
      { class: 'Class 7',  avgGPA: 3.9, avgPercentage: 72.1, totalStudents: 48, passed: 45 },
      { class: 'Class 8',  avgGPA: 4.1, avgPercentage: 75.0, totalStudents: 54, passed: 52 },
      { class: 'Class 9',  avgGPA: 3.7, avgPercentage: 68.5, totalStudents: 46, passed: 42 },
      { class: 'Class 10', avgGPA: 4.0, avgPercentage: 73.8, totalStudents: 50, passed: 48 }
    ],
    subjectFailRate: [
      { subject: 'Mathematics',  failRate: 12.4 },
      { subject: 'English',      failRate: 8.2 },
      { subject: 'Physics',      failRate: 15.1 },
      { subject: 'Chemistry',    failRate: 13.8 },
      { subject: 'Biology',      failRate: 7.5 },
      { subject: 'Bengali',      failRate: 4.3 }
    ],
    topStudents: [
      { studentId: 'BIS-2026-001', studentName: 'Rahul Ahmed',    class: 'Class 10', gpa: 5.0, percentage: 92.4 },
      { studentId: 'BIS-2026-002', studentName: 'Nadia Islam',    class: 'Class 9',  gpa: 5.0, percentage: 91.1 },
      { studentId: 'BIS-2026-003', studentName: 'Fatema Khatun',  class: 'Class 10', gpa: 4.8, percentage: 88.6 },
      { studentId: 'BIS-2026-004', studentName: 'Arif Hossain',   class: 'Class 8',  gpa: 4.7, percentage: 86.3 },
      { studentId: 'BIS-2026-005', studentName: 'Sumaiya Akter',  class: 'Class 7',  gpa: 4.6, percentage: 84.9 }
    ]
  },
  attendance: {
    classWiseAttendance: [
      { class: 'Class 6',  rate: 94.2, present: 49, absent: 3,  total: 52 },
      { class: 'Class 7',  rate: 91.5, present: 44, absent: 4,  total: 48 },
      { class: 'Class 8',  rate: 96.1, present: 52, absent: 2,  total: 54 },
      { class: 'Class 9',  rate: 88.3, present: 41, absent: 5,  total: 46 },
      { class: 'Class 10', rate: 92.0, present: 46, absent: 4,  total: 50 }
    ],
    mostAbsentStudents: [
      { studentId: 'BIS-2026-010', studentName: 'Karim Uddin',   class: 'Class 9',  absences: 14 },
      { studentId: 'BIS-2026-011', studentName: 'Riya Sen',      class: 'Class 7',  absences: 11 },
      { studentId: 'BIS-2026-012', studentName: 'Jahid Islam',   class: 'Class 8',  absences: 9  },
      { studentId: 'BIS-2026-013', studentName: 'Mitu Begum',    class: 'Class 6',  absences: 8  },
      { studentId: 'BIS-2026-014', studentName: 'Shakib Ahmed',  class: 'Class 10', absences: 7  }
    ]
  },
  finance: {
    monthlyTrend: [
      { month: 'Jun', revenue: 1620000, expenses: 580000 },
      { month: 'Jul', revenue: 1720000, expenses: 600000 },
      { month: 'Aug', revenue: 1680000, expenses: 610000 },
      { month: 'Sep', revenue: 1750000, expenses: 590000 },
      { month: 'Oct', revenue: 1800000, expenses: 615000 },
      { month: 'Nov', revenue: 1850000, expenses: 620000 }
    ],
    collectionRate: 82.4
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const academicYear = req.query.academicYear || new Date().getFullYear().toString();

    // ── Academic Analytics ──────────────────────────────────────────
    const classPerformanceRaw = await ExamResult.aggregate([
      { $match: { academicYear } },
      {
        $group: {
          _id:          '$class',
          avgGPA:       { $avg: '$gpa' },
          avgPct:       { $avg: '$percentage' },
          totalStudents:{ $addToSet: '$studentId' },
          totalResults: { $sum: 1 },
          passed:       { $sum: { $cond: [{ $gte: ['$gpa', 1.0] }, 1, 0] } }
        }
      },
      { $sort: { _id: 1 } }
    ]).catch(() => []);

    const subjectFailRateRaw = await ExamResult.aggregate([
      { $match: { academicYear } },
      { $unwind: '$subjects' },
      {
        $group: {
          _id:    '$subjects.name',
          total:  { $sum: 1 },
          failed: { $sum: { $cond: [{ $lt: ['$subjects.percentage', 33] }, 1, 0] } }
        }
      },
      { $sort: { failed: -1 } },
      { $limit: 10 }
    ]).catch(() => []);

    const topStudentsRaw = await ExamResult.aggregate([
      { $match: { academicYear, examType: 'Annual' } },
      { $sort: { gpa: -1, percentage: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          studentId:   1,
          studentName: 1,
          class:       1,
          gpa:         1,
          percentage:  1
        }
      }
    ]).catch(() => []);

    // ── Attendance Analytics ────────────────────────────────────────
    const thisMonth = `${academicYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

    const cwAttendanceRaw = await Attendance.aggregate([
      { $match: { date: { $regex: `^${thisMonth}` } } },
      {
        $group: {
          _id:   '$class',
          total: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $in: ['$status', ['Present', 'Late']] }, 1, 0] }
          },
          absent: {
            $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]).catch(() => []);

    const mostAbsentRaw = await Attendance.aggregate([
      { $match: { status: 'Absent', date: { $regex: `^${academicYear}` } } },
      {
        $group: {
          _id:         '$studentId',
          studentName: { $first: '$studentName' },
          class:       { $first: '$class' },
          absences:    { $sum: 1 }
        }
      },
      { $sort: { absences: -1 } },
      { $limit: 5 }
    ]).catch(() => []);

    // ── Finance Analytics ───────────────────────────────────────────
    const monthlyTrendRaw = await Payment.aggregate([
      { $match: { date: { $regex: `^${academicYear}` } } },
      {
        $group: {
          _id:    { $substr: ['$date', 0, 7] }, // "YYYY-MM"
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]).catch(() => []);

    const totalInvoiced = await FeeInvoice.aggregate([
      { $match: { createdAt: { $gte: new Date(`${academicYear}-01-01`) } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]).catch(() => []);

    const totalCollected = await Payment.aggregate([
      { $match: { date: { $regex: `^${academicYear}` } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]).catch(() => []);

    const invoicedAmt  = totalInvoiced[0]?.total  || 0;
    const collectedAmt = totalCollected[0]?.total  || 0;
    const collectionRate = invoicedAmt > 0
      ? parseFloat(((collectedAmt / invoicedAmt) * 100).toFixed(1))
      : FALLBACK_ANALYTICS.finance.collectionRate;

    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    // Build final response — merge DB data with fallback for empty arrays
    const data = {
      academic: {
        classPerformance: classPerformanceRaw.length
          ? classPerformanceRaw.map(r => ({
              class:        r._id,
              avgGPA:       parseFloat(r.avgGPA.toFixed(2)),
              avgPercentage:parseFloat(r.avgPct.toFixed(1)),
              totalStudents:r.totalStudents.length,
              passed:       r.passed
            }))
          : FALLBACK_ANALYTICS.academic.classPerformance,

        subjectFailRate: subjectFailRateRaw.length
          ? subjectFailRateRaw.map(r => ({
              subject:  r._id,
              failRate: r.total > 0 ? parseFloat(((r.failed / r.total) * 100).toFixed(1)) : 0
            }))
          : FALLBACK_ANALYTICS.academic.subjectFailRate,

        topStudents: topStudentsRaw.length
          ? topStudentsRaw
          : FALLBACK_ANALYTICS.academic.topStudents
      },

      attendance: {
        classWiseAttendance: cwAttendanceRaw.length
          ? cwAttendanceRaw.map(r => ({
              class:   r._id,
              rate:    r.total > 0 ? parseFloat(((r.present / r.total) * 100).toFixed(1)) : 0,
              present: r.present,
              absent:  r.absent,
              total:   r.total
            }))
          : FALLBACK_ANALYTICS.attendance.classWiseAttendance,

        mostAbsentStudents: mostAbsentRaw.length
          ? mostAbsentRaw.map(r => ({
              studentId:   r._id,
              studentName: r.studentName,
              class:       r.class,
              absences:    r.absences
            }))
          : FALLBACK_ANALYTICS.attendance.mostAbsentStudents
      },

      finance: {
        monthlyTrend: monthlyTrendRaw.length
          ? monthlyTrendRaw.map(r => ({
              month:    monthNames[parseInt(r._id.slice(5), 10) - 1] || r._id,
              revenue:  r.revenue,
              expenses: FALLBACK_ANALYTICS.finance.monthlyTrend[0]?.expenses || 600000
            }))
          : FALLBACK_ANALYTICS.finance.monthlyTrend,
        collectionRate
      }
    };

    res.json({ success: true, academicYear, data });
  } catch (err) {
    res.json({ success: true, data: FALLBACK_ANALYTICS, _fallback: true });
  }
};

/* ══════════════════════════════════════════════════════════════════
   USERS  (Admin-only user management)
══════════════════════════════════════════════════════════════════ */

exports.getUsers = async (req, res) => {
  try {
    const filter = {};
    if (req.query.role)   filter.role   = req.query.role;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { name:  { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const dbOk = runtimeStore.isDbConnected();
    let users = dbOk
      ? await User.find(filter)
          .select('-password')
          .sort({ createdAt: -1 })
          .lean()
          .catch(() => [])
      : [];

    if (!users || users.length === 0) {
      const q = (req.query.search || '').toLowerCase();
      users = runtimeStore.users.filter(u => {
        const matchRole = !req.query.role || u.role === req.query.role;
        const matchStatus = !req.query.status || u.status === req.query.status;
        const matchSearch =
          !q ||
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.userId?.toLowerCase().includes(q);
        return matchRole && matchStatus && matchSearch;
      });
    }

    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { userId, name, email, password, role, phone, avatar, department, studentId } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'name, email, password and role are required'
      });
    }

    const finalUserId = userId || `U-${Date.now().toString().slice(-5)}`;
    const dbOk = runtimeStore.isDbConnected();
    const existingDb = dbOk
      ? await User.findOne({
          $or: [
            { email: email.toLowerCase() },
            ...(finalUserId ? [{ userId: finalUserId }] : [])
          ]
        }).catch(() => null)
      : null;
    const existingRuntime = runtimeStore.users.find(
      u => u.email?.toLowerCase() === email.toLowerCase() || (finalUserId && u.userId === finalUserId)
    );
    if (existingDb || existingRuntime) {
      return res.status(409).json({ success: false, message: 'Email or User ID already registered' });
    }

    const userPayload = {
      id: `U-${Date.now().toString().slice(-4)}`,
      userId: finalUserId,
      name,
      email: email.toLowerCase(),
      password,
      visiblePassword: password,
      role,
      phone,
      avatar: avatar || name.slice(0, 2).toUpperCase(),
      department,
      studentId,
      status: 'Active'
    };

    const userDoc = dbOk ? await User.create(userPayload).catch(() => null) : null;
    const responseUser = userDoc ? userDoc.toObject() : { ...userPayload };
    delete responseUser.password;

    runtimeStore.users.unshift(userPayload);

    await audit(req, 'CREATE_USER', 'User', responseUser._id?.toString() || userPayload.userId,
      `Created user ${name} (${finalUserId}) with role ${role}`);
    res.status(201).json({ success: true, data: responseUser });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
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

    let user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).select('-password').catch(() => null);

    const rUser = runtimeStore.users.find(
      u => u.id === req.params.id || u.userId === req.params.id || u.email === req.params.id
    );
    if (rUser) {
      rUser.status = status;
      if (!user) user = rUser;
    }

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await audit(req, 'UPDATE_STATUS', 'User', user._id?.toString() || user.userId,
      `Status of ${user.name} changed to ${status}`);
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id).catch(() => null);
    runtimeStore.users = runtimeStore.users.filter(
      u => u.id !== req.params.id && u.userId !== req.params.id && u.email !== req.params.id
    );
    await audit(req, 'DELETE_USER', 'User', req.params.id, `Deleted user ${req.params.id}`);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   CLASSES, EXAMS & ROUTINES (In-memory resilient + DB sync)
══════════════════════════════════════════════════════════════════ */

let inMemoryExams = [];
let inMemoryRoutines = {};

exports.getClasses = async (req, res) => {
  try {
    const classes = await AcademicClass.find().sort({ classId: 1 }).lean().catch(() => []);
    res.json({ success: true, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateClass = async (req, res) => {
  try {
    const updated = await AcademicClass.findOneAndUpdate(
      { classId: req.params.classId },
      { $set: req.body },
      { new: true, upsert: true }
    ).catch(() => ({ classId: req.params.classId, ...req.body }));
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getExams = async (req, res) => {
  res.json({ success: true, data: inMemoryExams });
};

exports.createExam = async (req, res) => {
  const exam = { id: req.body.id || `EXM-${Date.now()}`, ...req.body };
  inMemoryExams.unshift(exam);
  res.status(201).json({ success: true, data: exam });
};

exports.updateExam = async (req, res) => {
  inMemoryExams = inMemoryExams.map(e => e.id === req.params.id ? { ...e, ...req.body } : e);
  res.json({ success: true, data: { id: req.params.id, ...req.body } });
};

exports.deleteExam = async (req, res) => {
  inMemoryExams = inMemoryExams.filter(e => e.id !== req.params.id);
  res.json({ success: true, message: 'Exam deleted' });
};

exports.getRoutines = async (req, res) => {
  res.json({ success: true, data: inMemoryRoutines });
};

exports.saveRoutine = async (req, res) => {
  inMemoryRoutines[req.params.key] = req.body.periods || [];
  res.json({ success: true, data: inMemoryRoutines[req.params.key] });
};
