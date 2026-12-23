/**
 * Bornomala Ideal School - Next.js Unified API Client
 * Connects to the Render production backend (https://school-management-system-fi95.onrender.com/api/v1).
 * Features automatic fallback to local seed data for seamless offline/development mode.
 */

import { getAuthToken } from './authSession';

const RENDER_API_URL = 'https://school-management-system-fi95.onrender.com/api/v1';

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  return RENDER_API_URL;
}

/* ═══════════════════════════════════════════════════════════════
   SEED FALLBACK DATA (matches MongoDB seed records)
   ═══════════════════════════════════════════════════════════════ */

export const INITIAL_STUDENTS = [
  {
    id: "BIS-2026-001", name: "Rahim Ahmed", class: "10", section: "A", roll: "01",
    gender: "Male", dob: "2009-04-12", bloodGroup: "B+", classTeacher: "Mr. Farhan Hossain",
    email: "rahim.ahmed@student.bornomala.edu.bd", phone: "+880 1711-234567",
    address: "House 42, Road 7/A, Dhanmondi, Dhaka", avatarColor: "#4f46e5", avatarInitial: "RA",
    attendance: 96.5, feeStatus: "paid",
    guardian: { name: "Md. Kamal Ahmed", relation: "Father", phone: "+880 1711-987654", email: "kamal.ahmed@gmail.com", occupation: "Deputy Director, Bangladesh Bank" },
    attendanceMonthly: [
      { month: "January", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
      { month: "February", present: 21, absent: 0, late: 1, total: 22, rate: 95.5 },
      { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
      { month: "April", present: 20, absent: 0, late: 1, total: 21, rate: 95.2 },
      { month: "May", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
      { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
      { month: "July", present: 23, absent: 0, late: 1, total: 24, rate: 95.8 },
      { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
      { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
      { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
    ],
    marks: [
      { subject: "Bangla", examType: "Half-Yearly", marks: 88, total: 100, percentage: 88, grade: "A+" },
      { subject: "English", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92, grade: "A+" },
      { subject: "Mathematics", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96, grade: "A+" },
      { subject: "Higher Mathematics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94, grade: "A+" },
      { subject: "Physics", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90, grade: "A+" },
      { subject: "Chemistry", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86, grade: "A+" },
      { subject: "Biology", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89, grade: "A+" },
      { subject: "ICT", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98, grade: "A+" },
      { subject: "Religion & Moral Ed.", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94, grade: "A+" }
    ]
  },
  {
    id: "BIS-2026-002", name: "Fatima Zahra", class: "10", section: "A", roll: "02",
    gender: "Female", dob: "2009-08-19", bloodGroup: "O+", classTeacher: "Mr. Farhan Hossain",
    email: "fatima.zahra@student.bornomala.edu.bd", phone: "+880 1819-345678",
    address: "Flat 4B, Green Park Apt, Kalabagan, Dhaka", avatarColor: "#ec4899", avatarInitial: "FZ",
    attendance: 98.2, feeStatus: "paid",
    guardian: { name: "Dr. Tariqul Islam", relation: "Father", phone: "+880 1819-112233", email: "tariq.islam@med.du.ac.bd", occupation: "Professor of Medicine, DMC" },
    marks: [
      { subject: "Bangla", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94, grade: "A+" },
      { subject: "English", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95, grade: "A+" },
      { subject: "Mathematics", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98, grade: "A+" },
      { subject: "Physics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94, grade: "A+" },
      { subject: "Chemistry", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92, grade: "A+" },
      { subject: "ICT", examType: "Half-Yearly", marks: 99, total: 100, percentage: 99, grade: "A+" }
    ]
  },
  {
    id: "BIS-2026-003", name: "Tanvir Hasan", class: "10", section: "B", roll: "03",
    gender: "Male", dob: "2009-11-05", bloodGroup: "A+", classTeacher: "Ms. Nazneen Akter",
    email: "tanvir.hasan@student.bornomala.edu.bd", phone: "+880 1722-456789",
    address: "House 18, Road 3, Mohammadpur, Dhaka", avatarColor: "#0ea5e9", avatarInitial: "TH",
    attendance: 88.5, feeStatus: "pending",
    guardian: { name: "Alhaj Anisur Rahman", relation: "Father", phone: "+880 1722-654321", email: "anisur.traders@gmail.com", occupation: "Business Owner" },
    marks: [
      { subject: "Bangla", examType: "Half-Yearly", marks: 76, total: 100, percentage: 76, grade: "A" },
      { subject: "English", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82, grade: "A+" },
      { subject: "Mathematics", examType: "Half-Yearly", marks: 74, total: 100, percentage: 74, grade: "A" },
      { subject: "Physics", examType: "Half-Yearly", marks: 70, total: 100, percentage: 70, grade: "A" },
      { subject: "Chemistry", examType: "Half-Yearly", marks: 68, total: 100, percentage: 68, grade: "A-" },
      { subject: "ICT", examType: "Half-Yearly", marks: 85, total: 100, percentage: 85, grade: "A+" }
    ]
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
    guardian: { name: "Engr. Fayyaz Morshed", relation: "Father", phone: "+880 1515-112244", email: "fayyaz.morshed@desco.org.bd" }
  },
  {
    id: "BIS-2026-006", name: "Kazi Nabil", class: "9", section: "B", roll: "06",
    gender: "Male", dob: "2010-09-17", bloodGroup: "O-", classTeacher: "Mr. Shafiqul Alam",
    email: "kazi.nabil@student.bornomala.edu.bd", phone: "+880 1616-789012",
    address: "22 Central Road, Hatirpool, Dhaka", avatarColor: "#f97316", avatarInitial: "KN",
    attendance: 79.5, feeStatus: "overdue",
    guardian: { name: "Kazi Moniruzzaman", relation: "Father", phone: "+880 1616-554433", email: "monir.kazi@yahoo.com" }
  },
  {
    id: "BIS-2026-007", name: "Tahsina Akter", class: "8", section: "A", roll: "01",
    gender: "Female", dob: "2011-03-08", bloodGroup: "A-", classTeacher: "Ms. Rumana Parvin",
    email: "tahsina.akter@student.bornomala.edu.bd", phone: "+880 1733-890123",
    address: "Block D, Bashundhara R/A, Dhaka", avatarColor: "#06b6d4", avatarInitial: "TA",
    attendance: 97.4, feeStatus: "paid",
    guardian: { name: "Abu Taleb Mia", relation: "Father", phone: "+880 1733-445566", email: "abu.taleb@corporate.com" }
  },
  {
    id: "BIS-2026-009", name: "Raihan Kabir", class: "7", section: "A", roll: "01",
    gender: "Male", dob: "2012-01-15", bloodGroup: "O+", classTeacher: "Mr. Jahangir Alam",
    email: "raihan.kabir@student.bornomala.edu.bd", phone: "+880 1955-012345",
    address: "House 12, Road 4, Banani, Dhaka", avatarColor: "#3b82f6", avatarInitial: "RK",
    attendance: 96.0, feeStatus: "paid",
    guardian: { name: "Md. Kabir Hossain", relation: "Father", phone: "+880 1955-778899", email: "kabir.hossain@bankasia.com" }
  },
  {
    id: "BIS-2026-024", name: "Tasnim Zerin", class: "4", section: "B", roll: "07",
    gender: "Female", dob: "2015-08-03", bloodGroup: "O+", classTeacher: "Ms. Farzana Yeasmin",
    email: "tasnim.zerin@student.bornomala.edu.bd", phone: "+880 1822-567890",
    address: "House 42, Road 7/A, Dhanmondi, Dhaka", avatarColor: "#f59e0b", avatarInitial: "TZ",
    attendance: 91.2, feeStatus: "pending",
    guardian: { name: "Md. Kamal Ahmed", relation: "Father", phone: "+880 1711-987654", email: "kamal.ahmed@gmail.com", occupation: "Deputy Director, Bangladesh Bank" },
    attendanceMonthly: [
      { month: "July", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
      { month: "August", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
      { month: "September", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
      { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
    ],
    marks: [
      { subject: "Bangla", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84, grade: "A+" },
      { subject: "English", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82, grade: "A+" },
      { subject: "Mathematics", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86, grade: "A+" },
      { subject: "Science", examType: "Half-Yearly", marks: 85, total: 100, percentage: 85, grade: "A+" }
    ]
  }
];

export const INITIAL_TEACHERS = [
  { id: "T-01", name: "Farhan Hossain", designation: "Senior Teacher (Mathematics & Physics)", classTeacher: "Class 10 - Section A", email: "farhan.hossain@bornomala.edu.bd", phone: "+880 1711-001122", experience: "12 Years", qualification: "M.Sc in Applied Mathematics, DU", status: "Active", avatarBg: "#4f46e5", salary: 52000, joiningDate: "2014-01-15", subjects: ["Mathematics", "Higher Mathematics", "Physics"] },
  { id: "T-02", name: "Nazneen Akter", designation: "Assistant Headmistress (English)", classTeacher: "Class 10 - Section B", email: "nazneen.akter@bornomala.edu.bd", phone: "+880 1811-002233", experience: "15 Years", qualification: "M.A in English Literature, JU", status: "Active", avatarBg: "#ec4899", salary: 58000, joiningDate: "2011-06-01", subjects: ["English"] },
  { id: "T-03", name: "Shafiqul Alam", designation: "Senior Teacher (Chemistry & Science)", classTeacher: "Class 9 - Section A & B", email: "shafiqul.alam@bornomala.edu.bd", phone: "+880 1911-003344", experience: "10 Years", qualification: "M.Sc in Chemistry, RU", status: "Active", avatarBg: "#10b981", salary: 50000, joiningDate: "2016-02-20", subjects: ["Chemistry", "General Science"] },
  { id: "T-04", name: "Rumana Parvin", designation: "Senior Teacher (Bangla & Literature)", classTeacher: "Class 8 - Section A", email: "rumana.parvin@bornomala.edu.bd", phone: "+880 1722-004455", experience: "8 Years", qualification: "M.A in Bengali Language & Lit, DU", status: "Active", avatarBg: "#f97316", salary: 46000, joiningDate: "2018-07-01", subjects: ["Bangla"] },
  { id: "T-05", name: "Jahangir Alam", designation: "Teacher (ICT & Computer Science)", classTeacher: "Class 7 - Section A", email: "jahangir.alam@bornomala.edu.bd", phone: "+880 1833-005566", experience: "7 Years", qualification: "B.Sc in CSE, BUET", status: "Active", avatarBg: "#06b6d4", salary: 48000, joiningDate: "2019-01-10", subjects: ["ICT"] },
  { id: "T-06", name: "Monirul Islam", designation: "Teacher (Social Studies & History)", classTeacher: "Class 6 - Section A", email: "monirul.islam@bornomala.edu.bd", phone: "+880 1944-006677", experience: "6 Years", qualification: "M.S.S in Sociology, DU", status: "Active", avatarBg: "#8b5cf6", salary: 42000, joiningDate: "2020-01-15", subjects: ["Social Studies", "Bangladesh & Global Studies"] },
  { id: "T-07", name: "Dilruba Begum", designation: "Primary Wing Coordinator", classTeacher: "Class 5 - Section A", email: "dilruba.begum@bornomala.edu.bd", phone: "+880 1755-007788", experience: "11 Years", qualification: "B.Ed, M.A in Education", status: "Active", avatarBg: "#eab308", salary: 49000, joiningDate: "2015-03-01", subjects: ["All Primary Subjects"] },
  { id: "T-08", name: "Farzana Yeasmin", designation: "Assistant Teacher (General Science)", classTeacher: "Class 4 - Section A", email: "farzana.yeasmin@bornomala.edu.bd", phone: "+880 1866-008899", experience: "5 Years", qualification: "B.Sc (Hons) in Botany, DU", status: "Active", avatarBg: "#14b8a6", salary: 38000, joiningDate: "2021-06-15", subjects: ["Science", "Environment Studies"] }
];

export const INITIAL_STAFF = [
  { id: "S-01", name: "Mr. Akram Khan", type: "Staff", designation: "Chief Accountant", department: "Finance & Accounts", email: "accounts@bornomala.edu.bd", phone: "+880 1711-889900", experience: "9 Years", qualification: "M.Com in Accounting, DU", status: "Active", avatarBg: "#0d9488", salary: 45000, joiningDate: "2017-03-01" },
  { id: "S-02", name: "Md. Rafiqul Islam", type: "Staff", designation: "Senior Office Administrator", department: "Administration", email: "office@bornomala.edu.bd", phone: "+880 1811-776655", experience: "11 Years", qualification: "MBA in Management, JU", status: "Active", avatarBg: "#6366f1", salary: 40000, joiningDate: "2015-08-10" },
  { id: "S-03", name: "Ms. Taslima Khatun", type: "Staff", designation: "Head Librarian", department: "Central Library", email: "library@bornomala.edu.bd", phone: "+880 1911-554433", experience: "7 Years", qualification: "M.A in Information Science, DU", status: "Active", avatarBg: "#d97706", salary: 34000, joiningDate: "2019-02-01" },
  { id: "S-04", name: "Md. Tariqul Haque", type: "Staff", designation: "Science & ICT Lab Assistant", department: "Laboratories", email: "lab@bornomala.edu.bd", phone: "+880 1722-332211", experience: "5 Years", qualification: "B.Sc in Physics, NU", status: "Active", avatarBg: "#0284c7", salary: 28000, joiningDate: "2021-04-15" }
];

export function getClassDisplayName(classes: any[], classIdOrName: string | number | undefined | null): string {
  const raw = String(classIdOrName ?? '').trim();
  if (!raw) return '';
  const found = (classes || []).find(
    c => String(c.classId) === raw || String(c.name || '').toLowerCase() === raw.toLowerCase()
  );
  if (found?.name) return String(found.name);
  return /^class\s+/i.test(raw) ? raw : `Class ${raw}`;
}

export const INITIAL_CLASSES = [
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

export const INITIAL_INVOICES = [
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

export const INITIAL_PAYMENTS = [
  {
    receiptNo: "REC-2026-9810", securityCode: "48291037", invoiceId: "INV-2026-1001", studentId: "BIS-2026-001",
    studentName: "Rahim Ahmed", class: "Class 10", roll: "01", amount: 4800,
    method: "bKash", trxId: "BK9X841A7M", date: "Oct 15, 2026, 11:24 AM", paymentDateIso: "2026-10-15", academicYear: "2026",
    paidMonths: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October"],
    paidExams: ["First Term Exam", "Half-Yearly Exam"],
    receivedBy: "Mr. Akram Khan (Chief Accountant)", status: "Confirmed"
  },
  {
    receiptNo: "REC-2026-9809", securityCode: "73910482", invoiceId: "INV-2026-1004", studentId: "BIS-2026-024",
    studentName: "Tasnim Zerin", class: "Class 4", roll: "07", amount: 2600,
    method: "Nagad", trxId: "NG88721BC4", date: "Nov 12, 2026, 02:40 PM", paymentDateIso: "2026-11-12", academicYear: "2026",
    paidMonths: ["January", "February"],
    paidExams: ["First Term Exam"],
    receivedBy: "Mr. Akram Khan (Chief Accountant)", status: "Confirmed"
  },
  {
    receiptNo: "REC-2026-9808", securityCode: "19482753", invoiceId: "INV-2026-1003", studentId: "BIS-2026-006",
    studentName: "Kazi Nabil", class: "Class 9", roll: "06", amount: 2300,
    method: "Cash", trxId: "CASH-281009", date: "Dec 01, 2026, 10:15 AM", paymentDateIso: "2026-12-01", academicYear: "2026",
    paidMonths: ["January"],
    paidExams: [],
    receivedBy: "Mr. Akram Khan (Chief Accountant)", status: "Confirmed"
  }
];

export const INITIAL_NOTICES = [
  { id: 1, title: "Annual Science, ICT & Robotics Fair 2026", date: "Oct 14, 2026", category: "Academic", priority: "High", author: "Principal Rahman", targetAudience: "All", content: "All students from Class 6 to Class 10 are invited to submit science and robotics project proposals by October 28, 2026." },
  { id: 2, title: "Half-Yearly Examination Routine & Guidelines Published", date: "Oct 12, 2026", category: "Examination", priority: "High", author: "Exam Controller", targetAudience: "All", content: "The schedule for Half-Yearly Examinations 2026 has been published. Admit cards are available in the school portal for students with cleared tuition dues." },
  { id: 3, title: "Faculty Marks Submission & Moderation Meeting", date: "Oct 11, 2026", category: "Academic", priority: "High", author: "Principal Rahman", targetAudience: "Teachers", content: "All subject teachers and class teachers are requested to finalize Half-Yearly & CT marks entry before October 29 and attend the moderation review in the Faculty Room at 2:00 PM." },
  { id: 4, title: "Parent-Teacher Conference for Classes 8, 9 & 10", date: "Oct 10, 2026", category: "General", priority: "Medium", author: "Academic Coordinator", targetAudience: "All", content: "A special progress review meeting will be held on Saturday, Oct 27 at 3:30 PM in the School Auditorium." },
  { id: 5, title: "Inter-School Football & Cricket Tournament Trials", date: "Oct 05, 2026", category: "Sports", priority: "Medium", author: "Physical Education Dept", targetAudience: "Public", content: "Selection trials for the school cricket and football teams will commence from Monday at 4:00 PM." },
  { id: 6, title: "Winter Uniform Enforcement Notice", date: "Sep 28, 2026", category: "Notice", priority: "Low", author: "Administration", targetAudience: "All", content: "From November 01, 2026, students must wear the designated navy blue blazer with school crest." }
];

export const INITIAL_ADMISSIONS = [
  { appId: "ADM-2026-081", studentName: "Samiul Haque", applyingClass: "Class 6", gender: "Male", guardianName: "Enamul Haque", phone: "+880 1819-334455", date: "2026-10-14", status: "Pending Verification" },
  { appId: "ADM-2026-082", studentName: "Mariam Akter", applyingClass: "Class 1", gender: "Female", guardianName: "Jashim Uddin", phone: "+880 1912-778899", date: "2026-10-15", status: "Approved" },
  { appId: "ADM-2026-083", studentName: "Ayman Sadiq", applyingClass: "Class 9", gender: "Male", guardianName: "Dr. Rafiqul Islam", phone: "+880 1715-112233", date: "2026-10-15", status: "Under Review" }
];

export const INITIAL_HOMEWORK = [
  { id: "HW-001", title: "Chapter 7: Trigonometry Practice Problems", description: "Solve exercises 7.1 to 7.5 from NCTB Mathematics textbook", subject: "Mathematics", class: "10", section: "A", teacherId: "T-01", teacherName: "Mr. Farhan Hossain", dueDate: "2026-10-25", status: "Active", submissions: [] },
  { id: "HW-002", title: "Essay: Climate Change Impact on Bangladesh", description: "Write a 500-word essay on the effects of climate change on Bangladesh's agriculture", subject: "English", class: "10", section: "A", teacherId: "T-02", teacherName: "Ms. Nazneen Akter", dueDate: "2026-10-28", status: "Active", submissions: [] },
  { id: "HW-003", title: "Lab Report: Acid-Base Titration", description: "Complete the lab report for today's titration experiment", subject: "Chemistry", class: "10", section: "A", teacherId: "T-03", teacherName: "Mr. Shafiqul Alam", dueDate: "2026-10-22", status: "Active", submissions: [] }
];

export const INITIAL_FEE_STRUCTURES = [
  { key: "class-1", classId: "1", classGroup: "Class 1", tuition: 1200, customFees: [{ id: "cf-comp-1", name: "Computer Fee", amount: 200 }], exam: 400, transport: 0, computer: 200, lab: 0, other: 0, total: 1400, order: 1 },
  { key: "class-2", classId: "2", classGroup: "Class 2", tuition: 1300, customFees: [{ id: "cf-comp-2", name: "Computer Fee", amount: 200 }], exam: 400, transport: 0, computer: 200, lab: 0, other: 0, total: 1500, order: 2 },
  { key: "class-3", classId: "3", classGroup: "Class 3", tuition: 1400, customFees: [{ id: "cf-comp-3", name: "Computer Fee", amount: 250 }], exam: 450, transport: 0, computer: 250, lab: 0, other: 0, total: 1650, order: 3 },
  { key: "class-4", classId: "4", classGroup: "Class 4", tuition: 1500, customFees: [{ id: "cf-comp-4", name: "Computer Fee", amount: 300 }], exam: 500, transport: 0, computer: 300, lab: 0, other: 0, total: 1800, order: 4 },
  { key: "class-5", classId: "5", classGroup: "Class 5", tuition: 1600, customFees: [{ id: "cf-comp-5", name: "Computer Fee", amount: 300 }], exam: 500, transport: 0, computer: 300, lab: 0, other: 0, total: 1900, order: 5 },
  { key: "class-6", classId: "6", classGroup: "Class 6", tuition: 1800, customFees: [{ id: "cf-comp-6", name: "Computer Fee", amount: 400 }], exam: 600, transport: 0, computer: 400, lab: 0, other: 0, total: 2200, order: 6 },
  { key: "class-7", classId: "7", classGroup: "Class 7", tuition: 1900, customFees: [{ id: "cf-comp-7", name: "Computer Fee", amount: 400 }], exam: 600, transport: 0, computer: 400, lab: 0, other: 0, total: 2300, order: 7 },
  { key: "class-8", classId: "8", classGroup: "Class 8", tuition: 2000, customFees: [{ id: "cf-comp-8", name: "Computer Fee", amount: 400 }], exam: 650, transport: 0, computer: 400, lab: 0, other: 0, total: 2400, order: 8 },
  { key: "class-9", classId: "9", classGroup: "Class 9", tuition: 2300, customFees: [{ id: "cf-lab-9", name: "Lab Fee", amount: 500 }], exam: 800, transport: 0, computer: 0, lab: 500, other: 0, total: 2800, order: 9 },
  { key: "class-10", classId: "10", classGroup: "Class 10", tuition: 2500, customFees: [{ id: "cf-lab-10", name: "Lab Fee", amount: 500 }], exam: 800, transport: 0, computer: 0, lab: 500, other: 0, total: 3000, order: 10 }
];

export const INITIAL_EXAM_FEES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((clsNum, idx) => {
  const halfAmt = clsNum <= 2 ? 400 : clsNum <= 5 ? 500 : clsNum <= 8 ? 650 : 800;
  const annAmt = halfAmt + 100;
  return [
    {
      id: `EXMF-${clsNum}-HY`,
      classId: String(clsNum),
      className: `Class ${clsNum}`,
      examType: "Half Yearly",
      examName: "Half Yearly",
      amount: halfAmt,
      order: idx * 2 + 1,
      academicYear: "2026",
      isActive: true
    },
    {
      id: `EXMF-${clsNum}-AN`,
      classId: String(clsNum),
      className: `Class ${clsNum}`,
      examType: "Annual",
      examName: "Annual",
      amount: annAmt,
      order: idx * 2 + 2,
      academicYear: "2026",
      isActive: true
    }
  ];
});

export const INITIAL_URGENT_NOTICES = [
  { id: "URG-1", text: "শিক্ষাবর্ষ ২০২৬-২০২৭-এর ১ম থেকে ১০ম শ্রেণিতে অনলাইন ভর্তি কার্যক্রম পুরোদমে চলমান রয়েছে।", isActive: true, createdBy: "Administration" },
  { id: "URG-2", text: "অর্ধ-বার্ষিক পরীক্ষা ২০২৬ এর সংশোধিত সময়সূচি ও প্রবেশপত্র ডাউনলোডের বিজ্ঞপ্তি প্রকাশ।", isActive: true, createdBy: "Administration" },
  { id: "URG-3", text: "শিক্ষার্থীদের মেধা বিকাশ ও রোবোটিক্স ক্লাবের নতুন সেশনের রেজিস্ট্রেশন শুরু আগামী রবিবার থেকে।", isActive: true, createdBy: "Administration" },
  { id: "URG-4", text: "শিক্ষার্থীদের বকেয়া বেতন ও সেশন ফি অনলাইনে বা হিসাব বিভাগে পরিশোধের আহ্বান জানানো হলো।", isActive: true, createdBy: "Administration" }
];

export interface RoutineSlot {
  subject: string;
  teacher: string;
}

export interface RoutinePeriod {
  period: number;
  time: string;
  sat: RoutineSlot;
  sun: RoutineSlot;
  mon: RoutineSlot;
  tue: RoutineSlot;
  wed: RoutineSlot;
  thu: RoutineSlot;
}

export const INITIAL_EXAMS = [
  { id: "EXM-2026-01", examName: "Half-Yearly Examination", className: "Class 10", section: "All", subject: "Bangla 1st Paper", date: "2026-10-18", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Rumana Parvin", syllabus: "Chapters 1-6 (Prose & Poetry)", status: "Upcoming" },
  { id: "EXM-2026-02", examName: "Half-Yearly Examination", className: "Class 10", section: "All", subject: "English 1st Paper", date: "2026-10-20", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Nazneen Akter", syllabus: "Seen & Unseen Comprehension, Essay", status: "Upcoming" },
  { id: "EXM-2026-03", examName: "Half-Yearly Examination", className: "Class 10", section: "All", subject: "Mathematics", date: "2026-10-22", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Farhan Hossain", syllabus: "Chapters 1-8 (Algebra, Geometry, Trigonometry)", status: "Upcoming" },
  { id: "EXM-2026-04", examName: "Half-Yearly Examination", className: "Class 10", section: "All", subject: "Physics", date: "2026-10-24", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Shafiqul Alam", syllabus: "Chapters 1-6 (Motion, Force, Work & Energy, Optics)", status: "Upcoming" },
  { id: "EXM-2026-05", examName: "Half-Yearly Examination", className: "Class 10", section: "All", subject: "Chemistry", date: "2026-10-26", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Shafiqul Alam", syllabus: "Chapters 1-5 (Matter, Periodic Table, Chemical Bonding)", status: "Upcoming" },
  { id: "EXM-2026-06", examName: "Half-Yearly Examination", className: "Class 9", section: "A", subject: "English", date: "2026-10-21", time: "10:00 AM - 01:00 PM", room: "Exam Hall 2 (Room 301)", totalMarks: 100, passMarks: 40, invigilator: "Nazneen Akter", syllabus: "Grammar, Essay Writing, Seen & Unseen Comprehension", status: "Upcoming" },
  { id: "EXM-2026-07", examName: "Half-Yearly Examination", className: "Class 9", section: "B", subject: "Mathematics", date: "2026-10-23", time: "10:00 AM - 01:00 PM", room: "Exam Hall 2 (Room 301)", totalMarks: 100, passMarks: 40, invigilator: "Farhan Hossain", syllabus: "Sets, Algebraic Expressions, Geometry", status: "Upcoming" },
  { id: "EXM-2026-08", examName: "1st Class Test", className: "Class 10", section: "All", subject: "Mathematics", date: "2026-03-15", time: "09:30 AM - 10:15 AM", room: "Main Examination Block", totalMarks: 20, passMarks: 7, invigilator: "Farhan Hossain", syllabus: "Chapters 1-2", status: "Published" },
  { id: "EXM-2026-09", examName: "2nd Class Test", className: "Class 8", section: "B", subject: "Mathematics", date: "2026-09-10", time: "09:00 AM - 09:45 AM", room: "Room 204", totalMarks: 20, passMarks: 7, invigilator: "Jahangir Alam", syllabus: "Algebraic Expressions & Factorization", status: "Published" },
  { id: "EXM-2026-10", examName: "Half-Yearly Examination", className: "Class 8", section: "All", subject: "Bangla & English", date: "2026-10-19", time: "09:30 AM - 12:30 PM", room: "Room 204", totalMarks: 100, passMarks: 40, invigilator: "Rumana Parvin", syllabus: "First Half Syllabus", status: "Upcoming" },
  { id: "EXM-2026-11", examName: "Half-Yearly Examination", className: "Class 7", section: "All", subject: "ICT & Mathematics", date: "2026-10-20", time: "09:30 AM - 12:30 PM", room: "Room 203", totalMarks: 100, passMarks: 40, invigilator: "Jahangir Alam", syllabus: "Chapters 1-4", status: "Upcoming" },
  { id: "EXM-2026-12", examName: "Half-Yearly Examination", className: "Class 6", section: "All", subject: "Bangladesh & Global Studies", date: "2026-10-21", time: "09:30 AM - 12:30 PM", room: "Room 202", totalMarks: 100, passMarks: 40, invigilator: "Monirul Islam", syllabus: "Chapters 1-5", status: "Upcoming" },
  { id: "EXM-2026-13", examName: "Half-Yearly Examination", className: "Class 5", section: "All", subject: "Mathematics & Science", date: "2026-10-22", time: "09:30 AM - 12:00 PM", room: "Room 201", totalMarks: 100, passMarks: 40, invigilator: "Dilruba Begum", syllabus: "Chapters 1-6", status: "Upcoming" },
  { id: "EXM-2026-14", examName: "Half-Yearly Examination", className: "Class 4", section: "All", subject: "General Science", date: "2026-10-23", time: "09:30 AM - 12:00 PM", room: "Room 104", totalMarks: 100, passMarks: 40, invigilator: "Farzana Yeasmin", syllabus: "Chapters 1-5", status: "Upcoming" },
  { id: "EXM-2026-15", examName: "Half-Yearly Examination", className: "Class 3", section: "All", subject: "English & Bangla", date: "2026-10-20", time: "09:30 AM - 11:30 AM", room: "Room 103", totalMarks: 100, passMarks: 40, invigilator: "Ms. Shamsun Nahar", syllabus: "Half-Yearly Units 1-4", status: "Upcoming" },
  { id: "EXM-2026-16", examName: "Half-Yearly Examination", className: "Class 2", section: "All", subject: "Elementary Mathematics", date: "2026-10-19", time: "09:30 AM - 11:30 AM", room: "Room 102", totalMarks: 100, passMarks: 40, invigilator: "Ms. Yasmin Ara", syllabus: "Addition, Subtraction & Tables", status: "Upcoming" },
  { id: "EXM-2026-17", examName: "Half-Yearly Examination", className: "Class 1", section: "All", subject: "Bangla & Number Sense", date: "2026-10-18", time: "09:30 AM - 11:30 AM", room: "Room 101", totalMarks: 100, passMarks: 40, invigilator: "Ms. Shahana Sultana", syllabus: "First Term Rhymes & Counting", status: "Upcoming" },
  { id: "EXM-2026-18", examName: "Annual Examination", className: "Class 10", section: "All", subject: "Mathematics", date: "2026-11-24", time: "10:00 AM - 01:00 PM", room: "Exam Hall 1 (Room 302)", totalMarks: 100, passMarks: 40, invigilator: "Farhan Hossain", syllabus: "Full Annual Syllabus", status: "Upcoming" }
];

const CLASS_10_A_ROUTINE: RoutinePeriod[] = [
  { period: 1, time: "8:00 - 8:45", sat: { subject: "Bangla", teacher: "Rumana Parvin" }, sun: { subject: "Mathematics", teacher: "Farhan Hossain" }, mon: { subject: "English", teacher: "Nazneen Akter" }, tue: { subject: "Physics", teacher: "Farhan Hossain" }, wed: { subject: "Chemistry", teacher: "Shafiqul Alam" }, thu: { subject: "Higher Math", teacher: "Farhan Hossain" } },
  { period: 2, time: "8:45 - 9:30", sat: { subject: "English", teacher: "Nazneen Akter" }, sun: { subject: "Physics", teacher: "Farhan Hossain" }, mon: { subject: "Mathematics", teacher: "Farhan Hossain" }, tue: { subject: "Bangla", teacher: "Rumana Parvin" }, wed: { subject: "Biology", teacher: "Farzana Yeasmin" }, thu: { subject: "ICT", teacher: "Jahangir Alam" } },
  { period: 3, time: "9:30 - 10:15", sat: { subject: "Mathematics", teacher: "Farhan Hossain" }, sun: { subject: "Chemistry", teacher: "Shafiqul Alam" }, mon: { subject: "Physics", teacher: "Farhan Hossain" }, tue: { subject: "Higher Math", teacher: "Farhan Hossain" }, wed: { subject: "English", teacher: "Nazneen Akter" }, thu: { subject: "Bangla", teacher: "Rumana Parvin" } },
  { period: 4, time: "10:30 - 11:15", sat: { subject: "Physics", teacher: "Farhan Hossain" }, sun: { subject: "English", teacher: "Nazneen Akter" }, mon: { subject: "Chemistry", teacher: "Shafiqul Alam" }, tue: { subject: "ICT", teacher: "Jahangir Alam" }, wed: { subject: "Mathematics", teacher: "Farhan Hossain" }, thu: { subject: "Religion", teacher: "Monirul Islam" } },
  { period: 5, time: "11:15 - 12:00", sat: { subject: "Chemistry", teacher: "Shafiqul Alam" }, sun: { subject: "Biology", teacher: "Farzana Yeasmin" }, mon: { subject: "Higher Math", teacher: "Farhan Hossain" }, tue: { subject: "English", teacher: "Nazneen Akter" }, wed: { subject: "Religion", teacher: "Monirul Islam" }, thu: { subject: "Physical Ed.", teacher: "Monirul Islam" } },
  { period: 6, time: "12:00 - 12:45", sat: { subject: "ICT", teacher: "Jahangir Alam" }, sun: { subject: "Higher Math", teacher: "Farhan Hossain" }, mon: { subject: "Biology", teacher: "Farzana Yeasmin" }, tue: { subject: "Religion", teacher: "Monirul Islam" }, wed: { subject: "Bangla", teacher: "Rumana Parvin" }, thu: { subject: "English", teacher: "Nazneen Akter" } },
  { period: 7, time: "12:45 - 1:30", sat: { subject: "Religion", teacher: "Monirul Islam" }, sun: { subject: "Bangla", teacher: "Rumana Parvin" }, mon: { subject: "ICT", teacher: "Jahangir Alam" }, tue: { subject: "Chemistry", teacher: "Shafiqul Alam" }, wed: { subject: "Physical Ed.", teacher: "Monirul Islam" }, thu: { subject: "Mathematics", teacher: "Farhan Hossain" } }
];

const SECONDARY_SLOTS: RoutineSlot[] = [
  { subject: "Bangla", teacher: "Rumana Parvin" },
  { subject: "English", teacher: "Nazneen Akter" },
  { subject: "Mathematics", teacher: "Farhan Hossain" },
  { subject: "Physics", teacher: "Farhan Hossain" },
  { subject: "Chemistry", teacher: "Shafiqul Alam" },
  { subject: "Biology", teacher: "Farzana Yeasmin" },
  { subject: "ICT", teacher: "Jahangir Alam" },
  { subject: "Higher Math", teacher: "Farhan Hossain" },
  { subject: "Religion", teacher: "Monirul Islam" },
  { subject: "BGS", teacher: "Monirul Islam" }
];

const JUNIOR_SLOTS: RoutineSlot[] = [
  { subject: "Bangla", teacher: "Rumana Parvin" },
  { subject: "English", teacher: "Nazneen Akter" },
  { subject: "Mathematics", teacher: "Farhan Hossain" },
  { subject: "General Science", teacher: "Shafiqul Alam" },
  { subject: "ICT", teacher: "Jahangir Alam" },
  { subject: "Bangladesh & Global St.", teacher: "Monirul Islam" },
  { subject: "Religion & Moral Ed.", teacher: "Monirul Islam" },
  { subject: "Physical Ed.", teacher: "Monirul Islam" }
];

const PRIMARY_SLOTS: RoutineSlot[] = [
  { subject: "Bangla", teacher: "Ms. Shahana Sultana" },
  { subject: "English", teacher: "Ms. Yasmin Ara" },
  { subject: "Elementary Math", teacher: "Dilruba Begum" },
  { subject: "General Science", teacher: "Farzana Yeasmin" },
  { subject: "Social Studies", teacher: "Ms. Shamsun Nahar" },
  { subject: "Religion & Moral Ed.", teacher: "Dilruba Begum" },
  { subject: "Drawing & Art", teacher: "Ms. Shahana Sultana" }
];

const PERIOD_TIMES = [
  "8:00 - 8:45",
  "8:45 - 9:30",
  "9:30 - 10:15",
  "10:30 - 11:15",
  "11:15 - 12:00",
  "12:00 - 12:45",
  "12:45 - 1:30"
];

/** Builds a balanced Sat-Thu class routine tailored by class level and section offset. */
export function buildDefaultRoutineForClass(classId: string | number, section: string = "A"): RoutinePeriod[] {
  const numClass = parseInt(String(classId), 10) || 1;
  const secUpper = String(section || "A").toUpperCase();
  if (numClass === 10 && secUpper === "A") return CLASS_10_A_ROUTINE;

  const pool = numClass >= 9 ? SECONDARY_SLOTS : numClass >= 6 ? JUNIOR_SLOTS : PRIMARY_SLOTS;
  const totalPeriods = numClass >= 9 ? 7 : numClass >= 6 ? 6 : 5;
  const secOffset = Math.max(0, secUpper.charCodeAt(0) - 65);
  const pick = (offset: number): RoutineSlot => ({ ...pool[(offset + numClass + secOffset) % pool.length] });

  return Array.from({ length: totalPeriods }, (_, idx) => ({
    period: idx + 1,
    time: PERIOD_TIMES[idx],
    sat: pick(idx),
    sun: pick(idx + 2),
    mon: pick(idx + 4),
    tue: pick(idx + 1),
    wed: pick(idx + 3),
    thu: pick(idx + 5)
  }));
}

export const INITIAL_ROUTINE: Record<string, RoutinePeriod[]> = Object.fromEntries(
  INITIAL_CLASSES.flatMap(cls =>
    cls.sections.map(sec => [`${cls.classId}-${sec}`, buildDefaultRoutineForClass(cls.classId, sec)])
  )
);

export const INITIAL_EXPENSES = [
  {
    serialNo: 1, voucherNo: "EXP-2026-101", title: "Faculty Monthly Payroll (October)", category: "Teacher Salaries",
    amount: 520000, paymentMethod: "Bank", expenseDate: "2026-10-05", vendor: "Teaching Staff Payroll",
    notes: "Teacher Salaries — October Payroll", recordedBy: "Mr. Akram Khan", recordedByRole: "Accountant", status: "Verified"
  },
  {
    serialNo: 2, voucherNo: "EXP-2026-102", title: "Support & Admin Staff Payroll", category: "Staff Salaries",
    amount: 120000, paymentMethod: "Bank", expenseDate: "2026-10-05", vendor: "Support Staff Payroll",
    notes: "Staff Salaries — Office & Lab Staff", recordedBy: "Mr. Akram Khan", recordedByRole: "Accountant", status: "Verified"
  },
  {
    serialNo: 3, voucherNo: "EXP-2026-103", title: "DESCO Electricity, WASA & Internet", category: "Utilities",
    amount: 65000, paymentMethod: "bKash", expenseDate: "2026-10-10", vendor: "Utility Providers",
    notes: "Utilities — Campus Electricity & Internet", recordedBy: "Mr. Akram Khan", recordedByRole: "Accountant", status: "Verified"
  },
  {
    serialNo: 4, voucherNo: "EXP-2026-104", title: "Smart Classroom & Lab Equipment Servicing", category: "Maintenance",
    amount: 55000, paymentMethod: "Cash", expenseDate: "2026-11-12", vendor: "Dhaka Tech Care",
    notes: "Annual servicing & AC maintenance", recordedBy: "Mr. Akram Khan", recordedByRole: "Accountant", status: "Verified"
  },
  {
    serialNo: 5, voucherNo: "EXP-2026-105", title: "Science Fair & Annual Exam Events", category: "Events & Exam",
    amount: 60000, paymentMethod: "Cash", expenseDate: "2026-12-01", vendor: "Banglabazar Paper House",
    notes: "Events — Exam scripts & fair setup", recordedBy: "Mr. Akram Khan", recordedByRole: "Accountant", status: "Verified"
  }
];

export const INITIAL_SCHOOL_SETTINGS = {
  schoolName: "Bornomala Ideal School",
  bengaliName: "বর্ণমালা আইডিয়াল স্কুল",
  shomityName: "Bornomala Bohumukhi Shomobay Shomity",
  shomityNameBn: "বর্ণমালা বহুমুখী সমবায় সমিতি",
  eiin: "0",
  schoolCode: "0",
  academicYear: "2026",
  address: "Mehedibag, Gonjopara Road, Khagrachari Sadar, Khagrachari - 4400",
  campusAddressBn: "বর্ণমালা আইডিয়াল স্কুল, মেহেদীবাগ, গঞ্জপাড়া রোড, খাগড়াছড়ি সদর, খাগড়াছড়ি - ৪৪০০, বাংলাদেশ",
  officeHoursBn: "রবিবার থেকে বৃহস্পতিবার: সকাল ০৮:৩০ - বিকাল ০৩:৩০ (শুক্রবার ও সরকারি ছুটির দিন বন্ধ)",
  phone: "+880 2-9876543",
  emergencyPhone: "+880 1711-234567",
  accountsPhone: "+880 1819-876543",
  email: "info@bornomalaschool.edu.bd",
  tickerSpeed: 45,
  bkashNumber: "01819-876543",
  bkashPendingNumber: "",
  bkashRequestedBy: "",
  bkashRequestedAt: "",
  bkashRequestStatus: "none"
};

const ALL_DEFAULT_CLASS_IDS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
export const INITIAL_SUBJECTS = [
  { id: "SUB-BNG", name: "Bangla", code: "BNG-101", classIds: ALL_DEFAULT_CLASS_IDS, type: "Core", status: "Active" },
  { id: "SUB-ENG", name: "English", code: "ENG-102", classIds: ALL_DEFAULT_CLASS_IDS, type: "Core", status: "Active" },
  { id: "SUB-MATH", name: "Mathematics", code: "MATH-103", classIds: ALL_DEFAULT_CLASS_IDS, type: "Core", status: "Active" },
  { id: "SUB-SCI", name: "General Science", code: "SCI-104", classIds: ["1", "2", "3", "4", "5", "6", "7", "8"], type: "Core", status: "Active" },
  { id: "SUB-BGS", name: "Bangladesh & Global Studies", code: "BGS-105", classIds: ALL_DEFAULT_CLASS_IDS, type: "Core", status: "Active" },
  { id: "SUB-REL", name: "Religion & Moral Ed.", code: "REL-106", classIds: ALL_DEFAULT_CLASS_IDS, type: "Core", status: "Active" },
  { id: "SUB-ICT", name: "ICT", code: "ICT-107", classIds: ["6", "7", "8", "9", "10"], type: "Lab", status: "Active" },
  { id: "SUB-PHY", name: "Physics", code: "PHY-201", classIds: ["9", "10"], type: "Core", status: "Active" },
  { id: "SUB-CHEM", name: "Chemistry", code: "CHEM-202", classIds: ["9", "10"], type: "Core", status: "Active" },
  { id: "SUB-BIO", name: "Biology", code: "BIO-203", classIds: ["9", "10"], type: "Core", status: "Active" },
  { id: "SUB-HMATH", name: "Higher Mathematics", code: "HMATH-204", classIds: ["9", "10"], type: "Elective", status: "Active" }
];

export function getSubjectsForClass(subjectsList: any[], classIdOrName?: string | number | null): string[] {
  const pool = Array.isArray(subjectsList) && subjectsList.length > 0 ? subjectsList : INITIAL_SUBJECTS;
  const activePool = pool.filter(s => s && s.status !== 'Inactive' && s.name);
  const rawClass = String(classIdOrName || '').replace(/^Class\s+/i, '').trim();
  const matched = rawClass
    ? activePool.filter(s => Array.isArray(s.classIds) && s.classIds.map((c: any) => String(c)).includes(rawClass))
    : activePool;
  const source = matched.length > 0 ? matched : activePool;
  return Array.from(new Set(source.map(s => String(s.name).trim()))).sort((a, b) => a.localeCompare(b));
}

/* ═══════════════════════════════════════════════════════════════
   GENERIC API FETCHER WITH FALLBACK + STRICT SECURE MUTATION HELPER
   ═══════════════════════════════════════════════════════════════ */

async function apiFetch<T>(endpoint: string, fallbackData: T, options?: RequestInit): Promise<T> {
  try {
    const token = getAuthToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options?.headers as Record<string, string> }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data !== undefined ? json.data : json;
  } catch {
    return fallbackData;
  }
}

export async function apiSecureRequest<T = any>(
  endpoint: string,
  options?: RequestInit
): Promise<{ ok: boolean; status?: number; data?: T; refreshedToken?: string; message?: string; networkError?: boolean }> {
  try {
    const token = getAuthToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options?.headers as Record<string, string> }
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message: json.message || `Request rejected with HTTP ${res.status}`
      };
    }
    return {
      ok: true,
      status: res.status,
      data: json.data !== undefined ? json.data : json,
      refreshedToken: json.refreshedToken,
      message: json.message
    };
  } catch {
    return {
      ok: false,
      networkError: true,
      message: 'Backend server unreachable'
    };
  }
}

/* ═══════════════════════════════════════════════════════════════
   API CLIENT
   ═══════════════════════════════════════════════════════════════ */

export const api = {
  // Auth
  login: (identifier: string, password: string) =>
    apiSecureRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, email: identifier, password })
    }),
  getMeSecure: () => apiSecureRequest<any>('/auth/me'),

  // Students
  getStudents: (params?: string) => apiFetch(`/students${params ? '?' + params : ''}`, INITIAL_STUDENTS),
  getStudentsSecure: (params?: string) => apiSecureRequest<any[]>(`/students${params ? '?' + params : ''}`),
  getStudentById: (id: string) => apiFetch(`/students/${id}`, INITIAL_STUDENTS.find(s => s.id === id) || INITIAL_STUDENTS[0]),
  getStudentByIdSecure: (id: string) => apiSecureRequest<any>(`/students/${id}`),
  createStudent: (student: any) => apiFetch('/students', student, { method: 'POST', body: JSON.stringify(student) }),
  createStudentSecure: (student: any) => apiSecureRequest<any>('/students', { method: 'POST', body: JSON.stringify(student) }),
  updateStudent: (id: string, data: any) => apiFetch(`/students/${id}`, data, { method: 'PUT', body: JSON.stringify(data) }),
  updateStudentSecure: (id: string, data: any) => apiSecureRequest<any>(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStudent: (id: string) => apiFetch(`/students/${id}`, { success: true }, { method: 'DELETE' }),
  deleteStudentSecure: (id: string) => apiSecureRequest<any>(`/students/${id}`, { method: 'DELETE' }),
  promoteStudents: (payload: {
    studentIds: string[];
    targetClass: string;
    targetSection?: string;
    academicYear?: string;
    resetFeeStatus?: boolean;
    newClassTeacher?: string;
    newRoll?: string;
    rollMode?: 'merit' | 'manual' | 'sequential';
    meritExam?: string;
    rollAssignments?: Record<string, string>;
  }) =>
    apiSecureRequest('/students/promote', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  // Teachers
  getPublicTeachersSecure: () => apiSecureRequest<PublicTeacher[]>('/teachers/public'),
  getTeachers: () => apiFetch('/teachers', INITIAL_TEACHERS),
  getTeachersSecure: () => apiSecureRequest<any[]>('/teachers'),
  createTeacher: (teacher: any) => apiFetch('/teachers', teacher, { method: 'POST', body: JSON.stringify(teacher) }),
  createTeacherSecure: (teacher: any) => apiSecureRequest<any>('/teachers', { method: 'POST', body: JSON.stringify(teacher) }),
  updateTeacher: (id: string, data: any) => apiFetch(`/teachers/${id}`, data, { method: 'PUT', body: JSON.stringify(data) }),
  updateTeacherSecure: (id: string, data: any) => apiSecureRequest<any>(`/teachers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTeacher: (id: string) => apiFetch(`/teachers/${id}`, { success: true }, { method: 'DELETE' }),
  deleteTeacherSecure: (id: string) => apiSecureRequest<any>(`/teachers/${id}`, { method: 'DELETE' }),

  // Staff
  getStaff: () => apiFetch('/staff', INITIAL_STAFF),
  getStaffSecure: () => apiSecureRequest<any[]>('/staff'),
  createStaffSecure: (member: any) => apiSecureRequest<any>('/staff', { method: 'POST', body: JSON.stringify(member) }),
  updateStaffSecure: (id: string, data: any) => apiSecureRequest<any>(`/staff/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteStaffSecure: (id: string) => apiSecureRequest<any>(`/staff/${id}`, { method: 'DELETE' }),

  // Classes
  getClasses: () => apiFetch('/classes', INITIAL_CLASSES),
  getClassesSecure: () => apiSecureRequest<any[]>('/classes'),
  createClassSecure: (data: any) => apiSecureRequest<any>('/classes', { method: 'POST', body: JSON.stringify(data) }),
  updateClass: (classId: string, data: any) => apiFetch(`/classes/${classId}`, data, { method: 'PUT', body: JSON.stringify(data) }),
  updateClassSecure: (classId: string, data: any) => apiSecureRequest<any>(`/classes/${classId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteClassSecure: (classId: string) => apiSecureRequest<any>(`/classes/${encodeURIComponent(classId)}`, { method: 'DELETE' }),

  // Subjects
  getSubjectsSecure: () => apiSecureRequest<any[]>('/subjects'),
  createSubjectSecure: (data: any) => apiSecureRequest<any>('/subjects', { method: 'POST', body: JSON.stringify(data) }),
  updateSubjectSecure: (id: string, data: any) => apiSecureRequest<any>(`/subjects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSubjectSecure: (id: string) => apiSecureRequest<any>(`/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Exams
  getExams: () => apiFetch('/exams', INITIAL_EXAMS),
  getExamsSecure: () => apiSecureRequest<any[]>('/exams'),
  createExam: (exam: any) => apiFetch('/exams', exam, { method: 'POST', body: JSON.stringify(exam) }),
  createExamSecure: (exam: any) => apiSecureRequest<any>('/exams', { method: 'POST', body: JSON.stringify(exam) }),
  updateExam: (id: string, data: any) => apiFetch(`/exams/${id}`, data, { method: 'PUT', body: JSON.stringify(data) }),
  updateExamSecure: (id: string, data: any) => apiSecureRequest<any>(`/exams/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExam: (id: string) => apiFetch(`/exams/${id}`, { success: true }, { method: 'DELETE' }),
  deleteExamSecure: (id: string) => apiSecureRequest<any>(`/exams/${id}`, { method: 'DELETE' }),

  // Routines
  getRoutines: async () => {
    const remote = await apiFetch<Record<string, RoutinePeriod[]>>('/routines', {});
    return { ...INITIAL_ROUTINE, ...(remote || {}) };
  },
  getRoutinesSecure: () => apiSecureRequest<Record<string, RoutinePeriod[]>>('/routines'),
  saveRoutine: (key: string, periods: any[]) => apiFetch(`/routines/${key}`, { success: true }, { method: 'PUT', body: JSON.stringify({ periods }) }),
  saveRoutineSecure: (key: string, periods: any[]) => apiSecureRequest<any>(`/routines/${key}`, { method: 'PUT', body: JSON.stringify({ periods }) }),

  // Finance, Fee Structures & Expenses
  getPublicFeeOptions: () => apiSecureRequest<any>('/finance/public-options'),
  getPublicStudentFeeStatus: (studentId: string, academicYear = '2026') =>
    apiSecureRequest<any>(
      `/finance/public-status?studentId=${encodeURIComponent(studentId)}&academicYear=${encodeURIComponent(academicYear)}`
    ),
  createPublicPayment: (payload: {
    studentId: string;
    academicYear?: string;
    paidMonths?: string[];
    paidExams?: string[];
    anyAmount?: number;
    anyNote?: string;
    method: string;
    trxId?: string;
    payerPhone?: string;
  }) => apiSecureRequest<any>('/finance/public-pay', { method: 'POST', body: JSON.stringify(payload) }),
  getInvoices: (params?: string) => apiFetch(`/finance/invoices${params ? '?' + params : ''}`, INITIAL_INVOICES),
  getInvoicesSecure: (params?: string) => apiSecureRequest<any[]>(`/finance/invoices${params ? '?' + params : ''}`),
  createInvoiceSecure: (invoice: any) => apiSecureRequest<any>('/finance/invoices', { method: 'POST', body: JSON.stringify(invoice) }),
  deleteInvoiceSecure: (invoiceId: string) => apiSecureRequest<any>(`/finance/invoices/${invoiceId}`, { method: 'DELETE' }),
  getFeeStructuresSecure: () => apiSecureRequest<any[]>('/finance/fee-structures'),
  updateFeeStructuresSecure: (structures: any[]) =>
    apiSecureRequest<any[]>('/finance/fee-structures', { method: 'PUT', body: JSON.stringify({ structures }) }),
  getExamFeesSecure: () => apiSecureRequest<any[]>('/finance/exam-fees'),
  updateExamFeesSecure: (examFees: any[]) =>
    apiSecureRequest<any[]>('/finance/exam-fees', { method: 'PUT', body: JSON.stringify({ examFees }) }),
  createPayment: (payment: any) => apiFetch('/finance/payments', payment, { method: 'POST', body: JSON.stringify(payment) }),
  createPaymentSecure: (payment: any) =>
    apiSecureRequest('/finance/payments', { method: 'POST', body: JSON.stringify(payment) }),
  getPayments: () => apiFetch('/finance/payments', INITIAL_PAYMENTS),
  getPaymentsSecure: () => apiSecureRequest<any[]>('/finance/payments'),
  getExpenses: () => apiFetch('/finance/expenses', INITIAL_EXPENSES),
  getExpensesSecure: () => apiSecureRequest<any[]>('/finance/expenses'),
  createExpenseSecure: (expense: any) =>
    apiSecureRequest('/finance/expenses', { method: 'POST', body: JSON.stringify(expense) }),
  deleteExpenseSecure: (voucherNo: string) =>
    apiSecureRequest(`/finance/expenses/${voucherNo}`, { method: 'DELETE' }),
  getFinanceAuditLogs: () => apiFetch('/finance/audit-logs', []),
  getFinanceStats: () => apiFetch('/finance/stats', {
    todayCollection: 35500, monthlyCollection: 1280500,
    totalExpenses: 820000, netBalance: 460500,
    totalOutstandingDues: 125000, paidStudentsCount: 920
  }),
  getFinanceStatsSecure: () => apiSecureRequest<any>('/finance/stats'),

  // Notices
  resolveNoticePdfUrl: (rawUrl?: string): string => {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed) || /^data:/i.test(trimmed)) return trimmed;
    const base = getApiBaseUrl();
    return `${base}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
  },
  getNoticeDriveStatusSecure: () =>
    apiSecureRequest<{ configured: boolean; folderConfigured: boolean }>('/notices/drive-status'),
  getNotices: () => apiFetch('/notices', INITIAL_NOTICES),
  getNoticesSecure: () => apiSecureRequest<any[]>('/notices'),
  createNotice: (notice: any) => apiFetch('/notices', notice, { method: 'POST', body: JSON.stringify(notice) }),
  createNoticeSecure: (notice: any) => apiSecureRequest<any>('/notices', { method: 'POST', body: JSON.stringify(notice) }),
  deleteNotice: (id: number) => apiFetch(`/notices/${id}`, { success: true }, { method: 'DELETE' }),
  deleteNoticeSecure: (id: number | string) => apiSecureRequest<any>(`/notices/${id}`, { method: 'DELETE' }),
  getUrgentNoticesSecure: () => apiSecureRequest<any[]>('/notices/urgent'),
  createUrgentNoticeSecure: (payload: { text: string }) =>
    apiSecureRequest<any>('/notices/urgent', { method: 'POST', body: JSON.stringify(payload) }),
  deleteUrgentNoticeSecure: (id: string) =>
    apiSecureRequest<any>(`/notices/urgent/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Admissions
  getAdmissions: () => apiFetch('/admissions', INITIAL_ADMISSIONS),
  getAdmissionsSecure: () => apiSecureRequest<any[]>('/admissions'),
  applyAdmission: (app: any) => apiFetch('/admissions/apply', { success: true, trackingId: `ADM-2026-${Math.floor(1000 + Math.random() * 9000)}` }, { method: 'POST', body: JSON.stringify(app) }),
  applyAdmissionSecure: (app: any) => apiSecureRequest<any>('/admissions/apply', { method: 'POST', body: JSON.stringify(app) }),
  updateAdmissionStatus: (id: string, status: string) => apiFetch(`/admissions/${id}/status`, { success: true }, { method: 'PUT', body: JSON.stringify({ status }) }),
  updateAdmissionStatusSecure: (id: string, body: { status: string; skipStudentCreate?: boolean; section?: string; roll?: string }) =>
    apiSecureRequest<any>(`/admissions/${id}/status`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteAdmissionSecure: (id: string) => apiSecureRequest<any>(`/admissions/${id}`, { method: 'DELETE' }),

  // Online Messages / Contact Inquiries
  createMessage: (payload: { senderName: string; phone: string; subject?: string; message: string }) =>
    apiSecureRequest<any>('/messages', { method: 'POST', body: JSON.stringify(payload) }),
  getMessagesSecure: () => apiSecureRequest<any[]>('/messages'),
  deleteMessageSecure: (id: string) =>
    apiSecureRequest<any>(`/messages/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Attendance
  getAttendance: (params?: string) => apiFetch(`/attendance${params ? '?' + params : ''}`, []),
  getAttendanceSecure: (params?: string) => apiSecureRequest<any[]>(`/attendance${params ? '?' + params : ''}`),
  createAttendance: (records: any[]) => apiFetch('/attendance', { success: true }, { method: 'POST', body: JSON.stringify({ records }) }),
  createAttendanceSecure: (payload: { date: string; class?: string; section?: string; records: any[] }) =>
    apiSecureRequest<any>('/attendance', { method: 'POST', body: JSON.stringify(payload) }),
  getStudentAttendance: (studentId: string) => apiFetch(`/attendance/student/${studentId}`, []),
  getStudentAttendanceSecure: (studentId: string) => apiSecureRequest<any>(`/attendance/student/${studentId}`),

  // Homework
  getHomework: (params?: string) => apiFetch(`/homework${params ? '?' + params : ''}`, INITIAL_HOMEWORK),
  getHomeworkSecure: (params?: string) => apiSecureRequest<any[]>(`/homework${params ? '?' + params : ''}`),
  createHomework: (hw: any) => apiFetch('/homework', hw, { method: 'POST', body: JSON.stringify(hw) }),
  createHomeworkSecure: (hw: any) => apiSecureRequest<any>('/homework', { method: 'POST', body: JSON.stringify(hw) }),
  submitHomeworkSecure: (id: string, payload: { studentId: string; submissionText?: string; fileUrl?: string }) =>
    apiSecureRequest<any>(`/homework/${id}/submit`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Results
  getResults: (params?: string) => apiFetch(`/results${params ? '?' + params : ''}`, []),
  getResultsSecure: (params?: string) => apiSecureRequest<any[]>(`/results${params ? '?' + params : ''}`),
  lookupPublicResult: (params: { class: string; section: string; exam: string; roll: string }) =>
    apiFetch(
      `/results/lookup?class=${encodeURIComponent(params.class)}&section=${encodeURIComponent(params.section)}&exam=${encodeURIComponent(params.exam)}&roll=${encodeURIComponent(params.roll)}`,
      null
    ),
  createResult: (result: any) => apiFetch('/results', result, { method: 'POST', body: JSON.stringify(result) }),
  createResultSecure: (result: any) => apiSecureRequest<any>('/results', { method: 'POST', body: JSON.stringify(result) }),
  saveMeritRollsSecure: (payload: {
    class: string;
    section: string;
    examType: string;
    academicYear?: string;
    showNextRoll: boolean;
    entries: { studentId: string; totalObtained: number; rank: number; nextRoll: string }[];
  }) => apiSecureRequest<any[]>('/results/merit-rolls', { method: 'PUT', body: JSON.stringify(payload) }),

  // Dashboard & Settings
  getDashboardStats: () => apiFetch('/dashboard/stats', {
    totalStudents: 1485, totalTeachers: 84, totalStaff: 24,
    todayPresent: 1395, todayAbsent: 90, monthlyRevenue: 1280500,
    monthlyExpenses: 820000, outstandingFees: 125000,
    recentPayments: INITIAL_PAYMENTS.slice(0, 5),
    recentAdmissions: INITIAL_ADMISSIONS.slice(0, 5)
  }),
  getDashboardStatsSecure: () => apiSecureRequest<any>('/dashboard/stats'),
  getAnalytics: () => apiFetch('/dashboard/analytics', {
    classPerformance: [
      { class: "Class 1", avgScore: 92.4 }, { class: "Class 2", avgScore: 89.8 },
      { class: "Class 3", avgScore: 86.5 }, { class: "Class 4", avgScore: 84.2 },
      { class: "Class 5", avgScore: 88.0 }, { class: "Class 6", avgScore: 82.5 },
      { class: "Class 7", avgScore: 79.4 }, { class: "Class 8", avgScore: 83.1 },
      { class: "Class 9", avgScore: 85.6 }, { class: "Class 10", avgScore: 89.1 }
    ],
    attendanceByClass: [
      { class: "Class 1", rate: 96.2 }, { class: "Class 2", rate: 95.1 },
      { class: "Class 3", rate: 94.5 }, { class: "Class 4", rate: 93.8 },
      { class: "Class 5", rate: 95.0 }, { class: "Class 6", rate: 92.3 },
      { class: "Class 7", rate: 91.7 }, { class: "Class 8", rate: 93.4 },
      { class: "Class 9", rate: 90.5 }, { class: "Class 10", rate: 94.8 }
    ],
    monthlyCollection: [
      { month: "Jan", collected: 1150000 }, { month: "Feb", collected: 1210000 },
      { month: "Mar", collected: 1280000 }, { month: "Apr", collected: 1190000 },
      { month: "May", collected: 1340000 }, { month: "Jun", collected: 1260000 },
      { month: "Jul", collected: 1310000 }, { month: "Aug", collected: 1240000 },
      { month: "Sep", collected: 1390000 }, { month: "Oct", collected: 1280500 }
    ]
  }),
  getAnalyticsSecure: () => apiSecureRequest<any>('/dashboard/analytics'),
  getSettingsSecure: () => apiSecureRequest<any>('/settings'),
  updateSettingsSecure: (settings: any) => apiSecureRequest<any>('/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  requestBkashChangeSecure: (requestedNumber: string) =>
    apiSecureRequest<any>('/settings/bkash-request', { method: 'POST', body: JSON.stringify({ requestedNumber }) }),
  approveBkashChangeSecure: () =>
    apiSecureRequest<any>('/settings/bkash-approve', { method: 'POST' }),
  rejectBkashChangeSecure: () =>
    apiSecureRequest<any>('/settings/bkash-reject', { method: 'POST' }),

  // Users (SuperAdmin-only backend enforcement, zero offline fallback)
  getUsersSecure: (params?: string) => apiSecureRequest<any[]>(`/users${params ? '?' + params : ''}`),
  createUserSecure: (user: any) => apiSecureRequest<any>('/users', { method: 'POST', body: JSON.stringify(user) }),
  updateUserCredentialsSecure: (id: string, payload: any) =>
    apiSecureRequest<any>(`/users/${encodeURIComponent(id)}/credentials`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateUserStatusSecure: (id: string, status: string) =>
    apiSecureRequest<any>(`/users/${encodeURIComponent(id)}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteUserSecure: (id: string) => apiSecureRequest<any>(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getUserAuditLogsSecure: () => apiSecureRequest<any[]>('/users/audit-logs'),

  // Cloudinary Media Management
  getMediaStatusSecure: () =>
    apiSecureRequest<{ configured: boolean; cloudName: string; folders: Record<string, string> }>('/media/status'),
  getMediaSignatureSecure: (category: MediaCategory) =>
    apiSecureRequest<{
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      signature: string;
      uploadUrl: string;
    }>('/media/signature', { method: 'POST', body: JSON.stringify({ category }) }),
  getMediaSecure: (category?: MediaCategory) =>
    apiSecureRequest<MediaItem[]>(`/media${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  createMediaSecure: (payload: {
    category: MediaCategory;
    url: string;
    publicId: string;
    title?: string;
    subtitle?: string;
    order?: number;
    width?: number;
    height?: number;
    bytes?: number;
    format?: string;
    teacherId?: string;
  }) => apiSecureRequest<MediaItem>('/media', { method: 'POST', body: JSON.stringify(payload) }),
  updateMediaSecure: (
    id: string,
    payload: Partial<{
      title: string;
      subtitle: string;
      order: number;
      url: string;
      publicId: string;
      width: number;
      height: number;
      bytes: number;
      format: string;
    }>
  ) => apiSecureRequest<MediaItem>(`/media/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  reorderMediaSecure: (items: { id: string; order: number }[]) =>
    apiSecureRequest<any>('/media/reorder', { method: 'PUT', body: JSON.stringify({ items }) }),
  deleteMediaSecure: (id: string) =>
    apiSecureRequest<any>(`/media/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export interface PublicTeacher {
  id: string;
  name: string;
  designation: string;
  photoUrl?: string;
  avatarBg?: string;
}

export type MediaCategory = 'banner' | 'gallery' | 'committee' | 'teacher' | 'logo';

export interface MediaItem {
  id: string;
  category: MediaCategory;
  title: string;
  subtitle: string;
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  bytes?: number;
  format?: string;
  order: number;
  teacherId?: string;
  uploadedBy?: string;
  createdAt?: string;
}
