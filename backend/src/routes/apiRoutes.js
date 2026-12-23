const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const authController = require('../controllers/authController');
const studentController = require('../controllers/studentController');
const teacherController = require('../controllers/teacherController');
const financeController = require('../controllers/financeController');
const noticeController = require('../controllers/noticeController');
const academicController = require('../controllers/academicController');
const mediaController = require('../controllers/mediaController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/securityMiddleware');

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many login attempts. Please wait a few minutes and try again.'
});

// ─── Health Check (Public) ──────────────────────────────────────────────────
router.get('/health', (req, res) => {
  res.json({
    status: 'online',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'fallback',
    timestamp: new Date().toISOString(),
    institution: 'Bornomala Ideal School',
    service: 'Enterprise SMS & ERP Backend'
  });
});

// ─── Authentication (Rate Limited) ──────────────────────────────────────────
router.post('/auth/login', loginLimiter, authController.login);
router.get('/auth/me', protect, authController.getMe);

// ─── Students CRUD & Class Promotion (Protected RBAC) ───────────────────────
router.get('/students', protect, authorize('Admin', 'Teacher', 'Accountant'), studentController.getStudents);
router.post('/students/promote', protect, authorize('Admin'), studentController.promoteStudents);
router.get('/students/:id', protect, studentController.getStudentById);
router.post('/students', protect, authorize('Admin'), studentController.createStudent);
router.put('/students/:id', protect, authorize('Admin'), studentController.updateStudent);
router.delete('/students/:id', protect, authorize('Admin'), studentController.deleteStudent);

// ─── Teachers CRUD (Public summary + Protected RBAC) ────────────────────────
router.get('/teachers/public', teacherController.getPublicTeachers);
router.get('/teachers', protect, teacherController.getTeachers);
router.post('/teachers', protect, authorize('Admin'), teacherController.createTeacher);
router.put('/teachers/:id', protect, authorize('Admin'), teacherController.updateTeacher);
router.delete('/teachers/:id', protect, authorize('Admin'), teacherController.deleteTeacher);

// ─── Staff CRUD (Protected RBAC) ────────────────────────────────────────────
router.get('/staff', protect, authorize('Admin', 'Accountant', 'SuperAdmin'), teacherController.getStaff);
router.post('/staff', protect, authorize('Admin'), teacherController.createStaff);
router.put('/staff/:id', protect, authorize('Admin'), teacherController.updateStaff);
router.delete('/staff/:id', protect, authorize('Admin'), teacherController.deleteStaff);

// ─── Finance, Accounts & Expenses (Public Fee Payment + Strict RBAC) ───────
router.get('/finance/public-options', financeController.getPublicFeeOptions);
router.get('/finance/public-status', financeController.getPublicStudentFeeStatus);
router.post('/finance/public-pay', financeController.createPublicPayment);
router.get('/finance/invoices', protect, authorize('Admin', 'Accountant'), financeController.getInvoices);
router.post('/finance/invoices', protect, authorize('Admin', 'Accountant'), financeController.createInvoice);
router.delete('/finance/invoices/:id', protect, authorize('Admin', 'Accountant'), financeController.deleteInvoice);
router.get('/finance/fee-structures', protect, financeController.getFeeStructures);
router.put('/finance/fee-structures', protect, authorize('Admin', 'Accountant'), financeController.updateFeeStructures);
router.get('/finance/exam-fees', protect, financeController.getExamFees);
router.put('/finance/exam-fees', protect, authorize('Admin'), financeController.updateExamFees);
router.post('/finance/payments', protect, authorize('Admin', 'Accountant'), financeController.createPayment);
router.get('/finance/payments', protect, authorize('Admin', 'Accountant'), financeController.getPayments);
router.get('/finance/expenses', protect, authorize('Admin', 'Accountant'), financeController.getExpenses);
router.post('/finance/expenses', protect, authorize('Admin', 'Accountant'), financeController.createExpense);
router.delete('/finance/expenses/:id', protect, authorize('Admin', 'Accountant'), financeController.deleteExpense);
router.get('/finance/stats', protect, authorize('Admin', 'Accountant'), financeController.getFinanceStats);
router.get('/finance/audit-logs', protect, authorize('Admin', 'Accountant'), financeController.getFinanceAuditLogs);

// ─── Notices (Public read & PDF download, Admin write) ──────────────────────
router.get('/notices/drive-status', protect, authorize('Admin'), noticeController.getDriveStatus);
router.get('/notices/urgent', noticeController.getUrgentNotices);
router.post('/notices/urgent', protect, authorize('Admin'), noticeController.createUrgentNotice);
router.delete('/notices/urgent/:id', protect, authorize('Admin'), noticeController.deleteUrgentNotice);
router.get('/notices', noticeController.getNotices);
router.get('/notices/:id/pdf', noticeController.downloadNoticePdf);
router.post('/notices', protect, authorize('Admin'), noticeController.createNotice);
router.delete('/notices/:id', protect, authorize('Admin'), noticeController.deleteNotice);

// ─── Online Admissions (Public apply, Admin manage) ─────────────────────────
router.post('/admissions/apply', noticeController.createAdmission);
router.get('/admissions', protect, authorize('Admin'), noticeController.getAdmissions);
router.put('/admissions/:id/status', protect, authorize('Admin'), noticeController.updateAdmissionStatus);
router.delete('/admissions/:id', protect, authorize('Admin'), noticeController.deleteAdmission);

// ─── Online Messages / Contact Inquiries (Public submit, Admin manage) ────
router.post('/messages', noticeController.createMessage);
router.get('/messages', protect, authorize('Admin'), noticeController.getMessages);
router.delete('/messages/:id', protect, authorize('Admin'), noticeController.deleteMessage);

// ════════════════════════════════════════════════════════════════════════════
// ACADEMIC MODULE
// ════════════════════════════════════════════════════════════════════════════

router.get('/subjects', academicController.getSubjects);
router.post('/subjects', protect, authorize('Admin'), academicController.createSubject);
router.put('/subjects/:id', protect, authorize('Admin'), academicController.updateSubject);
router.delete('/subjects/:id', protect, authorize('Admin'), academicController.deleteSubject);

router.get('/attendance', protect, academicController.getAttendance);
router.post('/attendance', protect, authorize('Teacher'), academicController.createAttendance);
router.get('/attendance/student/:studentId', protect, academicController.getStudentAttendance);

router.get('/homework', protect, academicController.getHomework);
router.post('/homework', protect, authorize('Teacher', 'Admin'), academicController.createHomework);
router.put('/homework/:id/submit', protect, academicController.submitHomework);
router.put('/homework/:id/grade', protect, authorize('Teacher', 'Admin'), academicController.gradeSubmission);

router.get('/results/lookup', academicController.lookupPublicResult);
router.get('/results', protect, academicController.getResults);
router.post('/results', protect, authorize('Teacher', 'Admin'), academicController.createResult);
router.put('/results/merit-rolls', protect, authorize('Teacher', 'Admin'), academicController.saveMeritRolls);
router.put('/results/publish', protect, authorize('Admin'), academicController.publishResults);

router.get('/dashboard/stats', protect, academicController.getDashboardStats);
router.get('/dashboard/analytics', protect, authorize('Admin'), academicController.getAnalytics);

// ─── User Management (SuperAdmin ONLY) ────────────────────────────────────────
router.get('/users/audit-logs', protect, authorize('SuperAdmin'), academicController.getUserAuditLogs);
router.get('/users', protect, authorize('SuperAdmin'), academicController.getUsers);
router.post('/users', protect, authorize('SuperAdmin'), academicController.createUser);
router.put('/users/:id/credentials', protect, authorize('SuperAdmin'), academicController.updateUserCredentials);
router.put('/users/:id/status', protect, authorize('SuperAdmin'), academicController.updateUserStatus);
router.delete('/users/:id', protect, authorize('SuperAdmin'), academicController.deleteUser);

// ─── Classes, Exams, Routines & Settings ─────────────────────────────────────
router.get('/classes', academicController.getClasses);
router.post('/classes', protect, authorize('Admin'), academicController.createClass);
router.put('/classes/:classId', protect, authorize('Admin'), academicController.updateClass);
router.delete('/classes/:classId', protect, authorize('Admin'), academicController.deleteClass);
router.get('/exams', academicController.getExams);
router.post('/exams', protect, authorize('Admin'), academicController.createExam);
router.put('/exams/:id', protect, authorize('Admin'), academicController.updateExam);
router.delete('/exams/:id', protect, authorize('Admin'), academicController.deleteExam);
router.get('/routines', academicController.getRoutines);
router.put('/routines/:key', protect, authorize('Admin'), academicController.saveRoutine);
router.get('/settings', academicController.getSettings);
router.put('/settings', protect, authorize('Admin'), academicController.updateSettings);
router.post('/settings/bkash-request', protect, authorize('Admin'), academicController.requestBkashChange);
router.post('/settings/bkash-approve', protect, authorize('SuperAdmin'), academicController.approveBkashChange);
router.post('/settings/bkash-reject', protect, authorize('SuperAdmin'), academicController.rejectBkashChange);

// ─── Cloudinary Media Management (Public read, Admin write) ─────────────────
router.get('/media/status', protect, authorize('Admin'), mediaController.getStatus);
router.post('/media/signature', protect, authorize('Admin'), mediaController.getSignature);
router.get('/media', mediaController.getMedia);
router.put('/media/reorder', protect, authorize('Admin'), mediaController.reorderMedia);
router.post('/media', protect, authorize('Admin'), mediaController.createMedia);
router.put('/media/:id', protect, authorize('Admin'), mediaController.updateMedia);
router.delete('/media/:id', protect, authorize('Admin'), mediaController.deleteMedia);

module.exports = router;
