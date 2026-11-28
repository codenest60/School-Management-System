const express = require('express');
const router = express.Router();

const authController      = require('../controllers/authController');
const studentController   = require('../controllers/studentController');
const teacherController   = require('../controllers/teacherController');
const financeController   = require('../controllers/financeController');
const noticeController    = require('../controllers/noticeController');
const academicController  = require('../controllers/academicController');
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
    timestamp: new Date().toISOString(),
    institution: 'Bornomala Ideal School',
    service: 'Enterprise SMS & ERP Backend'
  });
});

// ─── Authentication (Rate Limited) ──────────────────────────────────────────
router.post('/auth/login', loginLimiter, authController.login);
router.get('/auth/me', protect, authController.getMe);

// ─── Students CRUD & Class Promotion (Protected RBAC) ───────────────────────
router.get('/students',        protect, authorize('Admin', 'Teacher', 'Accountant', 'Staff'), studentController.getStudents);
router.post('/students/promote', protect, authorize('Admin'), studentController.promoteStudents);
router.get('/students/:id',    protect, studentController.getStudentById);
router.post('/students',       protect, authorize('Admin'), studentController.createStudent);
router.put('/students/:id',    protect, authorize('Admin'), studentController.updateStudent);
router.delete('/students/:id', protect, authorize('Admin'), studentController.deleteStudent);

// ─── Teachers CRUD (Protected RBAC) ─────────────────────────────────────────
router.get('/teachers',       protect, teacherController.getTeachers);
router.post('/teachers',      protect, authorize('Admin'), teacherController.createTeacher);
router.put('/teachers/:id',   protect, authorize('Admin'), teacherController.updateTeacher);
router.delete('/teachers/:id', protect, authorize('Admin'), teacherController.deleteTeacher);

// ─── Finance, Accounts & Expenses (Strict Admin + Accountant RBAC) ──────────
router.get('/finance/invoices',    protect, authorize('Admin', 'Accountant'), financeController.getInvoices);
router.post('/finance/payments',   protect, authorize('Admin', 'Accountant'), financeController.createPayment);
router.get('/finance/payments',    protect, authorize('Admin', 'Accountant'), financeController.getPayments);
router.get('/finance/expenses',    protect, authorize('Admin', 'Accountant'), financeController.getExpenses);
router.post('/finance/expenses',   protect, authorize('Admin', 'Accountant'), financeController.createExpense);
router.delete('/finance/expenses/:id', protect, authorize('Admin'), financeController.deleteExpense);
router.get('/finance/stats',       protect, authorize('Admin', 'Accountant'), financeController.getFinanceStats);
router.get('/finance/audit-logs',  protect, authorize('Admin', 'Accountant'), financeController.getFinanceAuditLogs);

// ─── Notices (Public read, Admin write) ─────────────────────────────────────
router.get('/notices',          noticeController.getNotices);
router.post('/notices',         protect, authorize('Admin'), noticeController.createNotice);
router.delete('/notices/:id',   protect, authorize('Admin'), noticeController.deleteNotice);

// ─── Online Admissions (Public apply, Admin manage) ─────────────────────────
router.post('/admissions/apply',         noticeController.createAdmission);
router.get('/admissions',                protect, authorize('Admin'), noticeController.getAdmissions);
router.put('/admissions/:id/status',     protect, authorize('Admin'), noticeController.updateAdmissionStatus);

// ════════════════════════════════════════════════════════════════════════════
// ACADEMIC MODULE
// ════════════════════════════════════════════════════════════════════════════

// ─── Subjects ────────────────────────────────────────────────────────────────
router.get('/subjects',      protect, academicController.getSubjects);
router.post('/subjects',     protect, authorize('Admin'), academicController.createSubject);
router.put('/subjects/:id',  protect, authorize('Admin'), academicController.updateSubject);
router.delete('/subjects/:id', protect, authorize('Admin'), academicController.deleteSubject);

// ─── Attendance ──────────────────────────────────────────────────────────────
router.get('/attendance',                      protect, academicController.getAttendance);
router.post('/attendance',                     protect, authorize('Teacher', 'Admin'), academicController.createAttendance);
router.get('/attendance/student/:studentId',   protect, academicController.getStudentAttendance);

// ─── Homework ────────────────────────────────────────────────────────────────
router.get('/homework',           protect, academicController.getHomework);
router.post('/homework',          protect, authorize('Teacher', 'Admin'), academicController.createHomework);
router.put('/homework/:id/submit', protect, academicController.submitHomework);
router.put('/homework/:id/grade',  protect, authorize('Teacher', 'Admin'), academicController.gradeSubmission);

// ─── Exam Results ────────────────────────────────────────────────────────────
router.get('/results',              protect, academicController.getResults);
router.post('/results',             protect, authorize('Teacher', 'Admin'), academicController.createResult);
router.put('/results/publish',      protect, authorize('Admin'), academicController.publishResults);

// ─── Dashboard Stats & Analytics ─────────────────────────────────────────────
router.get('/dashboard/stats',      protect, academicController.getDashboardStats);
router.get('/dashboard/analytics',  protect, authorize('Admin'), academicController.getAnalytics);

// ─── User Management (Admin) ─────────────────────────────────────────────────
router.get('/users',              protect, authorize('Admin'), academicController.getUsers);
router.post('/users',             protect, authorize('Admin'), academicController.createUser);
router.put('/users/:id/status',   protect, authorize('Admin'), academicController.updateUserStatus);
router.delete('/users/:id',       protect, authorize('Admin'), academicController.deleteUser);

// ─── Classes, Exams & Routines (Protected RBAC) ──────────────────────────────
router.get('/classes',            protect, academicController.getClasses);
router.put('/classes/:classId',   protect, authorize('Admin'), academicController.updateClass);
router.get('/exams',              protect, academicController.getExams);
router.post('/exams',             protect, authorize('Admin'), academicController.createExam);
router.put('/exams/:id',          protect, authorize('Admin'), academicController.updateExam);
router.delete('/exams/:id',       protect, authorize('Admin'), academicController.deleteExam);
router.get('/routines',           protect, academicController.getRoutines);
router.put('/routines/:key',      protect, authorize('Admin'), academicController.saveRoutine);

module.exports = router;
