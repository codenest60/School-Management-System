const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Staff = require('../models/Staff');
const AcademicClass = require('../models/AcademicClass');
const FeeInvoice = require('../models/FeeInvoice');
const FeeStructure = require('../models/FeeStructure');
const ExamFee = require('../models/ExamFee');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Notice = require('../models/Notice');
const UrgentNotice = require('../models/UrgentNotice');
const AdmissionApplication = require('../models/AdmissionApplication');
const Exam = require('../models/Exam');
const ClassRoutine = require('../models/ClassRoutine');
const SchoolSettings = require('../models/SchoolSettings');
const runtimeStore = require('../config/runtimeStore');

const SEED_USERS = [
  { id: 'U-00', userId: '01518925767', phone: '01518925767', name: 'Super Admin', password: '01518925767', role: 'SuperAdmin', avatar: 'SA', department: 'System Root Control' },
  { id: 'U-01', userId: 'ADM-001', name: 'Principal Md. Mizanur Rahman', email: 'admin@bornomala.edu.bd', password: 'admin123', role: 'Admin', avatar: 'PR', phone: '+880 1711-234567', department: 'Administration' },
  { id: 'U-02', userId: 'ACC-001', name: 'Mr. Akram Khan', email: 'accounts@bornomala.edu.bd', password: 'accounts123', role: 'Accountant', avatar: 'AK', phone: '+880 1819-876543', department: 'Finance & Accounts' },
  { id: 'U-04', userId: 'TCH-001', teacherId: 'T-01', name: 'Mr. Farhan Hossain', email: 'farhan.hossain@bornomala.edu.bd', password: 'teacher123', role: 'Teacher', avatar: 'FH', phone: '+880 1711-001122', department: 'Mathematics & Physics' },
  { id: 'U-05', userId: 'TCH-002', teacherId: 'T-02', name: 'Ms. Nazneen Akter', email: 'nazneen.akter@bornomala.edu.bd', password: 'teacher123', role: 'Teacher', avatar: 'NA', phone: '+880 1811-002233', department: 'English' }
];

const SEED_CLASSES = [
  { classId: "1", name: "Class 1", sections: ["A", "B"], totalStudents: 140, classTeacher: "Ms. Shahana Sultana", sectionTeachers: { A: "Ms. Shahana Sultana", B: "Ms. Dilruba Begum" }, room: "Room 101" },
  { classId: "2", name: "Class 2", sections: ["A", "B"], totalStudents: 145, classTeacher: "Ms. Yasmin Ara", sectionTeachers: { A: "Ms. Yasmin Ara", B: "Ms. Farzana Yeasmin" }, room: "Room 102" },
  { classId: "3", name: "Class 3", sections: ["A", "B"], totalStudents: 150, classTeacher: "Ms. Shamsun Nahar", sectionTeachers: { A: "Ms. Shamsun Nahar", B: "Ms. Shahana Sultana" }, room: "Room 103" },
  { classId: "4", name: "Class 4", sections: ["A", "B"], totalStudents: 152, classTeacher: "Farzana Yeasmin", sectionTeachers: { A: "Farzana Yeasmin", B: "Dilruba Begum" }, room: "Room 104" },
  { classId: "5", name: "Class 5", sections: ["A", "B"], totalStudents: 158, classTeacher: "Dilruba Begum", sectionTeachers: { A: "Dilruba Begum", B: "Monirul Islam" }, room: "Room 201" },
  { classId: "6", name: "Class 6", sections: ["A", "B"], totalStudents: 148, classTeacher: "Monirul Islam", sectionTeachers: { A: "Monirul Islam", B: "Jahangir Alam" }, room: "Room 202" },
  { classId: "7", name: "Class 7", sections: ["A", "B"], totalStudents: 145, classTeacher: "Jahangir Alam", sectionTeachers: { A: "Jahangir Alam", B: "Rumana Parvin" }, room: "Room 203" },
  { classId: "8", name: "Class 8", sections: ["A", "B"], totalStudents: 152, classTeacher: "Rumana Parvin", sectionTeachers: { A: "Rumana Parvin", B: "Shafiqul Alam" }, room: "Room 204" },
  { classId: "9", name: "Class 9", sections: ["A", "B"], totalStudents: 145, classTeacher: "Shafiqul Alam", sectionTeachers: { A: "Shafiqul Alam", B: "Nazneen Akter" }, room: "Room 301" },
  { classId: "10", name: "Class 10", sections: ["A", "B"], totalStudents: 150, classTeacher: "Farhan Hossain", sectionTeachers: { A: "Farhan Hossain", B: "Nazneen Akter" }, room: "Room 302" }
];

const SEED_TEACHERS = [
  { id: "T-01", name: "Farhan Hossain", designation: "Senior Teacher (Mathematics & Physics)", classTeacher: "Class 10 - Section A", email: "farhan.hossain@bornomala.edu.bd", phone: "+880 1711-001122", experience: "12 Years", qualification: "M.Sc in Applied Mathematics, DU", status: "Active", avatarBg: "#4f46e5", salary: 52000, joiningDate: "2014-01-15", subjects: ["Mathematics", "Higher Mathematics", "Physics"] },
  { id: "T-02", name: "Nazneen Akter", designation: "Assistant Headmistress (English)", classTeacher: "Class 10 - Section B", email: "nazneen.akter@bornomala.edu.bd", phone: "+880 1811-002233", experience: "15 Years", qualification: "M.A in English Literature, JU", status: "Active", avatarBg: "#ec4899", salary: 58000, joiningDate: "2011-06-01", subjects: ["English"] },
  { id: "T-03", name: "Shafiqul Alam", designation: "Senior Teacher (Chemistry & Science)", classTeacher: "Class 9 - Section A & B", email: "shafiqul.alam@bornomala.edu.bd", phone: "+880 1911-003344", experience: "10 Years", qualification: "M.Sc in Chemistry, RU", status: "Active", avatarBg: "#10b981", salary: 50000, joiningDate: "2016-02-20", subjects: ["Chemistry", "General Science"] },
  { id: "T-04", name: "Rumana Parvin", designation: "Senior Teacher (Bangla & Literature)", classTeacher: "Class 8 - Section A", email: "rumana.parvin@bornomala.edu.bd", phone: "+880 1722-004455", experience: "8 Years", qualification: "M.A in Bengali Language & Lit, DU", status: "Active", avatarBg: "#f97316", salary: 46000, joiningDate: "2018-07-01", subjects: ["Bangla"] },
  { id: "T-05", name: "Jahangir Alam", designation: "Teacher (ICT & Computer Science)", classTeacher: "Class 7 - Section A", email: "jahangir.alam@bornomala.edu.bd", phone: "+880 1833-005566", experience: "7 Years", qualification: "B.Sc in CSE, BUET", status: "Active", avatarBg: "#06b6d4", salary: 48000, joiningDate: "2019-01-10", subjects: ["ICT"] },
  { id: "T-06", name: "Monirul Islam", designation: "Teacher (Social Studies & History)", classTeacher: "Class 6 - Section A", email: "monirul.islam@bornomala.edu.bd", phone: "+880 1944-006677", experience: "6 Years", qualification: "M.S.S in Sociology, DU", status: "Active", avatarBg: "#8b5cf6", salary: 42000, joiningDate: "2020-01-15", subjects: ["Social Studies"] },
  { id: "T-07", name: "Dilruba Begum", designation: "Primary Wing Coordinator", classTeacher: "Class 5 - Section A", email: "dilruba.begum@bornomala.edu.bd", phone: "+880 1755-007788", experience: "11 Years", qualification: "B.Ed, M.A in Education", status: "Active", avatarBg: "#eab308", salary: 49000, joiningDate: "2015-03-01", subjects: ["All Primary Subjects"] },
  { id: "T-08", name: "Farzana Yeasmin", designation: "Assistant Teacher (General Science)", classTeacher: "Class 4 - Section A", email: "farzana.yeasmin@bornomala.edu.bd", phone: "+880 1866-008899", experience: "5 Years", qualification: "B.Sc (Hons) in Botany, DU", status: "Active", avatarBg: "#14b8a6", salary: 38000, joiningDate: "2021-06-15", subjects: ["Science"] }
];

const SEED_STAFF = [
  { id: "S-01", name: "Mr. Akram Khan", type: "Staff", designation: "Chief Accountant", department: "Finance & Accounts", email: "accounts@bornomala.edu.bd", phone: "+880 1711-889900", experience: "9 Years", qualification: "M.Com in Accounting, DU", status: "Active", avatarBg: "#0d9488", salary: 45000, joiningDate: "2017-03-01" },
  { id: "S-02", name: "Md. Rafiqul Islam", type: "Staff", designation: "Senior Office Administrator", department: "Administration", email: "office@bornomala.edu.bd", phone: "+880 1811-776655", experience: "11 Years", qualification: "MBA in Management, JU", status: "Active", avatarBg: "#6366f1", salary: 40000, joiningDate: "2015-08-10" },
  { id: "S-03", name: "Ms. Taslima Khatun", type: "Staff", designation: "Head Librarian", department: "Central Library", email: "library@bornomala.edu.bd", phone: "+880 1911-554433", experience: "7 Years", qualification: "M.A in Information Science, DU", status: "Active", avatarBg: "#d97706", salary: 34000, joiningDate: "2019-02-01" },
  { id: "S-04", name: "Md. Tariqul Haque", type: "Staff", designation: "Science & ICT Lab Assistant", department: "Laboratories", email: "lab@bornomala.edu.bd", phone: "+880 1722-332211", experience: "5 Years", qualification: "B.Sc in Physics, NU", status: "Active", avatarBg: "#0284c7", salary: 28000, joiningDate: "2021-04-15" }
];

const SEED_STUDENTS = [
  {
    id: "BIS-2026-001", name: "Rahim Ahmed", class: "10", section: "A", roll: "01",
    gender: "Male", dob: "2009-04-12", bloodGroup: "B+", classTeacher: "Mr. Farhan Hossain",
    email: "rahim.ahmed@student.bornomala.edu.bd", phone: "+880 1711-234567",
    address: "House 42, Road 7/A, Dhanmondi, Dhaka", avatarColor: "#4f46e5", avatarInitial: "RA",
    attendance: 96.5, feeStatus: "paid",
    guardian: { name: "Md. Kamal Ahmed", relation: "Father", phone: "+880 1711-987654", email: "kamal.ahmed@gmail.com", occupation: "Deputy Director, Bangladesh Bank" }
  },
  {
    id: "BIS-2026-002", name: "Fatima Zahra", class: "10", section: "A", roll: "02",
    gender: "Female", dob: "2009-08-19", bloodGroup: "O+", classTeacher: "Mr. Farhan Hossain",
    email: "fatima.zahra@student.bornomala.edu.bd", phone: "+880 1819-345678",
    address: "Flat 4B, Green Park Apt, Kalabagan, Dhaka", avatarColor: "#ec4899", avatarInitial: "FZ",
    attendance: 98.2, feeStatus: "paid",
    guardian: { name: "Dr. Tariqul Islam", relation: "Father", phone: "+880 1819-112233", email: "tariq.islam@med.du.ac.bd", occupation: "Professor of Medicine, DMC" }
  },
  {
    id: "BIS-2026-003", name: "Tanvir Hasan", class: "10", section: "B", roll: "03",
    gender: "Male", dob: "2009-11-05", bloodGroup: "A+", classTeacher: "Ms. Nazneen Akter",
    email: "tanvir.hasan@student.bornomala.edu.bd", phone: "+880 1722-456789",
    address: "House 18, Road 3, Mohammadpur, Dhaka", avatarColor: "#0ea5e9", avatarInitial: "TH",
    attendance: 88.5, feeStatus: "pending",
    guardian: { name: "Alhaj Anisur Rahman", relation: "Father", phone: "+880 1722-654321", email: "anisur.traders@gmail.com", occupation: "Business Owner, Rahman Textiles" }
  },
  {
    id: "BIS-2026-004", name: "Sadia Sultana", class: "9", section: "A", roll: "01",
    gender: "Female", dob: "2010-02-14", bloodGroup: "AB+", classTeacher: "Mr. Shafiqul Alam",
    email: "sadia.sultana@student.bornomala.edu.bd", phone: "+880 1913-567890",
    address: "House 28, Lane 4, Mirpur DOHS, Dhaka", avatarColor: "#8b5cf6", avatarInitial: "SS",
    attendance: 95.0, feeStatus: "paid",
    guardian: { name: "Begum Shirin Akhter", relation: "Mother", phone: "+880 1913-987123", email: "shirin.akhter@gov.bd", occupation: "Assistant Commissioner" }
  },
  {
    id: "BIS-2026-005", name: "Abrar Fayyaz", class: "9", section: "B", roll: "02",
    gender: "Male", dob: "2010-06-25", bloodGroup: "B+", classTeacher: "Mr. Shafiqul Alam",
    email: "abrar.fayyaz@student.bornomala.edu.bd", phone: "+880 1515-678901",
    address: "Road 12, Sector 4, Uttara, Dhaka", avatarColor: "#10b981", avatarInitial: "AF",
    attendance: 93.6, feeStatus: "paid",
    guardian: { name: "Engr. Fayyaz Morshed", relation: "Father", phone: "+880 1515-112244", email: "fayyaz.morshed@desco.org.bd", occupation: "Superintending Engineer" }
  },
  {
    id: "BIS-2026-006", name: "Kazi Nabil", class: "9", section: "B", roll: "06",
    gender: "Male", dob: "2010-09-17", bloodGroup: "O-", classTeacher: "Mr. Shafiqul Alam",
    email: "kazi.nabil@student.bornomala.edu.bd", phone: "+880 1616-789012",
    address: "22 Central Road, Hatirpool, Dhaka", avatarColor: "#f97316", avatarInitial: "KN",
    attendance: 79.5, feeStatus: "overdue",
    guardian: { name: "Kazi Moniruzzaman", relation: "Father", phone: "+880 1616-554433", email: "monir.kazi@yahoo.com", occupation: "Architect & Consultant" }
  },
  {
    id: "BIS-2026-007", name: "Tahsina Akter", class: "8", section: "A", roll: "01",
    gender: "Female", dob: "2011-03-08", bloodGroup: "A-", classTeacher: "Ms. Rumana Parvin",
    email: "tahsina.akter@student.bornomala.edu.bd", phone: "+880 1733-890123",
    address: "House 55, Road 8, Block D, Bashundhara R/A, Dhaka", avatarColor: "#06b6d4", avatarInitial: "TA",
    attendance: 97.4, feeStatus: "paid",
    guardian: { name: "Abu Taleb Mia", relation: "Father", phone: "+880 1733-445566", email: "abu.taleb@corporate.com", occupation: "Managing Director" }
  },
  {
    id: "BIS-2026-008", name: "Mahmudul Hasan", class: "8", section: "A", roll: "04",
    gender: "Male", dob: "2011-05-30", bloodGroup: "B+", classTeacher: "Ms. Rumana Parvin",
    email: "mahmudul.hasan@student.bornomala.edu.bd", phone: "+880 1844-901234",
    address: "Flat 2A, City View, Lalmatia, Dhaka", avatarColor: "#6366f1", avatarInitial: "MH",
    attendance: 94.2, feeStatus: "paid",
    guardian: { name: "Advocate Hasan Mahmud", relation: "Father", phone: "+880 1844-332211", email: "hasan.law@supremecourt.gov.bd", occupation: "Advocate, Supreme Court" }
  },
  {
    id: "BIS-2026-009", name: "Raihan Kabir", class: "7", section: "A", roll: "01",
    gender: "Male", dob: "2012-01-15", bloodGroup: "O+", classTeacher: "Mr. Jahangir Alam",
    email: "raihan.kabir@student.bornomala.edu.bd", phone: "+880 1955-012345",
    address: "House 12, Road 4, Banani, Dhaka", avatarColor: "#3b82f6", avatarInitial: "RK",
    attendance: 96.0, feeStatus: "paid",
    guardian: { name: "Md. Kabir Hossain", relation: "Father", phone: "+880 1955-778899", email: "kabir.hossain@bankasia.com", occupation: "Branch Manager, Bank Asia" }
  },
  {
    id: "BIS-2026-010", name: "Ishrat Jahan", class: "7", section: "B", roll: "03",
    gender: "Female", dob: "2012-07-22", bloodGroup: "B-", classTeacher: "Mr. Jahangir Alam",
    email: "ishrat.jahan@student.bornomala.edu.bd", phone: "+880 1766-123456",
    address: "House 34, Lake Road, Gulshan 1, Dhaka", avatarColor: "#d946ef", avatarInitial: "IJ",
    attendance: 92.8, feeStatus: "paid",
    guardian: { name: "Mrs. Syeda Jahanara", relation: "Mother", phone: "+880 1766-990011", email: "jahanara.syeda@unicef.org", occupation: "Program Coordinator, UNICEF" }
  },
  {
    id: "BIS-2026-024", name: "Tasnim Zerin", class: "4", section: "B", roll: "07",
    gender: "Female", dob: "2015-08-03", bloodGroup: "O+", classTeacher: "Ms. Farzana Yeasmin",
    email: "tasnim.zerin@student.bornomala.edu.bd", phone: "+880 1822-567890",
    address: "House 42, Road 7/A, Dhanmondi, Dhaka", avatarColor: "#f59e0b", avatarInitial: "TZ",
    attendance: 91.2, feeStatus: "pending",
    guardian: { name: "Md. Kamal Ahmed", relation: "Father", phone: "+880 1711-987654", email: "kamal.ahmed@gmail.com", occupation: "Deputy Director, Bangladesh Bank" }
  }
];

const SEED_INVOICES = [
  {
    invoiceId: "INV-2026-1001", studentId: "BIS-2026-001", studentName: "Rahim Ahmed",
    class: "Class 10", section: "A", roll: "01", month: "October 2026",
    items: [
      { name: "Monthly Tuition Fee", amount: 2500 },
      { name: "Half-Yearly Exam Fee", amount: 800 },
      { name: "Science Lab Fee", amount: 500 },
      { name: "Transport Facility Fee", amount: 1000 }
    ],
    totalAmount: 4800, paidAmount: 4800, dueAmount: 0, status: "paid", dueDate: "2026-10-20", lastPaymentDate: "2026-10-15"
  },
  {
    invoiceId: "INV-2026-1002", studentId: "BIS-2026-003", studentName: "Tanvir Hasan",
    class: "Class 10", section: "B", roll: "03", month: "October 2026",
    items: [
      { name: "Monthly Tuition Fee", amount: 2500 },
      { name: "Half-Yearly Exam Fee", amount: 800 },
      { name: "Science Lab Fee", amount: 500 },
      { name: "Transport Facility Fee", amount: 700 }
    ],
    totalAmount: 4500, paidAmount: 0, dueAmount: 4500, status: "pending", dueDate: "2026-10-20"
  },
  {
    invoiceId: "INV-2026-1003", studentId: "BIS-2026-006", studentName: "Kazi Nabil",
    class: "Class 9", section: "B", roll: "06", month: "October 2026",
    items: [
      { name: "Monthly Tuition Fee", amount: 2500 },
      { name: "Examination Fee", amount: 800 },
      { name: "Library & Tech Fee", amount: 900 }
    ],
    totalAmount: 4200, paidAmount: 1500, dueAmount: 2700, status: "partial", dueDate: "2026-10-10", lastPaymentDate: "2026-10-08"
  },
  {
    invoiceId: "INV-2026-1004", studentId: "BIS-2026-024", studentName: "Tasnim Zerin",
    class: "Class 4", section: "B", roll: "07", month: "October 2026",
    items: [
      { name: "Monthly Tuition Fee", amount: 1500 },
      { name: "Second Term Exam Fee", amount: 500 },
      { name: "Transport & Activities", amount: 600 }
    ],
    totalAmount: 2600, paidAmount: 2600, dueAmount: 0, status: "paid", dueDate: "2026-10-25", lastPaymentDate: "2026-10-12"
  }
];

const SEED_PAYMENTS = [
  {
    receiptNo: "REC-2026-9810", invoiceId: "INV-2026-1001", studentId: "BIS-2026-001",
    studentName: "Rahim Ahmed", class: "Class 10", roll: "01", amount: 4800,
    method: "bKash", trxId: "BK9X841A7M", date: "2026-10-15 11:24 AM",
    receivedBy: "Mr. Akram Khan (Chief Accountant)", status: "Confirmed"
  },
  {
    receiptNo: "REC-2026-9809", invoiceId: "INV-2026-1004", studentId: "BIS-2026-024",
    studentName: "Tasnim Zerin", class: "Class 4", roll: "07", amount: 2600,
    method: "Nagad", trxId: "NG88721BC4", date: "2026-10-12 02:40 PM",
    receivedBy: "Mr. Akram Khan (Chief Accountant)", status: "Confirmed"
  }
];

const SEED_NOTICES = [
  { id: 1, title: "Annual Science, ICT & Robotics Fair 2026", date: "Oct 14, 2026", category: "Academic", priority: "High", author: "Principal Rahman", targetAudience: "All", content: "All students from Class 6 to Class 10 are invited to submit science and robotics project proposals by October 28, 2026. Attractive trophies and certificates will be awarded." },
  { id: 2, title: "Half-Yearly Examination Routine & Guidelines Published", date: "Oct 12, 2026", category: "Examination", priority: "High", author: "Exam Controller", targetAudience: "All", content: "The schedule for Half-Yearly Examinations 2026 has been published. Admit cards are available in the school portal for students with cleared tuition dues." },
  { id: 3, title: "Faculty Marks Submission & Moderation Meeting", date: "Oct 11, 2026", category: "Academic", priority: "High", author: "Principal Rahman", targetAudience: "Teachers", content: "All subject teachers and class teachers are requested to finalize Half-Yearly & CT marks entry before October 29 and attend the moderation review in the Faculty Room at 2:00 PM." },
  { id: 4, title: "Parent-Teacher Conference for Classes 8, 9 & 10", date: "Oct 10, 2026", category: "General", priority: "Medium", author: "Academic Coordinator", targetAudience: "All", content: "A special progress review meeting will be held on Saturday, Oct 27 at 3:30 PM in the School Auditorium. Parents are requested to attend on time." },
  { id: 5, title: "Inter-School Football & Cricket Tournament Trials", date: "Oct 05, 2026", category: "Sports", priority: "Medium", author: "Physical Education Dept", targetAudience: "Public", content: "Selection trials for the school cricket and football teams will commence from Monday at 4:00 PM on the school playground." },
  { id: 6, title: "Winter Uniform Enforcement Notice", date: "Sep 28, 2026", category: "Notice", priority: "Low", author: "Administration", targetAudience: "All", content: "From November 01, 2026, students must wear the designated navy blue blazer with school crest and official necktie." }
];

const SEED_EXAMS = [
  { id: "EXM-2026-01", examName: "1st Class Test", className: "Class 10", section: "All", subject: "Mathematics", date: "2026-03-10", time: "09:00 AM - 09:45 AM", room: "Exam Hall 1 (Room 302)", totalMarks: 20, passMarks: 7, invigilator: "Farhan Hossain", syllabus: "Chapters 1-2", status: "Published" },
  { id: "EXM-2026-02", examName: "Half-Yearly Examination", className: "Class 10", section: "All", subject: "Mathematics", date: "2026-06-22", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Farhan Hossain", syllabus: "Chapters 1-8 (Algebra, Geometry, Trigonometry)", status: "Upcoming" },
  { id: "EXM-2026-03", examName: "2nd Class Test", className: "Class 10", section: "All", subject: "Mathematics", date: "2026-09-12", time: "09:00 AM - 09:45 AM", room: "Exam Hall 1 (Room 302)", totalMarks: 20, passMarks: 7, invigilator: "Farhan Hossain", syllabus: "Chapters 9-11", status: "Upcoming" },
  { id: "EXM-2026-04", examName: "Annual Examination", className: "Class 10", section: "All", subject: "Physics", date: "2026-11-24", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Shafiqul Alam", syllabus: "Full Syllabus", status: "Upcoming" }
];

const SEED_ADMISSIONS = [
  { appId: "ADM-2026-081", studentName: "Samiul Haque", applyingClass: "Class 6", class: "6", gender: "Male", guardianName: "Enamul Haque", phone: "+880 1819-334455", address: "Dhanmondi, Dhaka", date: "2026-10-14", status: "Pending Verification" },
  { appId: "ADM-2026-082", studentName: "Mariam Akter", applyingClass: "Class 1", class: "1", gender: "Female", guardianName: "Jashim Uddin", phone: "+880 1912-778899", address: "Kalabagan, Dhaka", date: "2026-10-15", status: "Approved" },
  { appId: "ADM-2026-083", studentName: "Ayman Sadiq", applyingClass: "Class 9", class: "9", gender: "Male", guardianName: "Dr. Rafiqul Islam", phone: "+880 1715-112233", address: "Mohammadpur, Dhaka", date: "2026-10-15", status: "Under Review" }
];

async function seedDatabase() {
  const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bornomala_school_db';
  console.log('Connecting to MongoDB...');

  try {
    await mongoose.connect(connStr, { serverSelectionTimeoutMS: 8000 });
    console.log('[MongoDB Connected Successfully]');

    console.log('Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      Teacher.deleteMany({}),
      Staff.deleteMany({}),
      AcademicClass.deleteMany({}),
      FeeInvoice.deleteMany({}),
      FeeStructure.deleteMany({}),
      ExamFee.deleteMany({}),
      Payment.deleteMany({}),
      Expense.deleteMany({}),
      Notice.deleteMany({}),
      UrgentNotice.deleteMany({}),
      AdmissionApplication.deleteMany({}),
      Exam.deleteMany({}),
      ClassRoutine.deleteMany({}),
      SchoolSettings.deleteMany({})
    ]);

    for (const u of SEED_USERS) {
      await User.create(u);
    }
    await AcademicClass.insertMany(SEED_CLASSES);
    await Teacher.insertMany(SEED_TEACHERS);
    await Staff.insertMany(SEED_STAFF);
    await Student.insertMany(SEED_STUDENTS);
    await FeeInvoice.insertMany(SEED_INVOICES);
    await FeeStructure.insertMany(runtimeStore.feeStructures);
    await ExamFee.insertMany(runtimeStore.examFees);
    await Payment.insertMany(SEED_PAYMENTS);
    await Expense.insertMany(runtimeStore.expenses);
    await Notice.insertMany(SEED_NOTICES);
    await UrgentNotice.insertMany(runtimeStore.urgentNotices);
    await AdmissionApplication.insertMany(SEED_ADMISSIONS);
    await Exam.insertMany(SEED_EXAMS);
    await SchoolSettings.create(runtimeStore.settings);

    console.log('✨ [SUCCESS] Bornomala Ideal School MongoDB database fully seeded!');
    process.exit(0);
  } catch (err) {
    console.error('[Seeding Error]:', err.message);
    process.exit(1);
  }
}

seedDatabase();
