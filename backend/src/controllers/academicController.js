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

function normalizeAttendanceStatus(status) {
  const map = { P: 'Present', A: 'Absent', L: 'Late', E: 'Excused' };
  if (map[status]) return map[status];
  if (['Present', 'Absent', 'Late', 'Excused'].includes(status)) return status;
  return 'Present';
}

function buildUserLookupFilter(paramId) {
  const raw = String(paramId || '').trim();
  const conds = [{ id: raw }, { userId: raw }, { email: raw.toLowerCase() }];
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
      return res.json({ success: true, count: 0, data: [] });
    }
    const filter = {};
    if (req.query.classId) filter.classIds = req.query.classId;
    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;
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
    if (!runtimeStore.isDbConnected()) {
      return res.json({
        success: true,
        count: 0,
        summary: { total: 0, present: 0, absent: 0, late: 0, excused: 0 },
        data: []
      });
    }
    const filter = {};
    if (req.query.date) filter.date = req.query.date;
    if (req.query.class) filter.class = req.query.class;
    if (req.query.section) filter.section = req.query.section;
    if (req.query.status) filter.status = req.query.status;
    if (!req.query.date && !req.query.class) {
      filter.date = today();
    }

    const records = await Attendance.find(filter).sort({ studentName: 1 }).lean();
    const summary = {
      total: records.length,
      present: records.filter(r => r.status === 'Present').length,
      absent: records.filter(r => r.status === 'Absent').length,
      late: records.filter(r => r.status === 'Late').length,
      excused: records.filter(r => r.status === 'Excused').length
    };
    res.json({ success: true, count: records.length, summary, data: records });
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
    if (!runtimeStore.isDbConnected()) {
      return res.status(201).json({
        success: true,
        message: `Attendance recorded offline for ${records.length} students`,
        upserted: records.length,
        modified: 0
      });
    }

    // Look up student names in MongoDB when not provided by client
    const studentIds = records.map(r => r.studentId).filter(Boolean);
    const dbStudents = await Student.find({ id: { $in: studentIds } }).select('id name class section').lean();
    const stuMap = new Map(dbStudents.map(s => [s.id, s]));

    const ops = records.map(r => {
      const stu = stuMap.get(r.studentId);
      const recordDate = r.date || resolvedDate;
      return {
        updateOne: {
          filter: { studentId: r.studentId, date: recordDate },
          update: {
            $set: {
              studentId: r.studentId,
              studentName: r.studentName || stu?.name || r.studentId,
              class: String(r.class || req.body.class || stu?.class || '10'),
              section: r.section || req.body.section || stu?.section || 'A',
              date: recordDate,
              status: normalizeAttendanceStatus(r.status),
              takenBy: takenBy || req.user?.userId || req.user?.id || 'admin',
              subject: r.subject || null
            }
          },
          upsert: true
        }
      };
    });

    const result = await Attendance.bulkWrite(ops);
    await audit(req, 'BULK_CREATE', 'Attendance', null,
      `Marked attendance for ${records.length} students on ${resolvedDate}`);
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
    if (!runtimeStore.isDbConnected()) {
      return res.json({
        success: true,
        studentId: req.params.studentId,
        summary: { total: 0, present: 0, absent: 0, late: 0, excused: 0, attendanceRate: '0.00' },
        data: []
      });
    }
    const { studentId } = req.params;
    const filter = { studentId };
    if (req.query.month) {
      filter.date = { $regex: `^${req.query.month}` };
    }

    const records = await Attendance.find(filter).sort({ date: -1 }).lean();
    const total = records.length;
    const present = records.filter(r => r.status === 'Present').length;
    const absent = records.filter(r => r.status === 'Absent').length;
    const late = records.filter(r => r.status === 'Late').length;
    const excused = records.filter(r => r.status === 'Excused').length;

    res.json({
      success: true,
      studentId,
      summary: {
        total,
        present,
        absent,
        late,
        excused,
        attendanceRate: total ? (((present + late) / total) * 100).toFixed(2) : '0.00'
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
      return res.json({ success: true, data: null });
    }

    const stu = await Student.findOne({
      class: String(cls),
      ...(section ? { section: String(section) } : {}),
      roll: { $in: [normRoll, paddedRoll] }
    }).lean();

    const resultDoc = await ExamResult.findOne({
      class: String(cls),
      ...(section ? { section: String(section) } : {}),
      roll: { $in: [normRoll, paddedRoll] },
      ...(examNorm ? { examType: { $regex: examNorm, $options: 'i' } } : {})
    }).lean();

    if (!stu && !resultDoc) {
      return res.json({ success: true, data: null });
    }

    const subjects = resultDoc?.subjects?.length
      ? resultDoc.subjects
      : (stu?.marks || []).filter(m => !examNorm || String(m.examType || '').toLowerCase().includes(examNorm.toLowerCase()));

    res.json({
      success: true,
      data: {
        student: stu ? { id: stu.id, name: stu.name, class: stu.class, section: stu.section, roll: stu.roll } : null,
        subjects
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createResult = async (req, res) => {
  try {
    // Format A: Bulk subject scores from Teacher Portal: { class, section, subject, examType, maxMarks, scores }
    if (req.body.scores && typeof req.body.scores === 'object' && req.body.subject) {
      const { class: cls, section = 'A', subject, examType, maxMarks = 100, scores, academicYear } = req.body;
      const year = String(academicYear || new Date().getFullYear());
      const studentIds = Object.keys(scores);
      const dbStudents = await Student.find({ id: { $in: studentIds } }).lean();
      const stuMap = new Map(dbStudents.map(s => [s.id, s]));

      const savedDocs = [];
      for (const sid of studentIds) {
        const obtained = Number(scores[sid]) || 0;
        const total = Number(maxMarks) || 100;
        const pct = total > 0 ? parseFloat(((obtained / total) * 100).toFixed(2)) : 0;
        const grade = marksToGrade(pct);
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
            subjects: [{ name: subject, marks: obtained, total, percentage: pct, grade }],
            totalMarks: total,
            totalObtained: obtained,
            percentage: pct,
            gpa: percentageToGPA(pct)
          });
        } else {
          const existingSub = doc.subjects.find(s => s.name === subject);
          if (existingSub) {
            existingSub.marks = obtained;
            existingSub.total = total;
            existingSub.percentage = pct;
            existingSub.grade = grade;
          } else {
            doc.subjects.push({ name: subject, marks: obtained, total, percentage: pct, grade });
          }
          doc.totalMarks = doc.subjects.reduce((acc, s) => acc + s.total, 0);
          doc.totalObtained = doc.subjects.reduce((acc, s) => acc + s.marks, 0);
          doc.percentage = doc.totalMarks > 0 ? parseFloat(((doc.totalObtained / doc.totalMarks) * 100).toFixed(2)) : 0;
          doc.gpa = percentageToGPA(doc.percentage);
        }
        await doc.save();
        savedDocs.push(doc);

        // Sync marks array on Student document too so Student Portal & Admin Drawer reflect updates
        if (stu) {
          const updatedMarks = [...(stu.marks || []).filter(m => !(m.subject === subject && m.examType === examType))];
          updatedMarks.push({ subject, examType, marks: obtained, total, percentage: pct, grade });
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
      const pct = s.total > 0 ? parseFloat(((s.marks / s.total) * 100).toFixed(2)) : 0;
      return {
        name: s.name,
        marks: s.marks,
        total: s.total,
        percentage: pct,
        grade: s.grade || marksToGrade(pct)
      };
    });

    const totalMarks = enriched.reduce((acc, s) => acc + s.total, 0);
    const totalObtained = enriched.reduce((acc, s) => acc + s.marks, 0);
    const percentage = totalMarks > 0 ? parseFloat(((totalObtained / totalMarks) * 100).toFixed(2)) : 0;
    const gpa = percentageToGPA(percentage);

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
      message: 'Results published successfully',
      count: updated.modifiedCount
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
      return res.json({
        success: true,
        data: {
          totalStudents: runtimeStore.students.length,
          totalTeachers: runtimeStore.teachers.length,
          totalStaff: runtimeStore.staff.length,
          todayPresent: 0,
          todayAbsent: 0,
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
   USERS  (Admin-only user management)
══════════════════════════════════════════════════════════════════ */

exports.getUsers = async (req, res) => {
  try {
    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    } else {
      filter.role = { $nin: ['Student', 'Parent'] };
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { userId: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    if (runtimeStore.isDbConnected()) {
      const users = await User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .lean();
      return res.json({ success: true, count: users.length, data: users });
    }

    const q = (req.query.search || '').toLowerCase();
    const users = runtimeStore.users.filter(u => {
      const matchRole = req.query.role ? u.role === req.query.role : (u.role !== 'Student' && u.role !== 'Parent');
      const matchStatus = !req.query.status || u.status === req.query.status;
      const matchSearch =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.userId?.toLowerCase().includes(q);
      return matchRole && matchStatus && matchSearch;
    });

    res.json({ success: true, count: users.length, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { id, userId, name, email, password, role, phone, avatar, department, studentId, status } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'name, email, password and role are required'
      });
    }
    if (role === 'Student' || role === 'Parent') {
      return res.status(400).json({
        success: false,
        message: 'Student portal user accounts are disabled'
      });
    }

    const finalUserId = userId || `U-${Date.now().toString().slice(-5)}`;
    const finalId = id || `U-${Date.now().toString().slice(-5)}`;
    const dbOk = runtimeStore.isDbConnected();

    if (dbOk) {
      const existingDb = await User.findOne({
        $or: [
          { email: email.toLowerCase() },
          ...(finalUserId ? [{ userId: finalUserId }] : [])
        ]
      });
      if (existingDb) {
        return res.status(409).json({ success: false, message: 'Email or User ID already registered' });
      }

      const userDoc = await User.create({
        id: finalId,
        userId: finalUserId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password,
        visiblePassword: password,
        role,
        phone,
        avatar: avatar || name.slice(0, 2).toUpperCase(),
        department,
        studentId,
        status: status || 'Active'
      });

      const responseUser = userDoc.toObject();
      delete responseUser.password;
      runtimeStore.users.unshift({ ...responseUser, password });

      await audit(req, 'CREATE_USER', 'User', responseUser._id?.toString() || finalUserId,
        `Created user ${name} (${finalUserId}) with role ${role}`);
      return res.status(201).json({ success: true, data: responseUser });
    }

    const existingRuntime = runtimeStore.users.find(
      u => u.email?.toLowerCase() === email.toLowerCase() || (finalUserId && u.userId === finalUserId)
    );
    if (existingRuntime) {
      return res.status(409).json({ success: false, message: 'Email or User ID already registered' });
    }

    const userPayload = {
      id: finalId,
      userId: finalUserId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      visiblePassword: password,
      role,
      phone,
      avatar: avatar || name.slice(0, 2).toUpperCase(),
      department,
      studentId,
      status: status || 'Active'
    };
    runtimeStore.users.unshift(userPayload);
    const responseUser = { ...userPayload };
    delete responseUser.password;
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

    if (runtimeStore.isDbConnected()) {
      const user = await User.findOneAndUpdate(
        buildUserLookupFilter(req.params.id),
        { $set: { status } },
        { new: true }
      ).select('-password');

      if (!user) return res.status(404).json({ success: false, message: 'User not found in database' });

      const rUser = runtimeStore.users.find(
        u => u.id === req.params.id || u.userId === req.params.id || u.email === user.email
      );
      if (rUser) rUser.status = status;

      await audit(req, 'UPDATE_STATUS', 'User', user._id?.toString() || user.userId,
        `Status of ${user.name} changed to ${status}`);
      return res.json({ success: true, data: user });
    }

    const rUser = runtimeStore.users.find(
      u => u.id === req.params.id || u.userId === req.params.id || u.email === req.params.id
    );
    if (!rUser) return res.status(404).json({ success: false, message: 'User not found' });
    rUser.status = status;
    res.json({ success: true, data: rUser });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const deleted = await User.findOneAndDelete(buildUserLookupFilter(req.params.id));
      runtimeStore.users = runtimeStore.users.filter(
        u =>
          String(u._id || '') !== req.params.id &&
          u.id !== req.params.id &&
          u.userId !== req.params.id &&
          u.email !== req.params.id.toLowerCase()
      );
      if (!deleted) return res.status(404).json({ success: false, message: 'User not found in database' });
      await audit(req, 'DELETE_USER', 'User', req.params.id, `Deleted user ${deleted.email}`);
      return res.json({ success: true, message: 'User deleted from MongoDB successfully' });
    }

    const prev = runtimeStore.users.length;
    runtimeStore.users = runtimeStore.users.filter(
      u => u.id !== req.params.id && u.userId !== req.params.id && u.email !== req.params.id
    );
    if (runtimeStore.users.length === prev) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ══════════════════════════════════════════════════════════════════
   CLASSES, EXAMS, ROUTINES & SETTINGS (MongoDB Backed)
══════════════════════════════════════════════════════════════════ */

exports.getClasses = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const classes = await AcademicClass.find().lean();
      classes.sort((a, b) => Number(a.classId) - Number(b.classId));
      return res.json({ success: true, data: classes });
    }
    res.json({ success: true, data: runtimeStore.classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateClass = async (req, res) => {
  try {
    if (runtimeStore.isDbConnected()) {
      const payload = { ...req.body, classId: req.params.classId };
      delete payload._id;
      const updated = await AcademicClass.findOneAndUpdate(
        { classId: req.params.classId },
        { $set: payload },
        { new: true, upsert: true }
      );
      await audit(req, 'UPDATE_CLASS', 'AcademicClass', req.params.classId, `Updated Class ${updated.name}`);
      return res.json({ success: true, data: updated });
    }
    res.json({ success: true, data: { classId: req.params.classId, ...req.body } });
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
    const payload = { ...req.body, id };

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
