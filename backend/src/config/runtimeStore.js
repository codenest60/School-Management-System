const crypto = require('crypto');
const mongoose = require('mongoose');

mongoose.set('bufferCommands', false);

function isDbConnected() {
  return mongoose.connection && mongoose.connection.readyState === 1;
}

const INTEGRITY_SECRET = process.env.INTEGRITY_SECRET || process.env.JWT_SECRET || 'bornomala_hmac_integrity_2026';

function computeIntegrityHash(payload) {
  return crypto
    .createHmac('sha256', INTEGRITY_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 24)
    .toUpperCase();
}

const seedUsers = [
  { id: 'U-01', userId: 'ADM-001', email: 'admin@bornomala.edu.bd', password: 'admin123', visiblePassword: 'admin123', name: 'Principal Md. Mizanur Rahman', role: 'Admin', status: 'Active', avatar: 'PR', department: 'Administration' },
  { id: 'U-02', userId: 'ACC-001', email: 'accounts@bornomala.edu.bd', password: 'accounts123', visiblePassword: 'accounts123', name: 'Mr. Akram Khan', role: 'Accountant', status: 'Active', avatar: 'AK', department: 'Finance & Accounts' },
  { id: 'U-03', userId: 'STF-001', email: 'office@bornomala.edu.bd', password: 'staff123', visiblePassword: 'staff123', name: 'Md. Rafiqul Islam', role: 'Staff', status: 'Active', avatar: 'RI', department: 'Office Admin' },
  { id: 'U-04', userId: 'TCH-001', email: 'farhan.hossain@bornomala.edu.bd', password: 'teacher123', visiblePassword: 'teacher123', name: 'Mr. Farhan Hossain', role: 'Teacher', status: 'Active', avatar: 'FH', department: 'Mathematics & Physics' },
  { id: 'U-05', userId: 'TCH-002', email: 'nazneen.akter@bornomala.edu.bd', password: 'teacher123', visiblePassword: 'teacher123', name: 'Ms. Nazneen Akter', role: 'Teacher', status: 'Active', avatar: 'NA', department: 'English' },
  { id: 'U-06', userId: 'STD-2026-001', studentId: 'BIS-2026-001', email: 'rahim.ahmed@student.bornomala.edu.bd', password: 'student123', visiblePassword: 'student123', name: 'Rahim Ahmed', role: 'Student', status: 'Active', avatar: 'RA', department: 'Class 10 - A' }
];

const seedStudents = [
  { id: 'BIS-2026-001', name: 'Rahim Ahmed', class: '10', section: 'A', roll: '01', gender: 'Male', dob: '2009-04-12', bloodGroup: 'B+', classTeacher: 'Mr. Farhan Hossain', email: 'rahim.ahmed@student.bornomala.edu.bd', phone: '+880 1711-234567', address: 'House 42, Road 7/A, Dhanmondi, Dhaka', feeStatus: 'paid', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-002', name: 'Fatima Zahra', class: '10', section: 'A', roll: '02', gender: 'Female', dob: '2009-08-19', bloodGroup: 'O+', classTeacher: 'Mr. Farhan Hossain', email: 'fatima.zahra@student.bornomala.edu.bd', phone: '+880 1819-345678', address: 'Flat 4B, Green Park Apt, Kalabagan, Dhaka', feeStatus: 'paid', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-003', name: 'Tanvir Hasan', class: '10', section: 'B', roll: '03', gender: 'Male', dob: '2009-11-05', bloodGroup: 'A+', classTeacher: 'Ms. Nazneen Akter', email: 'tanvir.hasan@student.bornomala.edu.bd', phone: '+880 1722-456789', address: 'House 18, Road 3, Mohammadpur, Dhaka', feeStatus: 'pending', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-004', name: 'Sadia Sultana', class: '9', section: 'A', roll: '01', gender: 'Female', dob: '2010-02-14', bloodGroup: 'AB+', classTeacher: 'Mr. Shafiqul Alam', email: 'sadia.sultana@student.bornomala.edu.bd', phone: '+880 1913-567890', address: 'House 28, Lane 4, Mirpur DOHS, Dhaka', feeStatus: 'paid', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-005', name: 'Abrar Fayyaz', class: '9', section: 'B', roll: '02', gender: 'Male', dob: '2010-06-25', bloodGroup: 'B+', classTeacher: 'Mr. Shafiqul Alam', email: 'abrar.fayyaz@student.bornomala.edu.bd', phone: '+880 1515-678901', address: 'Road 12, Sector 4, Uttara, Dhaka', feeStatus: 'paid', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-006', name: 'Kazi Nabil', class: '9', section: 'B', roll: '06', gender: 'Male', dob: '2010-09-17', bloodGroup: 'O-', classTeacher: 'Mr. Shafiqul Alam', email: 'kazi.nabil@student.bornomala.edu.bd', phone: '+880 1616-789012', address: '22 Central Road, Hatirpool, Dhaka', feeStatus: 'overdue', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-007', name: 'Tahsina Akter', class: '8', section: 'A', roll: '01', gender: 'Female', dob: '2011-03-08', bloodGroup: 'A-', classTeacher: 'Ms. Rumana Parvin', email: 'tahsina.akter@student.bornomala.edu.bd', phone: '+880 1733-890123', address: 'Block D, Bashundhara R/A, Dhaka', feeStatus: 'paid', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-009', name: 'Raihan Kabir', class: '7', section: 'A', roll: '01', gender: 'Male', dob: '2012-01-15', bloodGroup: 'O+', classTeacher: 'Mr. Jahangir Alam', email: 'raihan.kabir@student.bornomala.edu.bd', phone: '+880 1955-012345', address: 'House 12, Road 4, Banani, Dhaka', feeStatus: 'paid', academicYear: '2026', promotionHistory: [] },
  { id: 'BIS-2026-024', name: 'Tasnim Zerin', class: '4', section: 'B', roll: '07', gender: 'Female', dob: '2015-08-03', bloodGroup: 'O+', classTeacher: 'Ms. Farzana Yeasmin', email: 'tasnim.zerin@student.bornomala.edu.bd', phone: '+880 1822-567890', address: 'House 42, Road 7/A, Dhanmondi, Dhaka', feeStatus: 'pending', academicYear: '2026', promotionHistory: [] }
];

const seedInvoices = [
  {
    invoiceId: 'INV-2026-1001', studentId: 'BIS-2026-001', studentName: 'Rahim Ahmed',
    class: 'Class 10', section: 'A', roll: '01', month: 'October 2026',
    items: [
      { name: 'Monthly Tuition Fee', amount: 2500 },
      { name: 'Half-Yearly Exam Fee', amount: 800 },
      { name: 'Science Lab Fee', amount: 500 },
      { name: 'Transport Facility Fee', amount: 1000 }
    ],
    totalAmount: 4800, paidAmount: 4800, dueAmount: 0, status: 'paid', dueDate: '2026-10-20', lastPaymentDate: '2026-10-15'
  },
  {
    invoiceId: 'INV-2026-1002', studentId: 'BIS-2026-003', studentName: 'Tanvir Hasan',
    class: 'Class 10', section: 'B', roll: '03', month: 'October 2026',
    items: [
      { name: 'Monthly Tuition Fee', amount: 2500 },
      { name: 'Half-Yearly Exam Fee', amount: 800 },
      { name: 'Science Lab Fee', amount: 500 },
      { name: 'Transport Facility Fee', amount: 700 }
    ],
    totalAmount: 4500, paidAmount: 0, dueAmount: 4500, status: 'pending', dueDate: '2026-10-20'
  },
  {
    invoiceId: 'INV-2026-1003', studentId: 'BIS-2026-006', studentName: 'Kazi Nabil',
    class: 'Class 9', section: 'B', roll: '06', month: 'October 2026',
    items: [
      { name: 'Monthly Tuition Fee', amount: 2500 },
      { name: 'Examination Fee', amount: 800 },
      { name: 'Library & Tech Fee', amount: 900 }
    ],
    totalAmount: 4200, paidAmount: 1500, dueAmount: 2700, status: 'partial', dueDate: '2026-10-10', lastPaymentDate: '2026-10-08'
  },
  {
    invoiceId: 'INV-2026-1004', studentId: 'BIS-2026-024', studentName: 'Tasnim Zerin',
    class: 'Class 4', section: 'B', roll: '07', month: 'October 2026',
    items: [
      { name: 'Monthly Tuition Fee', amount: 1500 },
      { name: 'Second Term Exam Fee', amount: 500 },
      { name: 'Transport & Activities', amount: 600 }
    ],
    totalAmount: 2600, paidAmount: 2600, dueAmount: 0, status: 'paid', dueDate: '2026-10-25', lastPaymentDate: '2026-10-12'
  }
];

const seedPayments = [
  {
    receiptNo: 'REC-2026-9810', invoiceId: 'INV-2026-1001', studentId: 'BIS-2026-001',
    studentName: 'Rahim Ahmed', class: 'Class 10', roll: '01', baseAmount: 4800, lateFine: 0, discount: 0, amount: 4800,
    method: 'bKash', trxId: 'BK9X841A7M', date: '2026-10-15 11:24 AM',
    receivedBy: 'Mr. Akram Khan (Accountant)', status: 'Confirmed',
    integrityHash: computeIntegrityHash({ receiptNo: 'REC-2026-9810', studentId: 'BIS-2026-001', amount: 4800 })
  },
  {
    receiptNo: 'REC-2026-9809', invoiceId: 'INV-2026-1004', studentId: 'BIS-2026-024',
    studentName: 'Tasnim Zerin', class: 'Class 4', roll: '07', baseAmount: 2600, lateFine: 0, discount: 0, amount: 2600,
    method: 'Nagad', trxId: 'NG88721BC4', date: '2026-10-12 02:40 PM',
    receivedBy: 'Mr. Akram Khan (Accountant)', status: 'Confirmed',
    integrityHash: computeIntegrityHash({ receiptNo: 'REC-2026-9809', studentId: 'BIS-2026-024', amount: 2600 })
  },
  {
    receiptNo: 'REC-2026-9808', invoiceId: 'INV-2026-1003', studentId: 'BIS-2026-006',
    studentName: 'Kazi Nabil', class: 'Class 9', roll: '06', baseAmount: 1500, lateFine: 0, discount: 0, amount: 1500,
    method: 'Cash', trxId: 'CASH-281009', date: '2026-10-08 10:15 AM',
    receivedBy: 'Mr. Akram Khan (Accountant)', status: 'Confirmed',
    integrityHash: computeIntegrityHash({ receiptNo: 'REC-2026-9808', studentId: 'BIS-2026-006', amount: 1500 })
  }
];

const seedExpenses = [
  {
    voucherNo: 'EXP-2026-101', title: 'Faculty Monthly Payroll (October)', category: 'Teacher Salaries',
    amount: 520000, paymentMethod: 'Bank', expenseDate: '2026-10-05', vendor: 'Teaching Staff Payroll',
    notes: 'Automated bank disbursement for 84 teachers', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-101', amount: 520000 })
  },
  {
    voucherNo: 'EXP-2026-102', title: 'Support & Admin Staff Payroll', category: 'Staff Salaries',
    amount: 120000, paymentMethod: 'Bank', expenseDate: '2026-10-05', vendor: 'Support Staff Payroll',
    notes: 'Office, library, and lab staff salaries', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-102', amount: 120000 })
  },
  {
    voucherNo: 'EXP-2026-103', title: 'DESCO Electricity, WASA & Internet', category: 'Utilities',
    amount: 65000, paymentMethod: 'bKash', expenseDate: '2026-10-10', vendor: 'Utility Providers',
    notes: 'Monthly campus utilities settlement', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-103', amount: 65000 })
  },
  {
    voucherNo: 'EXP-2026-104', title: 'Smart Classroom & Lab Equipment Servicing', category: 'Maintenance',
    amount: 55000, paymentMethod: 'Cash', expenseDate: '2026-10-12', vendor: 'Dhaka Tech Care',
    notes: 'Annual servicing & AC maintenance', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-104', amount: 55000 })
  },
  {
    voucherNo: 'EXP-2026-105', title: 'Stationery, Exam Scripts & Lab Consumables', category: 'Supplies & Other',
    amount: 60000, paymentMethod: 'Cash', expenseDate: '2026-10-14', vendor: 'Banglabazar Paper House',
    notes: 'Half-yearly exam stationary purchase', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-105', amount: 60000 })
  }
];

const seedTeachers = [
  { id: 'T-01', name: 'Farhan Hossain', designation: 'Senior Teacher (Mathematics & Physics)', classTeacher: 'Class 10 - Section A', email: 'farhan.hossain@bornomala.edu.bd', phone: '+880 1711-001122', experience: '12 Years', qualification: 'M.Sc in Applied Mathematics, DU', status: 'Active', avatarBg: '#4f46e5', salary: 52000 },
  { id: 'T-02', name: 'Nazneen Akter', designation: 'Assistant Headmistress (English)', classTeacher: 'Class 10 - Section B', email: 'nazneen.akter@bornomala.edu.bd', phone: '+880 1811-002233', experience: '15 Years', qualification: 'M.A in English Literature, JU', status: 'Active', avatarBg: '#ec4899', salary: 58000 }
];

const seedStaff = [
  { id: 'S-01', name: 'Mr. Akram Khan', type: 'Staff', designation: 'Chief Accountant', department: 'Finance & Accounts', email: 'accounts@bornomala.edu.bd', phone: '+880 1711-889900', experience: '9 Years', qualification: 'M.Com in Accounting, DU', status: 'Active', avatarBg: '#0d9488', salary: 45000 },
  { id: 'S-02', name: 'Md. Rafiqul Islam', type: 'Staff', designation: 'Senior Office Administrator', department: 'Administration', email: 'office@bornomala.edu.bd', phone: '+880 1811-776655', experience: '11 Years', qualification: 'MBA in Management, JU', status: 'Active', avatarBg: '#6366f1', salary: 40000 }
];

const seedFeeStructures = [
  { key: 'primary', classGroup: 'Primary (Class 1-5)', tuition: 1500, exam: 500, transport: 800, computer: 300, lab: 0, other: 0, total: 3100, order: 1 },
  { key: 'junior', classGroup: 'Junior Secondary (Class 6-8)', tuition: 2000, exam: 600, transport: 900, computer: 400, lab: 0, other: 0, total: 3900, order: 2 },
  { key: 'secondary', classGroup: 'Secondary (Class 9-10)', tuition: 2500, exam: 800, transport: 1000, computer: 0, lab: 500, other: 0, total: 4800, order: 3 }
];

const seedSettings = {
  key: 'default',
  schoolName: 'Bornomala Ideal School',
  bengaliName: 'বর্ণমালা আইডিয়াল স্কুল',
  eiin: '134215',
  academicYear: '2026',
  address: 'House 14, Road 5, Dhanmondi, Dhaka - 1205',
  phone: '+880 2-9876543',
  email: 'info@bornomala.edu.bd'
};

module.exports = {
  users: seedUsers,
  students: seedStudents,
  teachers: seedTeachers,
  staff: seedStaff,
  classes: [],
  exams: [],
  routines: {},
  notices: [],
  admissions: [],
  feeStructures: seedFeeStructures,
  settings: seedSettings,
  invoices: seedInvoices,
  payments: seedPayments,
  expenses: seedExpenses,
  results: [],
  auditLogs: [],
  computeIntegrityHash,
  isDbConnected
};
