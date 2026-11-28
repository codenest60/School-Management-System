const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const AcademicClass = require('../models/AcademicClass');
const FeeInvoice = require('../models/FeeInvoice');
const Payment = require('../models/Payment');
const Notice = require('../models/Notice');
const AdmissionApplication = require('../models/AdmissionApplication');

const SEED_USERS = [
  { name: 'Principal Md. Mizanur Rahman', email: 'admin@bornomala.edu.bd', password: 'admin123', role: 'Admin', avatar: 'PR', phone: '+880 1711-234567' },
  { name: 'Mr. Akram Khan', email: 'accounts@bornomala.edu.bd', password: 'accounts123', role: 'Accountant', avatar: 'AK', phone: '+880 1819-876543' },
  { name: 'Mr. Farhan Hossain', email: 'farhan.hossain@bornomala.edu.bd', password: 'teacher123', role: 'Teacher', avatar: 'FH', phone: '+880 1711-001122' },
  { name: 'Rahim Ahmed', email: 'rahim.ahmed@student.bornomala.edu.bd', password: 'student123', role: 'Student', avatar: 'RA', phone: '+880 1711-234567' },
  { name: 'Md. Kamal Ahmed', email: 'guardian@bornomala.edu.bd', password: 'parent123', role: 'Parent', avatar: 'KA', phone: '+880 1711-987654' }
];

const SEED_CLASSES = [
  { classId: "1", name: "Class 1", sections: ["A", "B"], totalStudents: 140, classTeacher: "Ms. Shahana Sultana", room: "Room 101" },
  { classId: "2", name: "Class 2", sections: ["A", "B"], totalStudents: 145, classTeacher: "Ms. Yasmin Ara", room: "Room 102" },
  { classId: "3", name: "Class 3", sections: ["A", "B"], totalStudents: 150, classTeacher: "Ms. Shamsun Nahar", room: "Room 103" },
  { classId: "4", name: "Class 4", sections: ["A", "B"], totalStudents: 152, classTeacher: "Ms. Farzana Yeasmin", room: "Room 104" },
  { classId: "5", name: "Class 5", sections: ["A", "B"], totalStudents: 158, classTeacher: "Ms. Dilruba Begum", room: "Room 201" },
  { classId: "6", name: "Class 6", sections: ["A", "B"], totalStudents: 148, classTeacher: "Mr. Monirul Islam", room: "Room 202" },
  { classId: "7", name: "Class 7", sections: ["A", "B"], totalStudents: 145, classTeacher: "Mr. Jahangir Alam", room: "Room 203" },
  { classId: "8", name: "Class 8", sections: ["A", "B"], totalStudents: 152, classTeacher: "Ms. Rumana Parvin", room: "Room 204" },
  { classId: "9", name: "Class 9", sections: ["A", "B"], totalStudents: 145, classTeacher: "Mr. Shafiqul Alam", room: "Room 301" },
  { classId: "10", name: "Class 10", sections: ["A", "B"], totalStudents: 150, classTeacher: "Mr. Farhan Hossain", room: "Room 302" }
];

const SEED_TEACHERS = [
  { id: "T-01", name: "Farhan Hossain", designation: "Senior Teacher (Mathematics & Physics)", classTeacher: "Class 10 - Section A", email: "farhan.hossain@bornomala.edu.bd", phone: "+880 1711-001122", experience: "12 Years", qualification: "M.Sc in Applied Mathematics, DU", status: "Active", avatarBg: "#4f46e5", salary: 52000 },
  { id: "T-02", name: "Nazneen Akter", designation: "Assistant Headmistress (English)", classTeacher: "Class 10 - Section B", email: "nazneen.akter@bornomala.edu.bd", phone: "+880 1811-002233", experience: "15 Years", qualification: "M.A in English Literature, JU", status: "Active", avatarBg: "#ec4899", salary: 58000 },
  { id: "T-03", name: "Shafiqul Alam", designation: "Senior Teacher (Chemistry & Science)", classTeacher: "Class 9 - Section A & B", email: "shafiqul.alam@bornomala.edu.bd", phone: "+880 1911-003344", experience: "10 Years", qualification: "M.Sc in Chemistry, RU", status: "Active", avatarBg: "#10b981", salary: 50000 },
  { id: "T-04", name: "Rumana Parvin", designation: "Senior Teacher (Bangla & Literature)", classTeacher: "Class 8 - Section A", email: "rumana.parvin@bornomala.edu.bd", phone: "+880 1722-004455", experience: "8 Years", qualification: "M.A in Bengali Language & Lit, DU", status: "Active", avatarBg: "#f97316", salary: 46000 },
  { id: "T-05", name: "Jahangir Alam", designation: "Teacher (ICT & Computer Science)", classTeacher: "Class 7 - Section A", email: "jahangir.alam@bornomala.edu.bd", phone: "+880 1833-005566", experience: "7 Years", qualification: "B.Sc in CSE, BUET", status: "Active", avatarBg: "#06b6d4", salary: 48000 },
  { id: "T-06", name: "Monirul Islam", designation: "Teacher (Social Studies & History)", classTeacher: "Class 6 - Section A", email: "monirul.islam@bornomala.edu.bd", phone: "+880 1944-006677", experience: "6 Years", qualification: "M.S.S in Sociology, DU", status: "Active", avatarBg: "#8b5cf6", salary: 42000 },
  { id: "T-07", name: "Dilruba Begum", designation: "Primary Wing Coordinator", classTeacher: "Class 5 - Section A", email: "dilruba.begum@bornomala.edu.bd", phone: "+880 1755-007788", experience: "11 Years", qualification: "B.Ed, M.A in Education", status: "Active", avatarBg: "#eab308", salary: 49000 },
  { id: "T-08", name: "Farzana Yeasmin", designation: "Assistant Teacher (General Science)", classTeacher: "Class 4 - Section A", email: "farzana.yeasmin@bornomala.edu.bd", phone: "+880 1866-008899", experience: "5 Years", qualification: "B.Sc (Hons) in Botany, DU", status: "Active", avatarBg: "#14b8a6", salary: 38000 }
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
  { id: 1, title: "Annual Science, ICT & Robotics Fair 2026", date: "Oct 14, 2026", category: "Academic", priority: "High", author: "Principal Rahman", content: "All students from Class 6 to Class 10 are invited to submit science and robotics project proposals by October 28, 2026. Attractive trophies and certificates will be awarded." },
  { id: 2, title: "Half-Yearly Examination Routine & Guidelines Published", date: "Oct 12, 2026", category: "Examination", priority: "High", author: "Exam Controller", content: "The schedule for Half-Yearly Examinations 2026 has been published. Admit cards are available in the school portal for students with cleared tuition dues." },
  { id: 3, title: "Parent-Teacher Conference for Classes 8, 9 & 10", date: "Oct 10, 2026", category: "General", priority: "Medium", author: "Academic Coordinator", content: "A special progress review meeting will be held on Saturday, Oct 27 at 3:30 PM in the School Auditorium. Parents are requested to attend on time." },
  { id: 4, title: "Inter-School Football & Cricket Tournament Trials", date: "Oct 05, 2026", category: "Sports", priority: "Medium", author: "Physical Education Dept", content: "Selection trials for the school cricket and football teams will commence from Monday at 4:00 PM on the school playground." },
  { id: 5, title: "Winter Uniform Enforcement Notice", date: "Sep 28, 2026", category: "Notice", priority: "Low", author: "Administration", content: "From November 01, 2026, students must wear the designated navy blue blazer with school crest and official necktie." }
];

async function seedDatabase() {
  const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bornomala_school_db';
  console.log(`Connecting to MongoDB at: ${connStr}...`);
  
  try {
    await mongoose.connect(connStr, { serverSelectionTimeoutMS: 5000 });
    console.log('[MongoDB Connected Successfully]');

    console.log('Clearing existing collections...');
    await User.deleteMany({});
    await Student.deleteMany({});
    await Teacher.deleteMany({});
    await AcademicClass.deleteMany({});
    await FeeInvoice.deleteMany({});
    await Payment.deleteMany({});
    await Notice.deleteMany({});
    await AdmissionApplication.deleteMany({});

    console.log('Seeding Users with hashed passwords...');
    for (const u of SEED_USERS) {
      const user = new User(u);
      await user.save();
    }
    console.log(`✓ Seeded ${SEED_USERS.length} user accounts (Admin, Accountant, Teacher, Student, Parent)`);

    console.log('Seeding Classes...');
    await AcademicClass.insertMany(SEED_CLASSES);
    console.log(`✓ Seeded ${SEED_CLASSES.length} academic classes`);

    console.log('Seeding Teachers...');
    await Teacher.insertMany(SEED_TEACHERS);
    console.log(`✓ Seeded ${SEED_TEACHERS.length} teachers`);

    console.log('Seeding Students...');
    await Student.insertMany(SEED_STUDENTS);
    console.log(`✓ Seeded ${SEED_STUDENTS.length} student records`);

    console.log('Seeding Invoices & Payments...');
    await FeeInvoice.insertMany(SEED_INVOICES);
    await Payment.insertMany(SEED_PAYMENTS);
    console.log(`✓ Seeded fee invoices and payment receipts`);

    console.log('Seeding Notices...');
    await Notice.insertMany(SEED_NOTICES);
    console.log(`✓ Seeded ${SEED_NOTICES.length} official school notices`);

    console.log('\n======================================================');
    console.log('✨ [SUCCESS] Bornomala Ideal School database fully seeded!');
    console.log('======================================================');
    process.exit(0);
  } catch (err) {
    console.error('[Seeding Error]:', err.message);
    process.exit(1);
  }
}

seedDatabase();