const crypto = require('crypto');
const mongoose = require('mongoose');
const { encryptPassword, hashPasswordSync } = require('../utils/credentialCrypto');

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

function buildRuntimeSeedUser({ plainPassword, ...rest }) {
  return {
    ...rest,
    password: hashPasswordSync(plainPassword),
    encryptedPassword: encryptPassword(plainPassword)
  };
}

const seedUsers = [
  buildRuntimeSeedUser({ id: 'U-00', userId: '01518925767', phone: '01518925767', plainPassword: '01518925767', name: 'Super Admin', role: 'SuperAdmin', status: 'Active', avatar: 'SA', department: 'System Root Control' }),
  buildRuntimeSeedUser({ id: 'U-01', userId: 'ADM-001', email: 'admin@bornomala.edu.bd', phone: '+880 1711-234567', plainPassword: 'admin123', name: 'Principal Md. Mizanur Rahman', role: 'Admin', status: 'Active', avatar: 'PR', department: 'Administration' }),
  buildRuntimeSeedUser({ id: 'U-02', userId: 'ACC-001', email: 'accounts@bornomala.edu.bd', phone: '+880 1819-876543', plainPassword: 'accounts123', name: 'Mr. Akram Khan', role: 'Accountant', status: 'Active', avatar: 'AK', department: 'Finance & Accounts' }),
  buildRuntimeSeedUser({ id: 'U-04', userId: 'TCH-001', teacherId: 'T-01', email: 'farhan.hossain@bornomala.edu.bd', phone: '+880 1711-001122', plainPassword: 'teacher123', name: 'Mr. Farhan Hossain', role: 'Teacher', status: 'Active', avatar: 'FH', department: 'Mathematics & Physics' }),
  buildRuntimeSeedUser({ id: 'U-05', userId: 'TCH-002', teacherId: 'T-02', email: 'nazneen.akter@bornomala.edu.bd', phone: '+880 1811-002233', plainPassword: 'teacher123', name: 'Ms. Nazneen Akter', role: 'Teacher', status: 'Active', avatar: 'NA', department: 'English' })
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
    receiptNo: 'REC-2026-9810', securityCode: '48291037', invoiceId: 'INV-2026-1001', studentId: 'BIS-2026-001',
    studentName: 'Rahim Ahmed', class: 'Class 10', roll: '01', baseAmount: 4800, lateFine: 0, discount: 0, amount: 4800,
    method: 'bKash', trxId: 'BK9X841A7M', date: 'Oct 15, 2026, 11:24 AM', paymentDateIso: '2026-10-15', academicYear: '2026',
    paidMonths: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October'],
    paidExams: ['First Term Exam', 'Half-Yearly Exam'],
    receivedBy: 'Mr. Akram Khan (Accountant)', status: 'Confirmed',
    integrityHash: computeIntegrityHash({ receiptNo: 'REC-2026-9810', studentId: 'BIS-2026-001', amount: 4800 })
  },
  {
    receiptNo: 'REC-2026-9809', securityCode: '73910482', invoiceId: 'INV-2026-1004', studentId: 'BIS-2026-024',
    studentName: 'Tasnim Zerin', class: 'Class 4', roll: '07', baseAmount: 2600, lateFine: 0, discount: 0, amount: 2600,
    method: 'Nagad', trxId: 'NG88721BC4', date: 'Nov 12, 2026, 02:40 PM', paymentDateIso: '2026-11-12', academicYear: '2026',
    paidMonths: ['January', 'February'],
    paidExams: ['First Term Exam'],
    receivedBy: 'Mr. Akram Khan (Accountant)', status: 'Confirmed',
    integrityHash: computeIntegrityHash({ receiptNo: 'REC-2026-9809', studentId: 'BIS-2026-024', amount: 2600 })
  },
  {
    receiptNo: 'REC-2026-9808', securityCode: '19482753', invoiceId: 'INV-2026-1003', studentId: 'BIS-2026-006',
    studentName: 'Kazi Nabil', class: 'Class 9', roll: '06', baseAmount: 2300, lateFine: 0, discount: 0, amount: 2300,
    method: 'Cash', trxId: 'CASH-281009', date: 'Dec 01, 2026, 10:15 AM', paymentDateIso: '2026-12-01', academicYear: '2026',
    paidMonths: ['January'],
    paidExams: [],
    receivedBy: 'Mr. Akram Khan (Accountant)', status: 'Confirmed',
    integrityHash: computeIntegrityHash({ receiptNo: 'REC-2026-9808', studentId: 'BIS-2026-006', amount: 2300 })
  }
];

const seedExpenses = [
  {
    serialNo: 1, voucherNo: 'EXP-2026-101', title: 'Faculty Monthly Payroll (October)', category: 'Teacher Salaries',
    amount: 520000, paymentMethod: 'Bank', expenseDate: '2026-10-05', vendor: 'Teaching Staff Payroll',
    notes: 'Teacher Salaries — October Payroll', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-101', amount: 520000 })
  },
  {
    serialNo: 2, voucherNo: 'EXP-2026-102', title: 'Support & Admin Staff Payroll', category: 'Staff Salaries',
    amount: 120000, paymentMethod: 'Bank', expenseDate: '2026-10-05', vendor: 'Support Staff Payroll',
    notes: 'Staff Salaries — Office & Lab Staff', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-102', amount: 120000 })
  },
  {
    serialNo: 3, voucherNo: 'EXP-2026-103', title: 'DESCO Electricity, WASA & Internet', category: 'Utilities',
    amount: 65000, paymentMethod: 'bKash', expenseDate: '2026-10-10', vendor: 'Utility Providers',
    notes: 'Utilities — Campus Electricity & Internet', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-103', amount: 65000 })
  },
  {
    serialNo: 4, voucherNo: 'EXP-2026-104', title: 'Smart Classroom & Lab Equipment Servicing', category: 'Maintenance',
    amount: 55000, paymentMethod: 'Cash', expenseDate: '2026-11-12', vendor: 'Dhaka Tech Care',
    notes: 'Annual servicing & AC maintenance', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-104', amount: 55000 })
  },
  {
    serialNo: 5, voucherNo: 'EXP-2026-105', title: 'Science Fair & Annual Exam Events', category: 'Events & Exam',
    amount: 60000, paymentMethod: 'Cash', expenseDate: '2026-12-01', vendor: 'Banglabazar Paper House',
    notes: 'Events — Exam scripts & fair setup', recordedBy: 'Mr. Akram Khan', recordedByRole: 'Accountant', status: 'Verified',
    integrityHash: computeIntegrityHash({ voucherNo: 'EXP-2026-105', amount: 60000 })
  }
];

const seedTeachers = [
  { id: 'T-01', name: 'Farhan Hossain', designation: 'Senior Teacher (Mathematics & Physics)', classTeacher: 'Class 10 - Section A', email: 'farhan.hossain@bornomala.edu.bd', phone: '+880 1711-001122', experience: '12 Years', qualification: 'M.Sc in Applied Mathematics, DU', status: 'Active', avatarBg: '#4f46e5', salary: 52000, joiningDate: '2014-01-15', subjects: ['Mathematics', 'Higher Mathematics', 'Physics'] },
  { id: 'T-02', name: 'Nazneen Akter', designation: 'Assistant Headmistress (English)', classTeacher: 'Class 10 - Section B', email: 'nazneen.akter@bornomala.edu.bd', phone: '+880 1811-002233', experience: '15 Years', qualification: 'M.A in English Literature, JU', status: 'Active', avatarBg: '#ec4899', salary: 58000, joiningDate: '2011-06-01', subjects: ['English'] },
  { id: 'T-03', name: 'Shafiqul Alam', designation: 'Senior Teacher (Chemistry & Science)', classTeacher: 'Class 9 - Section A & B', email: 'shafiqul.alam@bornomala.edu.bd', phone: '+880 1911-003344', experience: '10 Years', qualification: 'M.Sc in Chemistry, RU', status: 'Active', avatarBg: '#10b981', salary: 50000, joiningDate: '2016-02-20', subjects: ['Chemistry', 'General Science'] },
  { id: 'T-04', name: 'Rumana Parvin', designation: 'Senior Teacher (Bangla & Literature)', classTeacher: 'Class 8 - Section A', email: 'rumana.parvin@bornomala.edu.bd', phone: '+880 1722-004455', experience: '8 Years', qualification: 'M.A in Bengali Language & Lit, DU', status: 'Active', avatarBg: '#f97316', salary: 46000, joiningDate: '2018-07-01', subjects: ['Bangla'] },
  { id: 'T-05', name: 'Jahangir Alam', designation: 'Teacher (ICT & Computer Science)', classTeacher: 'Class 7 - Section A', email: 'jahangir.alam@bornomala.edu.bd', phone: '+880 1833-005566', experience: '7 Years', qualification: 'B.Sc in CSE, BUET', status: 'Active', avatarBg: '#06b6d4', salary: 48000, joiningDate: '2019-01-10', subjects: ['ICT'] },
  { id: 'T-06', name: 'Monirul Islam', designation: 'Teacher (Social Studies & History)', classTeacher: 'Class 6 - Section A', email: 'monirul.islam@bornomala.edu.bd', phone: '+880 1944-006677', experience: '6 Years', qualification: 'M.S.S in Sociology, DU', status: 'Active', avatarBg: '#8b5cf6', salary: 42000, joiningDate: '2020-01-15', subjects: ['Social Studies'] },
  { id: 'T-07', name: 'Dilruba Begum', designation: 'Primary Wing Coordinator', classTeacher: 'Class 5 - Section A', email: 'dilruba.begum@bornomala.edu.bd', phone: '+880 1755-007788', experience: '11 Years', qualification: 'B.Ed, M.A in Education', status: 'Active', avatarBg: '#eab308', salary: 49000, joiningDate: '2015-03-01', subjects: ['All Primary Subjects'] },
  { id: 'T-08', name: 'Farzana Yeasmin', designation: 'Assistant Teacher (General Science)', classTeacher: 'Class 4 - Section A', email: 'farzana.yeasmin@bornomala.edu.bd', phone: '+880 1866-008899', experience: '5 Years', qualification: 'B.Sc (Hons) in Botany, DU', status: 'Active', avatarBg: '#14b8a6', salary: 38000, joiningDate: '2021-06-15', subjects: ['Science'] }
];

const seedStaff = [
  { id: 'S-01', name: 'Mr. Akram Khan', type: 'Staff', designation: 'Chief Accountant', department: 'Finance & Accounts', email: 'accounts@bornomala.edu.bd', phone: '+880 1711-889900', experience: '9 Years', qualification: 'M.Com in Accounting, DU', status: 'Active', avatarBg: '#0d9488', salary: 45000 },
  { id: 'S-02', name: 'Md. Rafiqul Islam', type: 'Staff', designation: 'Senior Office Administrator', department: 'Administration', email: 'office@bornomala.edu.bd', phone: '+880 1811-776655', experience: '11 Years', qualification: 'MBA in Management, JU', status: 'Active', avatarBg: '#6366f1', salary: 40000 }
];

const seedFeeStructures = [
  { key: 'class-1', classId: '1', classGroup: 'Class 1', tuition: 1200, customFees: [{ id: 'cf-comp-1', name: 'Computer Fee', amount: 200 }], exam: 400, transport: 0, computer: 200, lab: 0, other: 0, total: 1400, order: 1 },
  { key: 'class-2', classId: '2', classGroup: 'Class 2', tuition: 1300, customFees: [{ id: 'cf-comp-2', name: 'Computer Fee', amount: 200 }], exam: 400, transport: 0, computer: 200, lab: 0, other: 0, total: 1500, order: 2 },
  { key: 'class-3', classId: '3', classGroup: 'Class 3', tuition: 1400, customFees: [{ id: 'cf-comp-3', name: 'Computer Fee', amount: 250 }], exam: 450, transport: 0, computer: 250, lab: 0, other: 0, total: 1650, order: 3 },
  { key: 'class-4', classId: '4', classGroup: 'Class 4', tuition: 1500, customFees: [{ id: 'cf-comp-4', name: 'Computer Fee', amount: 300 }], exam: 500, transport: 0, computer: 300, lab: 0, other: 0, total: 1800, order: 4 },
  { key: 'class-5', classId: '5', classGroup: 'Class 5', tuition: 1600, customFees: [{ id: 'cf-comp-5', name: 'Computer Fee', amount: 300 }], exam: 500, transport: 0, computer: 300, lab: 0, other: 0, total: 1900, order: 5 },
  { key: 'class-6', classId: '6', classGroup: 'Class 6', tuition: 1800, customFees: [{ id: 'cf-comp-6', name: 'Computer Fee', amount: 400 }], exam: 600, transport: 0, computer: 400, lab: 0, other: 0, total: 2200, order: 6 },
  { key: 'class-7', classId: '7', classGroup: 'Class 7', tuition: 1900, customFees: [{ id: 'cf-comp-7', name: 'Computer Fee', amount: 400 }], exam: 600, transport: 0, computer: 400, lab: 0, other: 0, total: 2300, order: 7 },
  { key: 'class-8', classId: '8', classGroup: 'Class 8', tuition: 2000, customFees: [{ id: 'cf-comp-8', name: 'Computer Fee', amount: 400 }], exam: 650, transport: 0, computer: 400, lab: 0, other: 0, total: 2400, order: 8 },
  { key: 'class-9', classId: '9', classGroup: 'Class 9', tuition: 2300, customFees: [{ id: 'cf-lab-9', name: 'Lab Fee', amount: 500 }], exam: 800, transport: 0, computer: 0, lab: 500, other: 0, total: 2800, order: 9 },
  { key: 'class-10', classId: '10', classGroup: 'Class 10', tuition: 2500, customFees: [{ id: 'cf-lab-10', name: 'Lab Fee', amount: 500 }], exam: 800, transport: 0, computer: 0, lab: 500, other: 0, total: 3000, order: 10 }
];

const seedExamFees = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((clsNum, idx) => {
  const halfAmt = clsNum <= 2 ? 400 : clsNum <= 5 ? 500 : clsNum <= 8 ? 650 : 800;
  const annAmt = halfAmt + 100;
  return [
    {
      id: `EXMF-${clsNum}-HY`,
      classId: String(clsNum),
      className: `Class ${clsNum}`,
      examType: 'Half Yearly',
      examName: 'Half Yearly',
      amount: halfAmt,
      order: idx * 2 + 1,
      academicYear: '2026',
      isActive: true
    },
    {
      id: `EXMF-${clsNum}-AN`,
      classId: String(clsNum),
      className: `Class ${clsNum}`,
      examType: 'Annual',
      examName: 'Annual',
      amount: annAmt,
      order: idx * 2 + 2,
      academicYear: '2026',
      isActive: true
    }
  ];
});

const seedUrgentNotices = [
  { id: 'URG-1', text: 'শিক্ষাবর্ষ ২০২৬-২০২৭-এর ১ম থেকে ১০ম শ্রেণিতে অনলাইন ভর্তি কার্যক্রম পুরোদমে চলমান রয়েছে।', isActive: true, createdBy: 'Administration' },
  { id: 'URG-2', text: 'অর্ধ-বার্ষিক পরীক্ষা ২০২৬ এর সংশোধিত সময়সূচি ও প্রবেশপত্র ডাউনলোডের বিজ্ঞপ্তি প্রকাশ।', isActive: true, createdBy: 'Administration' },
  { id: 'URG-3', text: 'শিক্ষার্থীদের মেধা বিকাশ ও রোবোটিক্স ক্লাবের নতুন সেশনের রেজিস্ট্রেশন শুরু আগামী রবিবার থেকে।', isActive: true, createdBy: 'Administration' },
  { id: 'URG-4', text: 'শিক্ষার্থীদের বকেয়া বেতন ও সেশন ফি অনলাইনে বা হিসাব বিভাগে পরিশোধের আহ্বান জানানো হলো।', isActive: true, createdBy: 'Administration' }
];

const seedSettings = {
  key: 'default',
  schoolName: 'Bornomala Ideal School',
  bengaliName: 'বর্ণমালা আইডিয়াল স্কুল',
  shomityName: 'Bornomala Bohumukhi Shomobay Shomity',
  shomityNameBn: 'বর্ণমালা বহুমুখী সমবায় সমিতি',
  eiin: '0',
  schoolCode: '0',
  academicYear: '2026',
  address: 'Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400',
  campusAddressBn: 'বর্ণমালা আইডিয়াল স্কুল, মেহেদীবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০, বাংলাদেশ',
  officeHoursBn: 'রবিবার থেকে বৃহস্পতিবার: সকাল ০৮:৩০ - বিকাল ০৩:৩০ (শুক্রবার ও সরকারি ছুটির দিন বন্ধ)',
  phone: '+880 2-9876543',
  emergencyPhone: '+880 1711-234567',
  accountsPhone: '+880 1819-876543',
  email: 'info@bornomalaschool.edu.bd',
  tickerSpeed: 45,
  bkashNumber: '01819-876543',
  bkashPendingNumber: '',
  bkashRequestedBy: '',
  bkashRequestedAt: '',
  bkashRequestStatus: 'none'
};

const ALL_CLASS_IDS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const seedSubjects = [
  { id: 'SUB-BNG', name: 'Bangla', code: 'BNG-101', classIds: ALL_CLASS_IDS, type: 'Core', status: 'Active' },
  { id: 'SUB-ENG', name: 'English', code: 'ENG-102', classIds: ALL_CLASS_IDS, type: 'Core', status: 'Active' },
  { id: 'SUB-MATH', name: 'Mathematics', code: 'MATH-103', classIds: ALL_CLASS_IDS, type: 'Core', status: 'Active' },
  { id: 'SUB-SCI', name: 'General Science', code: 'SCI-104', classIds: ['1', '2', '3', '4', '5', '6', '7', '8'], type: 'Core', status: 'Active' },
  { id: 'SUB-BGS', name: 'Bangladesh & Global Studies', code: 'BGS-105', classIds: ALL_CLASS_IDS, type: 'Core', status: 'Active' },
  { id: 'SUB-REL', name: 'Religion & Moral Ed.', code: 'REL-106', classIds: ALL_CLASS_IDS, type: 'Core', status: 'Active' },
  { id: 'SUB-ICT', name: 'ICT', code: 'ICT-107', classIds: ['6', '7', '8', '9', '10'], type: 'Lab', status: 'Active' },
  { id: 'SUB-PHY', name: 'Physics', code: 'PHY-201', classIds: ['9', '10'], type: 'Core', status: 'Active' },
  { id: 'SUB-CHEM', name: 'Chemistry', code: 'CHEM-202', classIds: ['9', '10'], type: 'Core', status: 'Active' },
  { id: 'SUB-BIO', name: 'Biology', code: 'BIO-203', classIds: ['9', '10'], type: 'Core', status: 'Active' },
  { id: 'SUB-HMATH', name: 'Higher Mathematics', code: 'HMATH-204', classIds: ['9', '10'], type: 'Elective', status: 'Active' }
];

module.exports = {
  users: seedUsers,
  students: seedStudents,
  teachers: seedTeachers,
  staff: seedStaff,
  subjects: seedSubjects,
  classes: [],
  exams: [],
  routines: {},
  attendance: [],
  notices: [],
  noticePdfs: {},
  media: [],
  messages: [],
  urgentNotices: seedUrgentNotices,
  admissions: [],
  feeStructures: seedFeeStructures,
  examFees: seedExamFees,
  settings: seedSettings,
  invoices: seedInvoices,
  payments: seedPayments,
  expenses: seedExpenses,
  results: [],
  auditLogs: [],
  computeIntegrityHash,
  isDbConnected
};
