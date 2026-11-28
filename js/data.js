/**
 * Bornomala Ideal School - Initial Seed Data & State Store
 * Provides comprehensive data for Students, Teachers, Classes, Fees, Exams, Attendance, and Notices.
 */

const INITIAL_DATA = {
  schoolInfo: {
    name: "Bornomala Ideal School",
    bengaliName: "বর্ণমালা আইডিয়াল স্কুল",
    established: 2000,
    address: "House 14, Road 5, Dhanmondi, Dhaka - 1205",
    phone: "+880 2-9876543",
    email: "info@bornomalaschool.edu.bd",
    website: "www.bornomalaschool.edu.bd",
    eiin: "134215",
    code: "BIS-DH-2000"
  },
  
  // Dashboard Analytics Data
  dashboardMetrics: {
    totalStudents: 1485,
    totalTeachers: 84,
    attendanceRate: 94.8,
    feeCollection: 1280500, // in BDT
    targetFee: 1450000
  },

  // Daily attendance numbers (Mon - Sat) for Attendance Overview Chart
  attendanceOverview: [
    { day: "Mon", present: 1395, absent: 90, rate: 93.9 },
    { day: "Tue", present: 1430, absent: 55, rate: 96.3 },
    { day: "Wed", present: 1452, absent: 33, rate: 97.8 },
    { day: "Thu", present: 1410, absent: 75, rate: 94.9 },
    { day: "Fri", present: 1370, absent: 115, rate: 92.2 },
    { day: "Sat", present: 1425, absent: 60, rate: 96.0 }
  ],

  // Monthly fee collection in BDT vs target for Fee Collection Chart
  feeCollectionMonthly: [
    { month: "Jan", collected: 1150000, target: 1300000 },
    { month: "Feb", collected: 1210000, target: 1300000 },
    { month: "Mar", collected: 1280000, target: 1350000 },
    { month: "Apr", collected: 1190000, target: 1300000 },
    { month: "May", collected: 1340000, target: 1400000 },
    { month: "Jun", collected: 1260000, target: 1350000 },
    { month: "Jul", collected: 1310000, target: 1400000 },
    { month: "Aug", collected: 1240000, target: 1350000 },
    { month: "Sep", collected: 1390000, target: 1450000 },
    { month: "Oct", collected: 1280500, target: 1450000 }
  ],

  // Class performance (average percentage score 0-100 for Classes 1 to 10)
  classPerformance: [
    { class: "Class 1", avgScore: 92.4, topSubject: "Bangla" },
    { class: "Class 2", avgScore: 89.8, topSubject: "Mathematics" },
    { class: "Class 3", avgScore: 86.5, topSubject: "English" },
    { class: "Class 4", avgScore: 84.2, topSubject: "Science" },
    { class: "Class 5", avgScore: 88.0, topSubject: "Social Studies" },
    { class: "Class 6", avgScore: 82.5, topSubject: "ICT" },
    { class: "Class 7", avgScore: 79.4, topSubject: "Science" },
    { class: "Class 8", avgScore: 83.1, topSubject: "Mathematics" },
    { class: "Class 9", avgScore: 85.6, topSubject: "Higher Math" },
    { class: "Class 10", avgScore: 89.1, topSubject: "Physics" }
  ],

  // Live Recent Activities
  recentActivities: [
    { id: 1, type: "fee", user: "Rahim Ahmed (Roll 01, Class 10)", action: "Paid October Tuition Fee", amount: "৳ 4,500", time: "10 mins ago", icon: "💳" },
    { id: 2, type: "exam", user: "Academic Section", action: "Published Class 9 Half-Yearly Results", amount: "", time: "35 mins ago", icon: "📊" },
    { id: 3, type: "student", user: "Nusrat Jahan", action: "New Admission in Class 6 (Section A)", amount: "Roll 18", time: "1 hour ago", icon: "🎓" },
    { id: 4, type: "attendance", user: "Mr. Farhan Hossain", action: "Completed Morning Attendance for Class 10", amount: "97% Present", time: "2 hours ago", icon: "✅" },
    { id: 5, type: "notice", user: "Administration", action: "Posted notice: Annual Science & Cultural Fair 2026", amount: "", time: "4 hours ago", icon: "📢" },
    { id: 6, type: "fee", user: "Sadia Sultana (Roll 04, Class 8)", action: "Paid Examination Fee", amount: "৳ 2,200", time: "5 hours ago", icon: "💳" }
  ],

  // Upcoming Examinations
  upcomingExams: [
    { id: 1, title: "Half-Yearly Exam", subject: "Mathematics", class: "Class 10", date: "Oct 22, 2026", time: "10:00 AM - 1:00 PM", daysLeft: 7, badge: "warning" },
    { id: 2, title: "Half-Yearly Exam", subject: "Physics", class: "Class 9", date: "Oct 24, 2026", time: "10:00 AM - 1:00 PM", daysLeft: 9, badge: "info" },
    { id: 3, title: "Second Term Assessment", subject: "English Language", class: "Class 8", date: "Oct 26, 2026", time: "10:00 AM - 12:30 PM", daysLeft: 11, badge: "primary" },
    { id: 4, title: "Pre-Test Examination", subject: "Chemistry", class: "Class 10", date: "Nov 02, 2026", time: "10:00 AM - 1:00 PM", daysLeft: 18, badge: "danger" }
  ],

  // Pending Fees with scroll & reminder option
  pendingFees: [
    { id: "PF-101", studentId: "BIS-2026-003", name: "Tanvir Hasan", class: "Class 10", roll: "03", amount: 4500, status: "pending", dueDate: "Oct 20, 2026", avatarBg: "#f59e0b" },
    { id: "PF-102", studentId: "BIS-2026-006", name: "Kazi Nabil", class: "Class 9", roll: "06", amount: 4200, status: "overdue", dueDate: "Oct 10, 2026", avatarBg: "#ef4444" },
    { id: "PF-103", studentId: "BIS-2026-011", name: "Samira Khanom", class: "Class 8", roll: "11", amount: 3800, status: "pending", dueDate: "Oct 25, 2026", avatarBg: "#f59e0b" },
    { id: "PF-104", studentId: "BIS-2026-015", name: "Afsana Mimi", class: "Class 7", roll: "15", amount: 3500, status: "overdue", dueDate: "Oct 05, 2026", avatarBg: "#ef4444" },
    { id: "PF-105", studentId: "BIS-2026-019", name: "Rifat Chowdhury", class: "Class 6", roll: "19", amount: 3200, status: "pending", dueDate: "Oct 28, 2026", avatarBg: "#f59e0b" },
    { id: "PF-106", studentId: "BIS-2026-022", name: "Mahir Faisal", class: "Class 5", roll: "22", amount: 2800, status: "overdue", dueDate: "Sep 30, 2026", avatarBg: "#ef4444" },
    { id: "PF-107", studentId: "BIS-2026-024", name: "Tasnim Zerin", class: "Class 4", roll: "07", amount: 2600, status: "pending", dueDate: "Oct 30, 2026", avatarBg: "#f59e0b" }
  ],

  // School Calendar Events
  calendarEvents: [
    { date: "2026-10-18", day: "18", title: "Inter-School Debate Championship", type: "academic", time: "11:00 AM", location: "Auditorium" },
    { date: "2026-10-22", day: "22", title: "Half-Yearly Examination Commences", type: "exam", time: "10:00 AM", location: "Examination Halls" },
    { date: "2026-10-27", day: "27", title: "Teacher-Parent Association Meeting", type: "meeting", time: "3:30 PM", location: "Conference Hall" },
    { date: "2026-11-05", day: "05", title: "Annual Science & ICT Olympiad", type: "academic", time: "9:00 AM", location: "Science Labs" },
    { date: "2026-11-15", day: "15", title: "Annual Sports Day & Marathon", type: "sports", time: "8:00 AM", location: "School Playground" }
  ],

  // Comprehensive Student Records (Classes 1 - 10)
  students: [
    {
      id: "BIS-2026-001",
      name: "Rahim Ahmed",
      class: "10",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2009-04-12",
      bloodGroup: "B+",
      classTeacher: "Mr. Farhan Hossain",
      email: "rahim.ahmed@student.bornomala.edu.bd",
      phone: "+880 1711-234567",
      address: "House 42, Road 7/A, Dhanmondi, Dhaka",
      avatarColor: "#4f46e5",
      avatarInitial: "RA",
      attendance: 96.5,
      feeStatus: "paid",
      guardian: {
        name: "Md. Kamal Ahmed",
        relation: "Father",
        phone: "+880 1711-987654",
        email: "kamal.ahmed@gmail.com",
        occupation: "Deputy Director, Bangladesh Bank"
      },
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
        { subject: "Bangla", examType: "Half-Yearly", marks: 88, total: 100, percentage: 88.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" },
        { subject: "Higher Mathematics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "Physics", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" },
        { subject: "Chemistry", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86.0, grade: "A+" },
        { subject: "Biology", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89.0, grade: "A+" },
        { subject: "ICT", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" },
        { subject: "Religion & Moral Ed.", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-002",
      name: "Fatima Zahra",
      class: "10",
      section: "A",
      roll: "02",
      gender: "Female",
      dob: "2009-08-19",
      bloodGroup: "O+",
      classTeacher: "Mr. Farhan Hossain",
      email: "fatima.zahra@student.bornomala.edu.bd",
      phone: "+880 1819-345678",
      address: "Flat 4B, Green Park Apt, Kalabagan, Dhaka",
      avatarColor: "#ec4899",
      avatarInitial: "FZ",
      attendance: 98.2,
      feeStatus: "paid",
      guardian: {
        name: "Dr. Tariqul Islam",
        relation: "Father",
        phone: "+880 1819-112233",
        email: "tariq.islam@med.du.ac.bd",
        occupation: "Professor of Medicine, DMC"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "March", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" },
        { subject: "Higher Mathematics", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" },
        { subject: "Physics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "Chemistry", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" },
        { subject: "Biology", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "ICT", examType: "Half-Yearly", marks: 99, total: 100, percentage: 99.0, grade: "A+" },
        { subject: "Religion & Moral Ed.", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-003",
      name: "Tanvir Hasan",
      class: "10",
      section: "B",
      roll: "03",
      gender: "Male",
      dob: "2009-11-05",
      bloodGroup: "A+",
      classTeacher: "Ms. Nazneen Akter",
      email: "tanvir.hasan@student.bornomala.edu.bd",
      phone: "+880 1722-456789",
      address: "House 18, Road 3, Mohammadpur, Dhaka",
      avatarColor: "#0ea5e9",
      avatarInitial: "TH",
      attendance: 88.5,
      feeStatus: "pending",
      guardian: {
        name: "Alhaj Anisur Rahman",
        relation: "Father",
        phone: "+880 1722-654321",
        email: "anisur.traders@gmail.com",
        occupation: "Business Owner, Rahman Textiles"
      },
      attendanceMonthly: [
        { month: "January", present: 21, absent: 2, late: 1, total: 24, rate: 87.5 },
        { month: "February", present: 19, absent: 2, late: 1, total: 22, rate: 86.4 },
        { month: "March", present: 21, absent: 3, late: 0, total: 24, rate: 87.5 },
        { month: "April", present: 19, absent: 1, late: 1, total: 21, rate: 90.5 },
        { month: "May", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "June", present: 19, absent: 2, late: 1, total: 22, rate: 86.4 },
        { month: "July", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "August", present: 20, absent: 3, late: 0, total: 23, rate: 87.0 },
        { month: "September", present: 20, absent: 2, late: 1, total: 23, rate: 87.0 },
        { month: "October", present: 10, absent: 2, late: 0, total: 12, rate: 83.3 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 76, total: 100, percentage: 76.0, grade: "A" },
        { subject: "English", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 74, total: 100, percentage: 74.0, grade: "A" },
        { subject: "Physics", examType: "Half-Yearly", marks: 70, total: 100, percentage: 70.0, grade: "A" },
        { subject: "Chemistry", examType: "Half-Yearly", marks: 68, total: 100, percentage: 68.0, grade: "A-" },
        { subject: "ICT", examType: "Half-Yearly", marks: 85, total: 100, percentage: 85.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-004",
      name: "Sadia Sultana",
      class: "9",
      section: "A",
      roll: "01",
      gender: "Female",
      dob: "2010-02-14",
      bloodGroup: "AB+",
      classTeacher: "Mr. Shafiqul Alam",
      email: "sadia.sultana@student.bornomala.edu.bd",
      phone: "+880 1913-567890",
      address: "House 28, Lane 4, Mirpur DOHS, Dhaka",
      avatarColor: "#8b5cf6",
      avatarInitial: "SS",
      attendance: 95.0,
      feeStatus: "paid",
      guardian: {
        name: "Begum Shirin Akhter",
        relation: "Mother",
        phone: "+880 1913-987123",
        email: "shirin.akhter@gov.bd",
        occupation: "Assistant Commissioner, Ministry of Finance"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 23, absent: 0, late: 1, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" },
        { subject: "General Mathematics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "General Science", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" },
        { subject: "Bangladesh & Global Studies", examType: "Half-Yearly", marks: 87, total: 100, percentage: 87.0, grade: "A+" },
        { subject: "ICT", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-005",
      name: "Abrar Fayyaz",
      class: "9",
      section: "B",
      roll: "02",
      gender: "Male",
      dob: "2010-06-25",
      bloodGroup: "B+",
      classTeacher: "Mr. Shafiqul Alam",
      email: "abrar.fayyaz@student.bornomala.edu.bd",
      phone: "+880 1515-678901",
      address: "Road 12, Sector 4, Uttara, Dhaka",
      avatarColor: "#10b981",
      avatarInitial: "AF",
      attendance: 93.6,
      feeStatus: "paid",
      guardian: {
        name: "Engr. Fayyaz Morshed",
        relation: "Father",
        phone: "+880 1515-112244",
        email: "fayyaz.morshed@desco.org.bd",
        occupation: "Superintending Engineer, DESCO"
      },
      attendanceMonthly: [
        { month: "January", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 0, late: 1, total: 24, rate: 95.8 },
        { month: "June", present: 20, absent: 2, late: 0, total: 22, rate: 90.9 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86.0, grade: "A+" },
        { subject: "General Mathematics", examType: "Half-Yearly", marks: 88, total: 100, percentage: 88.0, grade: "A+" },
        { subject: "General Science", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84.0, grade: "A+" },
        { subject: "ICT", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-006",
      name: "Kazi Nabil",
      class: "9",
      section: "B",
      roll: "06",
      gender: "Male",
      dob: "2010-09-17",
      bloodGroup: "O-",
      classTeacher: "Mr. Shafiqul Alam",
      email: "kazi.nabil@student.bornomala.edu.bd",
      phone: "+880 1616-789012",
      address: "22 Central Road, Hatirpool, Dhaka",
      avatarColor: "#f97316",
      avatarInitial: "KN",
      attendance: 79.5,
      feeStatus: "overdue",
      guardian: {
        name: "Kazi Moniruzzaman",
        relation: "Father",
        phone: "+880 1616-554433",
        email: "monir.kazi@yahoo.com",
        occupation: "Architect & Consultant"
      },
      attendanceMonthly: [
        { month: "January", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "February", present: 18, absent: 3, late: 1, total: 22, rate: 81.8 },
        { month: "March", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "April", present: 17, absent: 3, late: 1, total: 21, rate: 81.0 },
        { month: "May", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "June", present: 18, absent: 3, late: 1, total: 22, rate: 81.8 },
        { month: "July", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "August", present: 18, absent: 4, late: 1, total: 23, rate: 78.3 },
        { month: "September", present: 18, absent: 4, late: 1, total: 23, rate: 78.3 },
        { month: "October", present: 9, absent: 3, late: 0, total: 12, rate: 75.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 65, total: 100, percentage: 65.0, grade: "A-" },
        { subject: "English", examType: "Half-Yearly", marks: 72, total: 100, percentage: 72.0, grade: "A" },
        { subject: "General Mathematics", examType: "Half-Yearly", marks: 60, total: 100, percentage: 60.0, grade: "B" },
        { subject: "General Science", examType: "Half-Yearly", marks: 64, total: 100, percentage: 64.0, grade: "A-" },
        { subject: "ICT", examType: "Half-Yearly", marks: 78, total: 100, percentage: 78.0, grade: "A" }
      ]
    },
    {
      id: "BIS-2026-007",
      name: "Tahsina Akter",
      class: "8",
      section: "A",
      roll: "01",
      gender: "Female",
      dob: "2011-03-08",
      bloodGroup: "A-",
      classTeacher: "Ms. Rumana Parvin",
      email: "tahsina.akter@student.bornomala.edu.bd",
      phone: "+880 1733-890123",
      address: "House 55, Road 8, Block D, Bashundhara R/A, Dhaka",
      avatarColor: "#06b6d4",
      avatarInitial: "TA",
      attendance: 97.4,
      feeStatus: "paid",
      guardian: {
        name: "Abu Taleb Mia",
        relation: "Father",
        phone: "+880 1733-445566",
        email: "abu.taleb@corporate.com",
        occupation: "Managing Director, Apex Logistics"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 93, total: 100, percentage: 93.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "General Science", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" },
        { subject: "ICT", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-008",
      name: "Mahmudul Hasan",
      class: "8",
      section: "A",
      roll: "04",
      gender: "Male",
      dob: "2011-05-30",
      bloodGroup: "B+",
      classTeacher: "Ms. Rumana Parvin",
      email: "mahmudul.hasan@student.bornomala.edu.bd",
      phone: "+880 1844-901234",
      address: "Flat 2A, City View, Lalmatia, Dhaka",
      avatarColor: "#6366f1",
      avatarInitial: "MH",
      attendance: 94.2,
      feeStatus: "paid",
      guardian: {
        name: "Advocate Hasan Mahmud",
        relation: "Father",
        phone: "+880 1844-332211",
        email: "hasan.law@supremecourt.gov.bd",
        occupation: "Advocate, Supreme Court of Bangladesh"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 23, absent: 0, late: 1, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 87, total: 100, percentage: 87.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89.0, grade: "A+" },
        { subject: "General Science", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82.0, grade: "A+" },
        { subject: "ICT", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-009",
      name: "Raihan Kabir",
      class: "7",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2012-01-15",
      bloodGroup: "O+",
      classTeacher: "Mr. Jahangir Alam",
      email: "raihan.kabir@student.bornomala.edu.bd",
      phone: "+880 1955-012345",
      address: "House 12, Road 4, Banani, Dhaka",
      avatarColor: "#3b82f6",
      avatarInitial: "RK",
      attendance: 96.0,
      feeStatus: "paid",
      guardian: {
        name: "Md. Kabir Hossain",
        relation: "Father",
        phone: "+880 1955-778899",
        email: "kabir.hossain@bankasia.com",
        occupation: "Branch Manager, Bank Asia"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 88, total: 100, percentage: 88.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 88, total: 100, percentage: 88.0, grade: "A+" },
        { subject: "Social Studies", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-010",
      name: "Ishrat Jahan",
      class: "7",
      section: "B",
      roll: "03",
      gender: "Female",
      dob: "2012-07-22",
      bloodGroup: "B-",
      classTeacher: "Mr. Jahangir Alam",
      email: "ishrat.jahan@student.bornomala.edu.bd",
      phone: "+880 1766-123456",
      address: "House 34, Lake Road, Gulshan 1, Dhaka",
      avatarColor: "#d946ef",
      avatarInitial: "IJ",
      attendance: 92.8,
      feeStatus: "paid",
      guardian: {
        name: "Mrs. Syeda Jahanara",
        relation: "Mother",
        phone: "+880 1766-990011",
        email: "jahanara.syeda@unicef.org",
        occupation: "Program Coordinator, UNICEF"
      },
      attendanceMonthly: [
        { month: "January", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "February", present: 20, absent: 1, late: 1, total: 22, rate: 90.9 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "June", present: 20, absent: 1, late: 1, total: 22, rate: 90.9 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 85, total: 100, percentage: 85.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84.0, grade: "A+" },
        { subject: "Social Studies", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-011",
      name: "Samira Khanom",
      class: "8",
      section: "B",
      roll: "11",
      gender: "Female",
      dob: "2011-10-10",
      bloodGroup: "O+",
      classTeacher: "Ms. Rumana Parvin",
      email: "samira.khanom@student.bornomala.edu.bd",
      phone: "+880 1877-234567",
      address: "Road 9, Sector 7, Uttara, Dhaka",
      avatarColor: "#a855f7",
      avatarInitial: "SK",
      attendance: 90.2,
      feeStatus: "pending",
      guardian: {
        name: "Md. Shamim Khan",
        relation: "Father",
        phone: "+880 1877-556677",
        email: "shamim.khan@telecom.bd",
        occupation: "General Manager, Teletalk"
      },
      attendanceMonthly: [
        { month: "January", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "February", present: 20, absent: 2, late: 0, total: 22, rate: 90.9 },
        { month: "March", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
        { month: "April", present: 19, absent: 2, late: 0, total: 21, rate: 90.5 },
        { month: "May", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "June", present: 20, absent: 2, late: 0, total: 22, rate: 90.9 },
        { month: "July", present: 21, absent: 2, late: 1, total: 24, rate: 87.5 },
        { month: "August", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
        { month: "September", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
        { month: "October", present: 10, absent: 2, late: 0, total: 12, rate: 83.3 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 79, total: 100, percentage: 79.0, grade: "A" },
        { subject: "English", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 76, total: 100, percentage: 76.0, grade: "A" },
        { subject: "Science", examType: "Half-Yearly", marks: 80, total: 100, percentage: 80.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-012",
      name: "Tanzim Shariar",
      class: "6",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2013-04-05",
      bloodGroup: "A+",
      classTeacher: "Mr. Monirul Islam",
      email: "tanzim.shariar@student.bornomala.edu.bd",
      phone: "+880 1788-345678",
      address: "House 67, Rayerbazar, Dhanmondi, Dhaka",
      avatarColor: "#0284c7",
      avatarInitial: "TS",
      attendance: 95.8,
      feeStatus: "paid",
      guardian: {
        name: "Shariar Mahmud",
        relation: "Father",
        phone: "+880 1788-223344",
        email: "shariar.mahmud@gmail.com",
        occupation: "Senior Officer, BRAC"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 87, total: 100, percentage: 87.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 93, total: 100, percentage: 93.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-013",
      name: "Nusrat Jahan",
      class: "6",
      section: "A",
      roll: "18",
      gender: "Female",
      dob: "2013-09-12",
      bloodGroup: "B+",
      classTeacher: "Mr. Monirul Islam",
      email: "nusrat.jahan@student.bornomala.edu.bd",
      phone: "+880 1999-456789",
      address: "House 21, Zigatola Main Road, Dhaka",
      avatarColor: "#e11d48",
      avatarInitial: "NJ",
      attendance: 94.0,
      feeStatus: "paid",
      guardian: {
        name: "Md. Jahangir Alam",
        relation: "Father",
        phone: "+880 1999-334455",
        email: "jahangir.alam@customs.gov.bd",
        occupation: "Revenue Officer, NBR"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 20, absent: 1, late: 1, total: 22, rate: 90.9 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 85, total: 100, percentage: 85.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 88, total: 100, percentage: 88.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-014",
      name: "Samiur Rahman",
      class: "5",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2014-03-29",
      bloodGroup: "O+",
      classTeacher: "Ms. Dilruba Begum",
      email: "samiur.rahman@student.bornomala.edu.bd",
      phone: "+880 1712-567890",
      address: "House 19, Shankar, Dhanmondi, Dhaka",
      avatarColor: "#14b8a6",
      avatarInitial: "SR",
      attendance: 98.0,
      feeStatus: "paid",
      guardian: {
        name: "Md. Matiur Rahman",
        relation: "Father",
        phone: "+880 1712-998877",
        email: "matiur.rahman@biman.gov.bd",
        occupation: "Flight Engineer, Biman Bangladesh Airlines"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "March", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" },
        { subject: "General Science", examType: "Half-Yearly", marks: 93, total: 100, percentage: 93.0, grade: "A+" },
        { subject: "Social Studies", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-015",
      name: "Afsana Mimi",
      class: "7",
      section: "A",
      roll: "15",
      gender: "Female",
      dob: "2012-12-04",
      bloodGroup: "AB-",
      classTeacher: "Mr. Jahangir Alam",
      email: "afsana.mimi@student.bornomala.edu.bd",
      phone: "+880 1813-678901",
      address: "House 9, Kolabagan 1st Lane, Dhaka",
      avatarColor: "#f43f5e",
      avatarInitial: "AM",
      attendance: 84.5,
      feeStatus: "overdue",
      guardian: {
        name: "Md. Belayet Hossain",
        relation: "Father",
        phone: "+880 1813-889900",
        email: "belayet.trading@gmail.com",
        occupation: "Merchant & Wholesaler"
      },
      attendanceMonthly: [
        { month: "January", present: 20, absent: 3, late: 1, total: 24, rate: 83.3 },
        { month: "February", present: 19, absent: 2, late: 1, total: 22, rate: 86.4 },
        { month: "March", present: 20, absent: 3, late: 1, total: 24, rate: 83.3 },
        { month: "April", present: 18, absent: 2, late: 1, total: 21, rate: 85.7 },
        { month: "May", present: 20, absent: 4, late: 0, total: 24, rate: 83.3 },
        { month: "June", present: 19, absent: 2, late: 1, total: 22, rate: 86.4 },
        { month: "July", present: 20, absent: 3, late: 1, total: 24, rate: 83.3 },
        { month: "August", present: 19, absent: 4, late: 0, total: 23, rate: 82.6 },
        { month: "September", present: 20, absent: 3, late: 0, total: 23, rate: 87.0 },
        { month: "October", present: 9, absent: 3, late: 0, total: 12, rate: 75.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 72, total: 100, percentage: 72.0, grade: "A" },
        { subject: "English", examType: "Half-Yearly", marks: 76, total: 100, percentage: 76.0, grade: "A" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 68, total: 100, percentage: 68.0, grade: "A-" },
        { subject: "Science", examType: "Half-Yearly", marks: 74, total: 100, percentage: 74.0, grade: "A" }
      ]
    },
    {
      id: "BIS-2026-016",
      name: "Zubair Al Mahin",
      class: "4",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2015-05-18",
      bloodGroup: "B+",
      classTeacher: "Ms. Farzana Yeasmin",
      email: "zubair.mahin@student.bornomala.edu.bd",
      phone: "+880 1914-789012",
      address: "House 31, Road 2, Sobhanbagh, Dhaka",
      avatarColor: "#84cc16",
      avatarInitial: "ZM",
      attendance: 96.2,
      feeStatus: "paid",
      guardian: {
        name: "Dr. Mahinur Rashid",
        relation: "Father",
        phone: "+880 1914-556677",
        email: "mahin.rashid@bids.org.bd",
        occupation: "Research Fellow, BIDS"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-017",
      name: "Mariam Binte Tariq",
      class: "4",
      section: "B",
      roll: "03",
      gender: "Female",
      dob: "2015-11-20",
      bloodGroup: "O+",
      classTeacher: "Ms. Farzana Yeasmin",
      email: "mariam.tariq@student.bornomala.edu.bd",
      phone: "+880 1715-890123",
      address: "House 10, Road 11, Dhanmondi, Dhaka",
      avatarColor: "#a21caf",
      avatarInitial: "MT",
      attendance: 97.0,
      feeStatus: "paid",
      guardian: {
        name: "Tariqul Anam",
        relation: "Father",
        phone: "+880 1715-443322",
        email: "tariq.anam@mediacorp.bd",
        occupation: "Creative Director"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 93, total: 100, percentage: 93.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-018",
      name: "Ahnaf Abid",
      class: "3",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2016-04-10",
      bloodGroup: "A+",
      classTeacher: "Ms. Shamsun Nahar",
      email: "ahnaf.abid@student.bornomala.edu.bd",
      phone: "+880 1816-901234",
      address: "House 77, Green Road, Farmgate, Dhaka",
      avatarColor: "#059669",
      avatarInitial: "AA",
      attendance: 95.5,
      feeStatus: "paid",
      guardian: {
        name: "Abid Hossain",
        relation: "Father",
        phone: "+880 1816-113355",
        email: "abid.hossain@square.com.bd",
        occupation: "Product Manager, Square Pharma"
      },
      attendanceMonthly: [
        { month: "January", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 20, absent: 1, late: 0, total: 21, rate: 95.2 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 89, total: 100, percentage: 89.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 93, total: 100, percentage: 93.0, grade: "A+" },
        { subject: "Environment Studies", examType: "Half-Yearly", marks: 90, total: 100, percentage: 90.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-019",
      name: "Rifat Chowdhury",
      class: "6",
      section: "B",
      roll: "19",
      gender: "Male",
      dob: "2013-08-14",
      bloodGroup: "O+",
      classTeacher: "Mr. Monirul Islam",
      email: "rifat.chowdhury@student.bornomala.edu.bd",
      phone: "+880 1917-012345",
      address: "House 4, Lane 6, Jigatola, Dhaka",
      avatarColor: "#64748b",
      avatarInitial: "RC",
      attendance: 87.2,
      feeStatus: "pending",
      guardian: {
        name: "Chowdhury Mizanur Rahman",
        relation: "Father",
        phone: "+880 1917-990088",
        email: "mizan.chy@yahoo.com",
        occupation: "Importer & Exporter"
      },
      attendanceMonthly: [
        { month: "January", present: 21, absent: 2, late: 1, total: 24, rate: 87.5 },
        { month: "February", present: 19, absent: 2, late: 1, total: 22, rate: 86.4 },
        { month: "March", present: 21, absent: 3, late: 0, total: 24, rate: 87.5 },
        { month: "April", present: 19, absent: 1, late: 1, total: 21, rate: 90.5 },
        { month: "May", present: 21, absent: 2, late: 1, total: 24, rate: 87.5 },
        { month: "June", present: 19, absent: 2, late: 1, total: 22, rate: 86.4 },
        { month: "July", present: 21, absent: 2, late: 1, total: 24, rate: 87.5 },
        { month: "August", present: 20, absent: 3, late: 0, total: 23, rate: 87.0 },
        { month: "September", present: 20, absent: 2, late: 1, total: 23, rate: 87.0 },
        { month: "October", present: 10, absent: 2, late: 0, total: 12, rate: 83.3 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 74, total: 100, percentage: 74.0, grade: "A" },
        { subject: "English", examType: "Half-Yearly", marks: 78, total: 100, percentage: 78.0, grade: "A" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 72, total: 100, percentage: 72.0, grade: "A" },
        { subject: "Science", examType: "Half-Yearly", marks: 70, total: 100, percentage: 70.0, grade: "A" }
      ]
    },
    {
      id: "BIS-2026-020",
      name: "Nabila Tabassum",
      class: "3",
      section: "B",
      roll: "02",
      gender: "Female",
      dob: "2016-07-09",
      bloodGroup: "B+",
      classTeacher: "Ms. Shamsun Nahar",
      email: "nabila.tabassum@student.bornomala.edu.bd",
      phone: "+880 1718-123456",
      address: "Flat 5C, Rose Valley, Panthapath, Dhaka",
      avatarColor: "#eab308",
      avatarInitial: "NT",
      attendance: 96.8,
      feeStatus: "paid",
      guardian: {
        name: "Tabassum Jahan",
        relation: "Mother",
        phone: "+880 1718-445566",
        email: "tabassum.jahan@du.ac.bd",
        occupation: "Assistant Professor, Dhaka University"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 92, total: 100, percentage: 92.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "General Science", examType: "Half-Yearly", marks: 91, total: 100, percentage: 91.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-021",
      name: "Sayeed Anjum",
      class: "2",
      section: "A",
      roll: "01",
      gender: "Male",
      dob: "2017-02-11",
      bloodGroup: "O+",
      classTeacher: "Ms. Yasmin Ara",
      email: "sayeed.anjum@student.bornomala.edu.bd",
      phone: "+880 1819-234567",
      address: "House 26, Road 9/A, Dhanmondi, Dhaka",
      avatarColor: "#0284c7",
      avatarInitial: "SA",
      attendance: 98.4,
      feeStatus: "paid",
      guardian: {
        name: "Dr. Anjum Pervez",
        relation: "Father",
        phone: "+880 1819-887766",
        email: "anjum.pervez@bsmmu.edu.bd",
        occupation: "Cardiologist, BSMMU"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "March", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" },
        { subject: "Drawing & Craft", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-022",
      name: "Mahir Faisal",
      class: "5",
      section: "B",
      roll: "22",
      gender: "Male",
      dob: "2014-10-02",
      bloodGroup: "B-",
      classTeacher: "Ms. Dilruba Begum",
      email: "mahir.faisal@student.bornomala.edu.bd",
      phone: "+880 1920-345678",
      address: "House 8, Road 15, Dhanmondi, Dhaka",
      avatarColor: "#7c3aed",
      avatarInitial: "MF",
      attendance: 81.5,
      feeStatus: "overdue",
      guardian: {
        name: "Faisal Mahmud",
        relation: "Father",
        phone: "+880 1920-776655",
        email: "faisal.mahmud@gmail.com",
        occupation: "Contractor"
      },
      attendanceMonthly: [
        { month: "January", present: 20, absent: 3, late: 1, total: 24, rate: 83.3 },
        { month: "February", present: 18, absent: 3, late: 1, total: 22, rate: 81.8 },
        { month: "March", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "April", present: 18, absent: 2, late: 1, total: 21, rate: 85.7 },
        { month: "May", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "June", present: 18, absent: 3, late: 1, total: 22, rate: 81.8 },
        { month: "July", present: 19, absent: 4, late: 1, total: 24, rate: 79.2 },
        { month: "August", present: 19, absent: 4, late: 0, total: 23, rate: 82.6 },
        { month: "September", present: 19, absent: 3, late: 1, total: 23, rate: 82.6 },
        { month: "October", present: 9, absent: 3, late: 0, total: 12, rate: 75.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 66, total: 100, percentage: 66.0, grade: "A-" },
        { subject: "English", examType: "Half-Yearly", marks: 70, total: 100, percentage: 70.0, grade: "A" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 64, total: 100, percentage: 64.0, grade: "A-" },
        { subject: "Science", examType: "Half-Yearly", marks: 68, total: 100, percentage: 68.0, grade: "A-" }
      ]
    },
    {
      id: "BIS-2026-023",
      name: "Anika Bushra",
      class: "1",
      section: "A",
      roll: "01",
      gender: "Female",
      dob: "2018-06-14",
      bloodGroup: "A+",
      classTeacher: "Ms. Shahana Sultana",
      email: "anika.bushra@student.bornomala.edu.bd",
      phone: "+880 1721-456789",
      address: "House 15, Road 6, Dhanmondi, Dhaka",
      avatarColor: "#ec4899",
      avatarInitial: "AB",
      attendance: 98.6,
      feeStatus: "paid",
      guardian: {
        name: "Md. Bushra Rahman",
        relation: "Father",
        phone: "+880 1721-998811",
        email: "bushra.rahman@grameenphone.com",
        occupation: "Lead Architect, Grameenphone"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "March", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "June", present: 22, absent: 0, late: 0, total: 22, rate: 100.0 },
        { month: "July", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" },
        { subject: "Elementary Math", examType: "Half-Yearly", marks: 99, total: 100, percentage: 99.0, grade: "A+" },
        { subject: "Rhymes & Art", examType: "Half-Yearly", marks: 98, total: 100, percentage: 98.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-024",
      name: "Tasnim Zerin",
      class: "4",
      section: "A",
      roll: "07",
      gender: "Female",
      dob: "2015-08-03",
      bloodGroup: "O+",
      classTeacher: "Ms. Farzana Yeasmin",
      email: "tasnim.zerin@student.bornomala.edu.bd",
      phone: "+880 1822-567890",
      address: "House 51, Central Road, Dhaka",
      avatarColor: "#f59e0b",
      avatarInitial: "TZ",
      attendance: 91.2,
      feeStatus: "pending",
      guardian: {
        name: "Md. Zerin Khan",
        relation: "Father",
        phone: "+880 1822-334455",
        email: "zerin.khan@agribank.gov.bd",
        occupation: "Principal Officer, Krishi Bank"
      },
      attendanceMonthly: [
        { month: "January", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "February", present: 20, absent: 2, late: 0, total: 22, rate: 90.9 },
        { month: "March", present: 22, absent: 1, late: 1, total: 24, rate: 91.7 },
        { month: "April", present: 19, absent: 2, late: 0, total: 21, rate: 90.5 },
        { month: "May", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "June", present: 20, absent: 2, late: 0, total: 22, rate: 90.9 },
        { month: "July", present: 22, absent: 2, late: 0, total: 24, rate: 91.7 },
        { month: "August", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
        { month: "September", present: 21, absent: 2, late: 0, total: 23, rate: 91.3 },
        { month: "October", present: 11, absent: 1, late: 0, total: 12, rate: 91.7 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 84, total: 100, percentage: 84.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 82, total: 100, percentage: 82.0, grade: "A+" },
        { subject: "Mathematics", examType: "Half-Yearly", marks: 86, total: 100, percentage: 86.0, grade: "A+" },
        { subject: "Science", examType: "Half-Yearly", marks: 85, total: 100, percentage: 85.0, grade: "A+" }
      ]
    },
    {
      id: "BIS-2026-025",
      name: "Shahriar Imtiaz",
      class: "1",
      section: "B",
      roll: "02",
      gender: "Male",
      dob: "2018-10-16",
      bloodGroup: "B+",
      classTeacher: "Ms. Shahana Sultana",
      email: "shahriar.imtiaz@student.bornomala.edu.bd",
      phone: "+880 1923-678901",
      address: "House 2, Road 4/A, Dhanmondi, Dhaka",
      avatarColor: "#4338ca",
      avatarInitial: "SI",
      attendance: 97.5,
      feeStatus: "paid",
      guardian: {
        name: "Imtiaz Hossain",
        relation: "Father",
        phone: "+880 1923-112233",
        email: "imtiaz.hossain@beximco.net",
        occupation: "General Manager, Beximco Group"
      },
      attendanceMonthly: [
        { month: "January", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "February", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "March", present: 23, absent: 1, late: 0, total: 24, rate: 95.8 },
        { month: "April", present: 21, absent: 0, late: 0, total: 21, rate: 100.0 },
        { month: "May", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "June", present: 21, absent: 1, late: 0, total: 22, rate: 95.5 },
        { month: "July", present: 24, absent: 0, late: 0, total: 24, rate: 100.0 },
        { month: "August", present: 23, absent: 0, late: 0, total: 23, rate: 100.0 },
        { month: "September", present: 22, absent: 1, late: 0, total: 23, rate: 95.7 },
        { month: "October", present: 12, absent: 0, late: 0, total: 12, rate: 100.0 }
      ],
      marks: [
        { subject: "Bangla", examType: "Half-Yearly", marks: 95, total: 100, percentage: 95.0, grade: "A+" },
        { subject: "English", examType: "Half-Yearly", marks: 97, total: 100, percentage: 97.0, grade: "A+" },
        { subject: "Elementary Math", examType: "Half-Yearly", marks: 96, total: 100, percentage: 96.0, grade: "A+" },
        { subject: "Rhymes & Art", examType: "Half-Yearly", marks: 94, total: 100, percentage: 94.0, grade: "A+" }
      ]
    }
  ],

  // Teachers List
  teachers: [
    { id: "T-01", name: "Farhan Hossain", designation: "Senior Teacher (Mathematics & Physics)", classTeacher: "Class 10 - Section A", email: "farhan.hossain@bornomala.edu.bd", phone: "+880 1711-001122", experience: "12 Years", qualification: "M.Sc in Applied Mathematics, DU", status: "Active", avatarBg: "#4f46e5" },
    { id: "T-02", name: "Nazneen Akter", designation: "Assistant Headmistress (English)", classTeacher: "Class 10 - Section B", email: "nazneen.akter@bornomala.edu.bd", phone: "+880 1811-002233", experience: "15 Years", qualification: "M.A in English Literature, JU", status: "Active", avatarBg: "#ec4899" },
    { id: "T-03", name: "Shafiqul Alam", designation: "Senior Teacher (Chemistry & Science)", classTeacher: "Class 9 - Section A & B", email: "shafiqul.alam@bornomala.edu.bd", phone: "+880 1911-003344", experience: "10 Years", qualification: "M.Sc in Chemistry, RU", status: "Active", avatarBg: "#10b981" },
    { id: "T-04", name: "Rumana Parvin", designation: "Senior Teacher (Bangla & Literature)", classTeacher: "Class 8 - Section A", email: "rumana.parvin@bornomala.edu.bd", phone: "+880 1722-004455", experience: "8 Years", qualification: "M.A in Bengali Language & Lit, DU", status: "Active", avatarBg: "#f97316" },
    { id: "T-05", name: "Jahangir Alam", designation: "Teacher (ICT & Computer Science)", classTeacher: "Class 7 - Section A", email: "jahangir.alam@bornomala.edu.bd", phone: "+880 1833-005566", experience: "7 Years", qualification: "B.Sc in CSE, BUET", status: "Active", avatarBg: "#06b6d4" },
    { id: "T-06", name: "Monirul Islam", designation: "Teacher (Social Studies & History)", classTeacher: "Class 6 - Section A", email: "monirul.islam@bornomala.edu.bd", phone: "+880 1944-006677", experience: "6 Years", qualification: "M.S.S in Sociology, DU", status: "Active", avatarBg: "#8b5cf6" },
    { id: "T-07", name: "Dilruba Begum", designation: "Primary Wing Coordinator", classTeacher: "Class 5 - Section A", email: "dilruba.begum@bornomala.edu.bd", phone: "+880 1755-007788", experience: "11 Years", qualification: "B.Ed, M.A in Education", status: "Active", avatarBg: "#eab308" },
    { id: "T-08", name: "Farzana Yeasmin", designation: "Assistant Teacher (General Science)", classTeacher: "Class 4 - Section A", email: "farzana.yeasmin@bornomala.edu.bd", phone: "+880 1866-008899", experience: "5 Years", qualification: "B.Sc (Hons) in Botany, DU", status: "Active", avatarBg: "#14b8a6" }
  ],

  // School Classes Overview
  classesList: [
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
  ],

  // School Notice Board
  notices: [
    { id: 1, title: "Annual Science, ICT & Robotics Fair 2026", date: "Oct 14, 2026", category: "Academic", priority: "High", author: "Principal Rahman", content: "All students from Class 6 to Class 10 are invited to submit science and robotics project proposals by October 28, 2026. Attractive trophies and certificates will be awarded." },
    { id: 2, title: "Half-Yearly Examination Routine & Guidelines Published", date: "Oct 12, 2026", category: "Examination", priority: "High", author: "Exam Controller", content: "The schedule for Half-Yearly Examinations 2026 has been published. Admit cards are available in the school portal for students with cleared tuition dues." },
    { id: 3, title: "Parent-Teacher Conference for Classes 8, 9 & 10", date: "Oct 10, 2026", category: "General", priority: "Medium", author: "Academic Coordinator", content: "A special progress review meeting will be held on Saturday, Oct 27 at 3:30 PM in the School Auditorium. Parents are requested to attend on time." },
    { id: 4, title: "Inter-School Football & Cricket Tournament Trials", date: "Oct 05, 2026", category: "Sports", priority: "Medium", author: "Physical Education Dept", content: "Selection trials for the school cricket and football teams will commence from Monday at 4:00 PM on the school playground." },
    { id: 5, title: "Winter Uniform Enforcement Notice", date: "Sep 28, 2026", category: "Notice", priority: "Low", author: "Administration", content: "From November 01, 2026, students must wear the designated navy blue blazer with school crest and official necktie." }
  ],

  // Fee Structures configured by Admin
  feeStructures: [
    { classId: "1-5", category: "Primary (Class 1-5)", tuition: 1500, exam: 500, transport: 800, computer: 300, total: 3100 },
    { classId: "6-8", category: "Junior Secondary (Class 6-8)", tuition: 2000, exam: 600, transport: 900, computer: 400, total: 3900 },
    { classId: "9-10", category: "Secondary (Class 9-10 Science/Arts)", tuition: 2500, exam: 800, transport: 1000, lab: 500, total: 4800 }
  ],

  // Invoices for Accountant and Student/Parent Portals
  accountantInvoices: [
    {
      invoiceId: "INV-2026-1001",
      studentId: "BIS-2026-001",
      studentName: "Rahim Ahmed",
      class: "Class 10",
      section: "A",
      roll: "01",
      month: "October 2026",
      items: [
        { name: "Monthly Tuition Fee", amount: 2500 },
        { name: "Half-Yearly Exam Fee", amount: 800 },
        { name: "Science Lab Fee", amount: 500 },
        { name: "Transport Facility Fee", amount: 1000 }
      ],
      totalAmount: 4800,
      paidAmount: 4800,
      dueAmount: 0,
      status: "paid",
      dueDate: "2026-10-20",
      lastPaymentDate: "2026-10-15"
    },
    {
      invoiceId: "INV-2026-1002",
      studentId: "BIS-2026-003",
      studentName: "Tanvir Hasan",
      class: "Class 10",
      section: "A",
      roll: "03",
      month: "October 2026",
      items: [
        { name: "Monthly Tuition Fee", amount: 2500 },
        { name: "Half-Yearly Exam Fee", amount: 800 },
        { name: "Science Lab Fee", amount: 500 },
        { name: "Transport Facility Fee", amount: 700 }
      ],
      totalAmount: 4500,
      paidAmount: 0,
      dueAmount: 4500,
      status: "pending",
      dueDate: "2026-10-20",
      lastPaymentDate: null
    },
    {
      invoiceId: "INV-2026-1003",
      studentId: "BIS-2026-006",
      studentName: "Kazi Nabil",
      class: "Class 9",
      section: "B",
      roll: "06",
      month: "October 2026",
      items: [
        { name: "Monthly Tuition Fee", amount: 2500 },
        { name: "Examination Fee", amount: 800 },
        { name: "Library & Tech Fee", amount: 900 }
      ],
      totalAmount: 4200,
      paidAmount: 1500,
      dueAmount: 2700,
      status: "partial",
      dueDate: "2026-10-10",
      lastPaymentDate: "2026-10-08"
    },
    {
      invoiceId: "INV-2026-1004",
      studentId: "BIS-2026-024",
      studentName: "Tasnim Zerin",
      class: "Class 4",
      section: "B",
      roll: "07",
      month: "October 2026",
      items: [
        { name: "Monthly Tuition Fee", amount: 1500 },
        { name: "Second Term Exam Fee", amount: 500 },
        { name: "Transport & Activities", amount: 600 }
      ],
      totalAmount: 2600,
      paidAmount: 2600,
      dueAmount: 0,
      status: "paid",
      dueDate: "2026-10-25",
      lastPaymentDate: "2026-10-12"
    }
  ],

  // Recent Confirmed Payments
  paymentHistory: [
    {
      receiptNo: "REC-2026-9810",
      invoiceId: "INV-2026-1001",
      studentId: "BIS-2026-001",
      studentName: "Rahim Ahmed",
      class: "Class 10",
      roll: "01",
      amount: 4800,
      method: "bKash",
      trxId: "BK9X841A7M",
      date: "2026-10-15 11:24 AM",
      receivedBy: "Mr. Akram Khan (Chief Accountant)",
      status: "Confirmed"
    },
    {
      receiptNo: "REC-2026-9809",
      invoiceId: "INV-2026-1004",
      studentId: "BIS-2026-024",
      studentName: "Tasnim Zerin",
      class: "Class 4",
      roll: "07",
      amount: 2600,
      method: "Nagad",
      trxId: "NG8732190B",
      date: "2026-10-12 02:40 PM",
      receivedBy: "Mr. Akram Khan (Chief Accountant)",
      status: "Confirmed"
    },
    {
      receiptNo: "REC-2026-9808",
      invoiceId: "INV-2026-1003",
      studentId: "BIS-2026-006",
      studentName: "Kazi Nabil",
      class: "Class 9",
      roll: "06",
      amount: 1500,
      method: "Cash",
      trxId: "CASH-CNTR-01",
      date: "2026-10-08 10:15 AM",
      receivedBy: "Mr. Akram Khan (Chief Accountant)",
      status: "Confirmed"
    }
  ],

  // Teacher Workload & Assigned Classes (For Mr. Farhan Hossain)
  teacherWorkload: {
    teacherId: "T-01",
    name: "Farhan Hossain",
    designation: "Senior Mathematics & Physics Specialist",
    assignedClasses: [
      { class: "Class 10", section: "A", subject: "Higher Mathematics", studentsCount: 42, isClassTeacher: true, room: "Room 302" },
      { class: "Class 10", section: "B", subject: "General Mathematics", studentsCount: 40, isClassTeacher: false, room: "Room 303" },
      { class: "Class 9", section: "A", subject: "Physics", studentsCount: 38, isClassTeacher: false, room: "Room 205" }
    ],
    todayClasses: [
      { period: "1st Period", time: "08:30 AM - 09:15 AM", class: "Class 10 - Sec A", subject: "Higher Math", room: "Room 302", status: "Completed" },
      { period: "3rd Period", time: "10:05 AM - 10:50 AM", class: "Class 9 - Sec A", subject: "Physics", room: "Room 205", status: "Completed" },
      { period: "5th Period", time: "12:00 PM - 12:45 PM", class: "Class 10 - Sec B", subject: "General Math", room: "Room 303", status: "Upcoming" }
    ],
    // Roster for attendance in Class 10 - Section A
    attendanceRoster: [
      { roll: "01", name: "Rahim Ahmed", status: "P", lastRemarks: "On time" },
      { roll: "02", name: "Karim Uddin", status: "P", lastRemarks: "On time" },
      { roll: "03", name: "Tanvir Hasan", status: "A", lastRemarks: "Uninformed absence" },
      { roll: "04", name: "Nusrat Jahan", status: "P", lastRemarks: "On time" },
      { roll: "05", name: "Sabbir Hossain", status: "L", lastRemarks: "15 min late" },
      { roll: "06", name: "Fatima Tuz Zohra", status: "P", lastRemarks: "On time" },
      { roll: "07", name: "Mehedi Hasan", status: "P", lastRemarks: "On time" },
      { roll: "08", name: "Anika Tabassum", status: "E", lastRemarks: "Medical leave granted" },
      { roll: "09", name: "Zubair Al Mahmud", status: "P", lastRemarks: "On time" },
      { roll: "10", name: "Tasnia Rahman", status: "P", lastRemarks: "On time" }
    ],
    // Marks entry worksheet for Class 10 Higher Mathematics (Half-Yearly 2026)
    marksWorksheet: [
      { roll: "01", name: "Rahim Ahmed", ctMarks: 18, assignMarks: 10, writtenMarks: 67, total: 95, grade: "A+", gpa: 5.0 },
      { roll: "02", name: "Karim Uddin", ctMarks: 15, assignMarks: 9, writtenMarks: 58, total: 82, grade: "A+", gpa: 5.0 },
      { roll: "03", name: "Tanvir Hasan", ctMarks: 12, assignMarks: 8, writtenMarks: 45, total: 65, grade: "A-", gpa: 3.5 },
      { roll: "04", name: "Nusrat Jahan", ctMarks: 17, assignMarks: 10, writtenMarks: 61, total: 88, grade: "A+", gpa: 5.0 },
      { roll: "05", name: "Sabbir Hossain", ctMarks: 10, assignMarks: 7, writtenMarks: 38, total: 55, grade: "B", gpa: 3.0 },
      { roll: "06", name: "Fatima Tuz Zohra", ctMarks: 16, assignMarks: 9, writtenMarks: 53, total: 78, grade: "A", gpa: 4.0 },
      { roll: "07", name: "Mehedi Hasan", ctMarks: 14, assignMarks: 8, writtenMarks: 50, total: 72, grade: "A", gpa: 4.0 },
      { roll: "08", name: "Anika Tabassum", ctMarks: 18, assignMarks: 10, writtenMarks: 63, total: 91, grade: "A+", gpa: 5.0 }
    ],
    // Homework tasks created by teacher
    homeworks: [
      { id: "HW-101", class: "Class 10 - Sec A", subject: "Higher Mathematics", title: "Trigonometric Ratios & Geometric Identities Ex 8.2", deadline: "Oct 22, 2026", submissions: "38/42", status: "Active" },
      { id: "HW-102", class: "Class 9 - Sec A", subject: "Physics", title: "Laws of Motion & Force Vectors Problem Set", deadline: "Oct 24, 2026", submissions: "30/38", status: "Active" },
      { id: "HW-103", class: "Class 10 - Sec B", subject: "General Math", title: "Algebraic Formulae Chapter 3 Revision", deadline: "Oct 18, 2026", submissions: "40/40", status: "Graded" }
    ]
  },

  // Class Routine / Timetable for Class 10 (Section A)
  class10Routine: [
    { period: "1st Period", time: "08:30 - 09:15 AM", subject: "Higher Mathematics", teacher: "Mr. Farhan Hossain", room: "Room 302" },
    { period: "2nd Period", time: "09:15 - 10:00 AM", subject: "Physics", teacher: "Mr. Shafiqul Alam", room: "Lab 01" },
    { period: "Tiffin Break", time: "10:00 - 10:30 AM", subject: "Refreshment Break", teacher: "-", room: "Cafeteria / Ground" },
    { period: "3rd Period", time: "10:30 - 11:15 AM", subject: "English 1st Paper", teacher: "Ms. Nazia Sharmin", room: "Room 302" },
    { period: "4th Period", time: "11:15 - 12:00 PM", subject: "Chemistry", teacher: "Mr. Jahangir Alam", room: "Science Lab" },
    { period: "5th Period", time: "12:00 - 12:45 PM", subject: "Bangla 1st Paper", teacher: "Ms. Dilruba Begum", room: "Room 302" },
    { period: "6th Period", time: "12:45 - 01:30 PM", subject: "Information & Communication Tech", teacher: "Mr. Tanvir Chowdhury", room: "Computer Lab" }
  ],

  // Student Rahim Ahmed's Official Digital Report Card (Class 10)
  studentReportCard: {
    studentId: "BIS-2026-001",
    name: "Rahim Ahmed",
    roll: "01",
    class: "Class 10",
    section: "A",
    examTitle: "Half-Yearly Examination 2026",
    session: "2026-2027",
    datePublished: "October 10, 2026",
    gpa: "5.00",
    overallGrade: "A+",
    meritPosition: "1st out of 82 Students",
    attendanceSummary: "96.5% (138 out of 143 working days)",
    teacherRemarks: "Exemplary academic dedication and outstanding analytical problem-solving skills in Mathematics and Sciences. Well-behaved and demonstrates commendable leadership.",
    subjects: [
      { code: "101", subject: "Bangla", fullMarks: 100, obtained: 88, grade: "A+", gpa: 5.0 },
      { code: "107", subject: "English", fullMarks: 100, obtained: 90, grade: "A+", gpa: 5.0 },
      { code: "109", subject: "General Mathematics", fullMarks: 100, obtained: 98, grade: "A+", gpa: 5.0 },
      { code: "126", subject: "Higher Mathematics", fullMarks: 100, obtained: 95, grade: "A+", gpa: 5.0 },
      { code: "136", subject: "Physics", fullMarks: 100, obtained: 92, grade: "A+", gpa: 5.0 },
      { code: "137", subject: "Chemistry", fullMarks: 100, obtained: 89, grade: "A+", gpa: 5.0 },
      { code: "138", subject: "Biology", fullMarks: 100, obtained: 87, grade: "A+", gpa: 5.0 },
      { code: "154", subject: "Information & Comm. Tech (ICT)", fullMarks: 50, obtained: 48, grade: "A+", gpa: 5.0 },
      { code: "111", subject: "Islam & Moral Education", fullMarks: 100, obtained: 94, grade: "A+", gpa: 5.0 }
    ]
  },

  // Parent Account with Multi-Child Support
  parentAccount: {
    parentId: "PAR-2026-882",
    guardianName: "Md. Kamal Ahmed",
    relation: "Father",
    phone: "+880 1711-987654",
    email: "guardian@bornomala.edu.bd",
    address: "House 42, Road 7/A, Dhanmondi, Dhaka",
    activeChildId: "BIS-2026-001",
    children: [
      {
        studentId: "BIS-2026-001",
        name: "Rahim Ahmed",
        class: "Class 10",
        section: "A",
        roll: "01",
        classTeacher: "Mr. Farhan Hossain (+880 1711-001122)",
        attendanceToday: "Present (Arrived at 08:14 AM)",
        attendanceRate: 96.5,
        lastGpa: "5.00 (A+)",
        dueAmount: 0,
        dueStatus: "Clear"
      },
      {
        studentId: "BIS-2026-024",
        name: "Tasnim Zerin",
        class: "Class 4",
        section: "B",
        roll: "07",
        classTeacher: "Ms. Farzana Yeasmin (+880 1711-445566)",
        attendanceToday: "Present (Arrived at 08:22 AM)",
        attendanceRate: 94.2,
        lastGpa: "4.85 (A)",
        dueAmount: 0,
        dueStatus: "Clear"
      }
    ]
  },

  // Online Admission Applications
  admissionApplications: [
    { appId: "ADM-2026-081", studentName: "Samiul Haque", applyingClass: "Class 6", gender: "Male", guardianName: "Enamul Haque", phone: "+880 1819-334455", date: "2026-10-14", status: "Pending Verification" },
    { appId: "ADM-2026-082", studentName: "Mariam Akter", applyingClass: "Class 1", gender: "Female", guardianName: "Jashim Uddin", phone: "+880 1912-778899", date: "2026-10-15", status: "Approved" },
    { appId: "ADM-2026-083", studentName: "Ayman Sadiq", applyingClass: "Class 9 (Science)", gender: "Male", guardianName: "Dr. Rafiqul Islam", phone: "+880 1715-112233", date: "2026-10-15", status: "Under Review" }
  ],

  // Public Campus Facilities
  publicFacilities: [
    { title: "High-Tech Computer & Robotics Lab", desc: "Equipped with 60+ modern workstations, fiber-optic internet, and IoT kits for programming & STEM training.", icon: "💻" },
    { title: "Integrated Science Laboratories", desc: "Dedicated and safety-certified physics, chemistry, and biology labs for hands-on experimental learning.", icon: "🔬" },
    { title: "Central Digital Library", desc: "Over 15,000 academic, reference, and literary titles plus access to international digital journals.", icon: "📚" },
    { title: "Multimedia Smart Classrooms", desc: "Interactive display boards and projection systems in every class to enhance interactive visual pedagogy.", icon: "🖥️" },
    { title: "Spacious Sports Arena & Ground", desc: "Dedicated football and cricket fields, basketball courts, and indoor games for physical wellness.", icon: "⚽" },
    { title: "Safe Campus & Transport Service", desc: "24/7 CCTV surveillance, biometric security checkpoints, and GPS-enabled school bus transportation.", icon: "🚌" }
  ],

  // Public Photo Gallery
  publicGallery: [
    { title: "Annual Prize Giving Ceremony", category: "Events", image: "assets/page 1.png" },
    { title: "Robotics & Innovation Showcase", category: "Science", image: "assets/video_thumbnail.jpg" },
    { title: "Inter-House Cricket Championship", category: "Sports", image: "assets/page 1.png" },
    { title: "Language Movement Day Observance", category: "Culture", image: "assets/video_thumbnail.jpg" }
  ]
};

// Initialize localStorage if empty
if (!localStorage.getItem("bornomala_students")) {
  localStorage.setItem("bornomala_students", JSON.stringify(INITIAL_DATA.students));
}
if (!localStorage.getItem("bornomala_teachers")) {
  localStorage.setItem("bornomala_teachers", JSON.stringify(INITIAL_DATA.teachers));
}
if (!localStorage.getItem("bornomala_notices")) {
  localStorage.setItem("bornomala_notices", JSON.stringify(INITIAL_DATA.notices));
}
if (!localStorage.getItem("bornomala_invoices")) {
  localStorage.setItem("bornomala_invoices", JSON.stringify(INITIAL_DATA.accountantInvoices));
}
if (!localStorage.getItem("bornomala_payments")) {
  localStorage.setItem("bornomala_payments", JSON.stringify(INITIAL_DATA.paymentHistory));
}

