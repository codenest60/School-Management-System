/**
 * Bornomala Ideal School - Core Application Logic
 * Comprehensive School Management System & ERP (K-10)
 * Handles:
 * - Public School Website (Live Dhaka Clock, Interactive Calendar, Admissions, Notices, Faculty, Facilities)
 * - Multi-Role Authentication & Dynamic Switching (Admin, Accountant, Teacher, Student, Parent)
 * - Admin Portal (Dashboard, Students CRUD, 4-Segment Drawer, Teachers, Classes, Fees, Exams)
 * - Accountant Portal (Fee Collection Terminal, bKash/Nagad/Cash, Invoices, Receipts, Dues)
 * - Teacher Portal (Today's Classes, Interactive Daily Attendance Sheet, Marks Gradebook, Homework)
 * - Student Portal (Profile, Period Timetable, Printable Report Card, Fees)
 * - Parent Portal (Multi-Child Switcher, Morning Arrival Alert, Academic Progress, Dues)
 */

// Global Application State
const state = {
  currentRole: "Admin",
  isLoggedIn: false,
  currentView: "dashboard",
  theme: localStorage.getItem("bornomala_theme") || "light",
  
  currentUser: {
    name: "Principal Rahman",
    role: "Administrator",
    email: "admin@bornomala.edu.bd",
    avatar: "PR"
  },

  // Active Datasets (Synced with localStorage)
  students: JSON.parse(localStorage.getItem("bornomala_students")) || INITIAL_DATA.students,
  teachers: JSON.parse(localStorage.getItem("bornomala_teachers")) || INITIAL_DATA.teachers,
  notices: JSON.parse(localStorage.getItem("bornomala_notices")) || INITIAL_DATA.notices,
  invoices: JSON.parse(localStorage.getItem("bornomala_invoices")) || INITIAL_DATA.accountantInvoices,
  payments: JSON.parse(localStorage.getItem("bornomala_payments")) || INITIAL_DATA.paymentHistory,
  teacherWorkload: INITIAL_DATA.teacherWorkload,
  classRoutines: INITIAL_DATA.class10Routine,
  studentReportCard: INITIAL_DATA.studentReportCard,
  parentAccount: INITIAL_DATA.parentAccount,
  
  // Public Calendar State
  publicCalDate: new Date(), // Real-time live date
  
  // Admin Students Filter & Pagination State
  studentFilters: {
    search: "",
    class: "all",
    status: "all"
  },
  pagination: {
    currentPage: 1,
    pageSize: 8
  },
  
  // Selected Student for Drawer
  selectedStudent: null,
  activeDrawerTab: "overview",

  // Accountant Terminal Selected State
  selectedInvoice: null,
  selectedPaymentMethod: "Cash",

  // Parent Portal Active Child
  parentActiveChildId: "BIS-2026-001"
};

// ==========================================================================
// 01. INITIALIZATION & DOM READY
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initDhakaClock();
  initPublicWebsite();
  initRoleTabs();
  initSidebar();
  initGlobalSearch();
  
  // Set default selected student
  if (state.students.length > 0) {
    state.selectedStudent = state.students[0];
  }

  // Set default selected invoice for accountant
  if (state.invoices.length > 0) {
    state.selectedInvoice = state.invoices[1]; // Tanvir Hasan by default
  }

  // Keyboard shortcut (Cmd+K or Ctrl+K for search)
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      const searchInput = document.getElementById("globalSearchInput");
      if (searchInput) searchInput.focus();
    }
  });
});

// ==========================================================================
// 02. REAL-TIME DHAKA CLOCK (Asia/Dhaka BST UTC+6)
// ==========================================================================

function initDhakaClock() {
  updateClockDisplay();
  setInterval(updateClockDisplay, 1000);
}

function updateClockDisplay() {
  const now = new Date();
  
  // Options for Dhaka time
  const timeOptions = {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  };
  
  const dateBnOptions = {
    timeZone: "Asia/Dhaka",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  };

  const timeStr = now.toLocaleTimeString("en-US", timeOptions);
  
  // Bengali Days & Months translation map
  const bnDays = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
  const bnMonths = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  
  // Formatted Dhaka English string
  const enDay = now.toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", weekday: "long" });
  const enMonth = now.toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", month: "short" });
  const enDate = now.toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", day: "numeric", year: "numeric" });
  const enDateFormatted = `${enDay}, ${enMonth} ${enDate}`;

  // Bengali formatted string
  const d = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
  const bnDayStr = bnDays[d.getDay()];
  const bnMonthStr = bnMonths[d.getMonth()];
  const bnNum = (num) => String(num).replace(/[0-9]/g, d => "০১২৩৪৫৬৭৮৯"[d]);
  const bnDateFormatted = `${bnDayStr}, ${bnNum(d.getDate())} ${bnMonthStr} ${bnNum(d.getFullYear())}`;

  // Update DOM elements
  const pubClock = document.getElementById("publicDhakaClock");
  if (pubClock) pubClock.textContent = timeStr;

  const pubDateBn = document.getElementById("publicDhakaDateBn");
  if (pubDateBn) pubDateBn.textContent = bnDateFormatted;

  const pubDateEn = document.getElementById("publicDhakaDateEn");
  if (pubDateEn) pubDateEn.textContent = enDateFormatted;

  const loginClock = document.getElementById("loginClock");
  if (loginClock) loginClock.textContent = timeStr;

  const navClock = document.getElementById("navbarDhakaClock");
  if (navClock) navClock.textContent = timeStr;
}

// ==========================================================================
// 03. THEME MANAGEMENT (Dark / Light)
// ==========================================================================

function initTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  updateThemeIcons();
}

function toggleTheme() {
  state.theme = state.theme === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", state.theme);
  localStorage.setItem("bornomala_theme", state.theme);
  updateThemeIcons();
  
  // Re-render chart canvases if dashboard is active
  if (state.currentView === "dashboard") {
    renderAttendanceOverviewChart();
    renderFeeCollectionChart();
  }
  showToast(`Switched to ${state.theme.toUpperCase()} theme`, "info");
}

function updateThemeIcons() {
  const indicators = document.querySelectorAll(".theme-icon-indicator");
  indicators.forEach(el => {
    el.textContent = state.theme === "dark" ? "☀️" : "🌙";
  });
}

// ==========================================================================
// 04. PUBLIC SCHOOL WEBSITE LOGIC
// ==========================================================================

function initPublicWebsite() {
  renderPublicCalendar();
  renderPublicNotices();

  // Dynamic navbar active underline click tracking
  document.querySelectorAll(".public-nav-links a").forEach(link => {
    link.addEventListener("click", function() {
      document.querySelectorAll(".public-nav-links a").forEach(l => l.classList.remove("active"));
      this.classList.add("active");
    });
  });
}

let publicAutoLogoutTimer = null;

function showPublicWebsite() {
  const pub = document.getElementById("publicWebsite");
  const login = document.getElementById("loginSection");
  const app = document.getElementById("appLayout");
  
  if (pub) pub.style.display = "flex";
  if (login) login.classList.add("hidden");
  if (app) app.classList.add("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });

  // 2-Minute Public Website Auto-Logout for active logged in sessions
  if (state.isLoggedIn) {
    if (publicAutoLogoutTimer) clearTimeout(publicAutoLogoutTimer);
    publicAutoLogoutTimer = setTimeout(() => {
      if (state.isLoggedIn) {
        handleLogout();
        showToast("নিরাপত্তা নোটিশ: পাবলিক ওয়েবসাইটে ২ মিনিট অবস্থান করায় স্বয়ংক্রিয়ভাবে লগআউট হয়েছে।", "warning");
      }
    }, 120000); // 2 minutes (120,000 ms)
  }
}

function showLoginSection(role = "Admin") {
  const pub = document.getElementById("publicWebsite");
  const login = document.getElementById("loginSection");
  const app = document.getElementById("appLayout");
  
  if (pub) pub.style.display = "none";
  if (app) app.classList.add("hidden");
  if (login) {
    login.classList.remove("hidden");
    login.style.display = "flex";
  }

  setLoginRole(role);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function scrollToSection(sectionId) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: "smooth" });
  }
}

// Public Calendar Rendering
function renderPublicCalendar() {
  const grid = document.getElementById("publicCalendarGrid");
  const monthTitle = document.getElementById("publicCalMonthTitle");
  if (!grid || !monthTitle) return;

  const year = state.publicCalDate.getFullYear();
  const month = state.publicCalDate.getMonth();
  
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  monthTitle.textContent = `${monthNames[month]} ${year}`;

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let html = weekdays.map(day => `<div class="public-cal-weekday">${day}</div>`).join("");

  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  // Known events dictionary for October/November 2026
  const events = {
    "2026-10-18": { title: "Debate Championship", type: "meeting", meta: "Sunday, Oct 18 &bull; 11:00 AM &bull; School Auditorium" },
    "2026-10-22": { title: "Half-Yearly Exams Commence", type: "exam", meta: "Thursday, Oct 22 &bull; 10:00 AM - 1:00 PM &bull; Exam Halls 1-3" },
    "2026-10-27": { title: "Parent-Teacher Meeting", type: "meeting", meta: "Tuesday, Oct 27 &bull; 03:30 PM &bull; Conference Hall" },
    "2026-11-05": { title: "Science & Robotics Olympiad", type: "sports", meta: "Thursday, Nov 05 &bull; 09:00 AM &bull; Science Labs" },
    "2026-11-15": { title: "Model Test Exams Class 10", type: "exam", meta: "Sunday, Nov 15 &bull; 10:00 AM &bull; Room 302" },
    "2026-11-20": { title: "Winter Vacation Starts", type: "holiday", meta: "Friday, Nov 20 &bull; School Closed" }
  };

  // Blank slots for previous month
  for (let i = 0; i < firstDayIndex; i++) {
    html += `<div class="public-cal-day" style="opacity:0.3;"></div>`;
  }

  // Days of current month
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const ev = events[dateKey];
    const today = new Date();
    const isToday = (d === today.getDate() && month === today.getMonth() && year === today.getFullYear());
    
    let eventBadge = "";
    if (ev) {
      eventBadge = `<span class="day-event-badge ${ev.type}">${ev.title}</span>`;
    }

    html += `
      <div class="public-cal-day ${isToday ? "today" : ""} ${ev ? "has-event" : ""}" onclick="selectPublicCalEvent('${dateKey}')">
        <span class="day-num">${d} ${isToday ? "<small style='color:var(--primary); font-size:10px;'>● Today</small>" : ""}</span>
        ${eventBadge}
      </div>
    `;
  }

  grid.innerHTML = html;
}

function selectPublicCalEvent(dateKey) {
  const events = {
    "2026-10-18": { title: "Inter-School Debate Championship", type: "meeting", meta: "Sunday, Oct 18 &bull; 11:00 AM &bull; School Auditorium" },
    "2026-10-22": { title: "Half-Yearly Examination Commences", type: "exam", meta: "Thursday, Oct 22 &bull; 10:00 AM - 1:00 PM &bull; Examination Halls 1 & 2" },
    "2026-10-27": { title: "Parent-Teacher Association Meeting", type: "meeting", meta: "Tuesday, Oct 27 &bull; 03:30 PM &bull; Main Conference Hall" },
    "2026-11-05": { title: "Annual Science & ICT Olympiad 2026", type: "sports", meta: "Thursday, Nov 05 &bull; 09:00 AM &bull; High-Tech Labs" },
    "2026-11-15": { title: "Pre-SSC Model Test Examination", type: "exam", meta: "Sunday, Nov 15 &bull; 10:00 AM &bull; Senior Classrooms" },
    "2026-11-20": { title: "Winter Term Break Begins", type: "holiday", meta: "Friday, Nov 20 &bull; Administrative offices open" }
  };

  const ev = events[dateKey] || { title: `Academic Session on ${dateKey}`, type: "meeting", meta: `Normal academic schedule and regular classes &bull; ${dateKey}` };
  
  const titleEl = document.getElementById("calEventTitle");
  const metaEl = document.getElementById("calEventMeta");
  const badgeEl = document.getElementById("calEventBadge");
  
  if (titleEl) titleEl.textContent = ev.title;
  if (metaEl) metaEl.innerHTML = ev.meta;
  if (badgeEl) {
    badgeEl.textContent = ev.type.toUpperCase();
    badgeEl.className = `day-event-badge ${ev.type}`;
  }
}

function prevPublicMonth() {
  state.publicCalDate.setMonth(state.publicCalDate.getMonth() - 1);
  renderPublicCalendar();
}

function nextPublicMonth() {
  state.publicCalDate.setMonth(state.publicCalDate.getMonth() + 1);
  renderPublicCalendar();
}

function resetPublicMonthToday() {
  state.publicCalDate = new Date();
  renderPublicCalendar();
  const today = new Date();
  const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  selectPublicCalEvent(dateKey);
}

// Public Notices
function renderPublicNotices() {
  const container = document.getElementById("publicNoticesList");
  if (!container) return;

  container.innerHTML = state.notices.map(n => `
    <div style="background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radius-lg); padding:24px; box-shadow:var(--shadow-sm); display:flex; justify-content:space-between; align-items:flex-start; gap:20px; flex-wrap:wrap;">
      <div style="max-width:850px;">
        <div style="display:flex; align-items:center; gap:10px; margin-bottom:8px;">
          <span class="badge-pill ${n.priority === 'High' ? 'danger' : 'info'}">${n.category}</span>
          <span style="font-size:13px; color:var(--text-muted);">📅 ${n.date}</span>
          <span style="font-size:13px; color:var(--text-muted);">&bull; By ${n.author}</span>
        </div>
        <h3 style="font-size:18px; font-weight:800; color:var(--text-main); margin-bottom:8px;">${n.title}</h3>
        <p style="font-size:14px; color:var(--text-muted); line-height:1.6; margin:0;">${n.content}</p>
      </div>
      <div>
        <button class="cal-nav-btn" onclick="alert('Downloading official notice attachment: ' + '${n.title}')">
          <span>📥 Download PDF</span>
        </button>
      </div>
    </div>
  `).join("");
}

// Admission Modal & Submission
function openAdmissionModal() {
  const m = document.getElementById("onlineAdmissionModal");
  if (m) m.style.display = "flex";
}

function closeAdmissionModal() {
  const m = document.getElementById("onlineAdmissionModal");
  if (m) m.style.display = "none";
}

function submitAdmissionApplication() {
  const name = document.getElementById("admStudentName").value;
  const cls = document.getElementById("admClass").value;
  const phone = document.getElementById("admPhone").value;
  const trackingId = "ADM-2026-" + Math.floor(1000 + Math.random() * 9000);

  closeAdmissionModal();
  showToast(`Application successfully submitted for ${name} (${cls})! Tracking ID: ${trackingId}`, "success");
}

function submitInquiryForm() {
  const name = document.getElementById("inqName").value;
  document.getElementById("inqName").value = "";
  document.getElementById("inqPhone").value = "";
  document.getElementById("inqMsg").value = "";
  showToast(`Thank you, ${name}! Your inquiry has been sent to Bornomala Admissions Desk.`, "success");
}

// ==========================================================================
// 05. AUTHENTICATION & MULTI-ROLE LOGIC
// ==========================================================================

function initRoleTabs() {
  const roleTabBtns = document.querySelectorAll(".role-tab-btn");
  roleTabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      roleTabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const role = btn.getAttribute("data-role");
      setLoginRole(role);
    });
  });

  const pwdToggle = document.getElementById("togglePasswordBtn");
  if (pwdToggle) {
    pwdToggle.addEventListener("click", () => {
      const pwdInput = document.getElementById("loginPassword");
      if (pwdInput.type === "password") {
        pwdInput.type = "text";
        pwdToggle.textContent = "🙈";
      } else {
        pwdInput.type = "password";
        pwdToggle.textContent = "👁️";
      }
    });
  }
}

function setLoginRole(role) {
  state.currentRole = role;
  
  // Update banner text
  const bannerText = document.getElementById("dynamicRoleText");
  if (bannerText) {
    bannerText.textContent = `Signing in as ${role}`;
  }

  // Update dynamic button text
  const signInBtn = document.getElementById("dynamicSignInBtn");
  if (signInBtn) {
    signInBtn.innerHTML = `<span>Sign In as ${role}</span><span>&rarr;</span>`;
  }

  // Update role tab active highlight
  document.querySelectorAll(".role-tab-btn").forEach(b => {
    b.classList.toggle("active", b.getAttribute("data-role") === role);
  });

  // Pre-fill role credentials
  const emailInput = document.getElementById("loginEmail");
  const pwdInput = document.getElementById("loginPassword");
  
  if (!emailInput || !pwdInput) return;

  if (role === "Admin") {
    emailInput.value = "admin@bornomala.edu.bd";
    pwdInput.value = "admin123";
  } else if (role === "Accountant") {
    emailInput.value = "accounts@bornomala.edu.bd";
    pwdInput.value = "accounts123";
  } else if (role === "Teacher") {
    emailInput.value = "farhan.hossain@bornomala.edu.bd";
    pwdInput.value = "teacher123";
  } else if (role === "Student") {
    emailInput.value = "rahim.ahmed@student.bornomala.edu.bd";
    pwdInput.value = "student123";
  } else if (role === "Parent") {
    emailInput.value = "guardian@bornomala.edu.bd";
    pwdInput.value = "parent123";
  }
}

function quickFillRole(role) {
  setLoginRole(role);
  handleLogin();
}

function handleLogin() {
  state.isLoggedIn = true;

  // Personalize current user object
  if (state.currentRole === "Admin") {
    state.currentUser = { name: "Principal Rahman", role: "Administrator", email: "admin@bornomala.edu.bd", avatar: "PR" };
  } else if (state.currentRole === "Accountant") {
    state.currentUser = { name: "Mr. Akram Khan", role: "Chief Accounts Officer", email: "accounts@bornomala.edu.bd", avatar: "AK" };
  } else if (state.currentRole === "Teacher") {
    state.currentUser = { name: "Mr. Farhan Hossain", role: "Class 10 Lead Faculty", email: "farhan.hossain@bornomala.edu.bd", avatar: "FH" };
  } else if (state.currentRole === "Student") {
    state.currentUser = { name: "Rahim Ahmed", role: "Class 10, Roll 01", email: "rahim.ahmed@student.bornomala.edu.bd", avatar: "RA" };
  } else if (state.currentRole === "Parent") {
    state.currentUser = { name: "Md. Kamal Ahmed", role: "Registered Guardian", email: "guardian@bornomala.edu.bd", avatar: "KA" };
  }

  // Update header role dropdown
  const headerRoleSwitcher = document.getElementById("headerRoleSwitcher");
  if (headerRoleSwitcher) headerRoleSwitcher.value = state.currentRole;

  updateUserDisplay();
  renderSidebarForRole(state.currentRole);

  // Switch to role default view
  if (state.currentRole === "Admin") {
    switchView("dashboard");
  } else if (state.currentRole === "Accountant") {
    switchView("accountant");
  } else if (state.currentRole === "Teacher") {
    switchView("teacher");
  } else if (state.currentRole === "Student") {
    switchView("student");
  } else if (state.currentRole === "Parent") {
    switchView("parent");
  }

  // Transition to App Layout
  const pub = document.getElementById("publicWebsite");
  const login = document.getElementById("loginSection");
  const app = document.getElementById("appLayout");
  
  if (pub) pub.style.display = "none";
  if (login) login.classList.add("hidden");
  if (app) app.classList.remove("hidden");

  showToast(`Welcome, ${state.currentUser.name}! Active Portal: ${state.currentRole}.`, "success");
}

function handleLogout() {
  state.isLoggedIn = false;
  showPublicWebsite();
  showToast("You have been signed out safely.", "info");
}

function changeRoleFromHeader(newRole) {
  state.currentRole = newRole;
  handleLogin();
}

function updateUserDisplay() {
  const avatar = document.getElementById("sidebarUserAvatar");
  const name = document.getElementById("sidebarUserName");
  const role = document.getElementById("sidebarUserRole");
  
  if (avatar) avatar.textContent = state.currentUser.avatar;
  if (name) name.textContent = state.currentUser.name;
  if (role) role.textContent = state.currentUser.role;
}

// Render dynamic sidebar items based on role
function renderSidebarForRole(role) {
  const navContainer = document.getElementById("sidebarNavContainer");
  if (!navContainer) return;

  if (role === "Admin") {
    navContainer.innerHTML = `
      <div class="nav-section-title">Institutional Management</div>
      <div class="nav-item active" data-view="dashboard" onclick="switchView('dashboard')"><span class="nav-icon">📊</span><span class="nav-text">Dashboard</span></div>
      <div class="nav-item" data-view="students" onclick="switchView('students')"><span class="nav-icon">🎓</span><span class="nav-text">Students</span><span class="nav-badge">${state.students.length}</span></div>
      <div class="nav-item" data-view="teachers" onclick="switchView('teachers')"><span class="nav-icon">👨‍🏫</span><span class="nav-text">Teachers & Staff</span></div>
      <div class="nav-item" data-view="classes" onclick="switchView('classes')"><span class="nav-icon">🏫</span><span class="nav-text">Classes & Sections</span></div>
      <div class="nav-item" data-view="attendance" onclick="switchView('attendance')"><span class="nav-icon">📋</span><span class="nav-text">Attendance Registry</span></div>
      <div class="nav-item" data-view="accountant" onclick="switchView('accountant')"><span class="nav-icon">💳</span><span class="nav-text">Finance & Accounts</span></div>
      <div class="nav-item" data-view="exams" onclick="switchView('exams')"><span class="nav-icon">📝</span><span class="nav-text">Examinations</span></div>
      <div class="nav-item" data-view="calendar" onclick="switchView('calendar')"><span class="nav-icon">📅</span><span class="nav-text">Calendar & Events</span></div>
      <div class="nav-item" data-view="notices" onclick="switchView('notices')"><span class="nav-icon">📢</span><span class="nav-text">Notice Board</span></div>
    `;
  } else if (role === "Accountant") {
    navContainer.innerHTML = `
      <div class="nav-section-title">Accounts & Billing</div>
      <div class="nav-item active" data-view="accountant" onclick="switchView('accountant')"><span class="nav-icon">💳</span><span class="nav-text">Fee Collection Terminal</span></div>
      <div class="nav-item" data-view="fees" onclick="switchView('fees')"><span class="nav-icon">📊</span><span class="nav-text">Outstanding Dues</span></div>
      <div class="nav-item" data-view="students" onclick="switchView('students')"><span class="nav-icon">🎓</span><span class="nav-text">Student Directory</span></div>
      <div class="nav-item" data-view="notices" onclick="switchView('notices')"><span class="nav-icon">📢</span><span class="nav-text">School Notices</span></div>
    `;
  } else if (role === "Teacher") {
    navContainer.innerHTML = `
      <div class="nav-section-title">Teacher Portal</div>
      <div class="nav-item active" data-view="teacher" onclick="switchView('teacher')"><span class="nav-icon">👨‍🏫</span><span class="nav-text">My Classes & Roster</span></div>
      <div class="nav-item" data-view="attendance" onclick="switchView('attendance')"><span class="nav-icon">📋</span><span class="nav-text">Attendance Sheet</span></div>
      <div class="nav-item" data-view="exams" onclick="switchView('exams')"><span class="nav-icon">📝</span><span class="nav-text">Exam Gradebook</span></div>
      <div class="nav-item" data-view="calendar" onclick="switchView('calendar')"><span class="nav-icon">📅</span><span class="nav-text">School Calendar</span></div>
      <div class="nav-item" data-view="notices" onclick="switchView('notices')"><span class="nav-icon">📢</span><span class="nav-text">Faculty Notices</span></div>
    `;
  } else if (role === "Student") {
    navContainer.innerHTML = `
      <div class="nav-section-title">Student Portal</div>
      <div class="nav-item active" data-view="student" onclick="switchView('student')"><span class="nav-icon">🎓</span><span class="nav-text">My Academic Profile</span></div>
      <div class="nav-item" onclick="openStudentReportCardModal()"><span class="nav-icon">📄</span><span class="nav-text">My Report Card</span></div>
      <div class="nav-item" data-view="calendar" onclick="switchView('calendar')"><span class="nav-icon">📅</span><span class="nav-text">Class Schedule</span></div>
      <div class="nav-item" data-view="notices" onclick="switchView('notices')"><span class="nav-icon">📢</span><span class="nav-text">Student Notices</span></div>
    `;
  } else if (role === "Parent") {
    navContainer.innerHTML = `
      <div class="nav-section-title">Parent / Guardian Portal</div>
      <div class="nav-item active" data-view="parent" onclick="switchView('parent')"><span class="nav-icon">👨‍👩‍👧</span><span class="nav-text">My Children</span></div>
      <div class="nav-item" onclick="openStudentReportCardModal()"><span class="nav-icon">📊</span><span class="nav-text">Term Report Card</span></div>
      <div class="nav-item" data-view="notices" onclick="switchView('notices')"><span class="nav-icon">📢</span><span class="nav-text">School Circulars</span></div>
      <div class="nav-item" data-view="calendar" onclick="switchView('calendar')"><span class="nav-icon">📅</span><span class="nav-text">School Calendar</span></div>
    `;
  }
}

// ==========================================================================
// 06. SIDEBAR & VIEW SWITCHER
// ==========================================================================

function initSidebar() {
  const sidebar = document.getElementById("appSidebar");
  const collapseBtn = document.getElementById("sidebarCollapseBtn");
  const collapseIcon = document.getElementById("collapseIcon");
  
  if (collapseBtn && sidebar) {
    collapseBtn.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      collapseIcon.textContent = sidebar.classList.contains("collapsed") ? "→" : "←";
    });
  }

  const mobileBtn = document.getElementById("mobileMenuBtn");
  if (mobileBtn && sidebar) {
    mobileBtn.addEventListener("click", () => {
      sidebar.classList.toggle("mobile-open");
    });
  }
}

function switchView(viewName) {
  state.currentView = viewName;

  // Update sidebar active highlights
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.getAttribute("data-view") === viewName);
  });

  // Hide all view containers
  const viewContainers = document.querySelectorAll(".view-container");
  viewContainers.forEach(container => {
    container.style.display = "none";
  });

  // Show target view container
  const viewMap = {
    dashboard: "viewDashboard",
    students: "viewStudents",
    teachers: "viewTeachers",
    classes: "viewClasses",
    attendance: "viewAttendance",
    fees: "viewFees",
    exams: "viewExams",
    calendar: "viewCalendar",
    notices: "viewNotices",
    accountant: "viewAccountant",
    teacher: "viewTeacher",
    student: "viewStudent",
    parent: "viewParent"
  };

  const targetId = viewMap[viewName] || "viewDashboard";
  const targetView = document.getElementById(targetId);
  if (targetView) {
    targetView.style.display = "block";
  }

  // Trigger view specific renderers
  if (viewName === "dashboard") renderDashboard();
  if (viewName === "students") renderStudentsTable();
  if (viewName === "teachers") renderTeachersTable();
  if (viewName === "classes") renderClassesGrid();
  if (viewName === "attendance") renderAttendanceMarkTable();
  if (viewName === "fees") renderFeesTable();
  if (viewName === "exams") renderExamsGrid();
  if (viewName === "calendar") renderFullCalendarView();
  if (viewName === "notices") renderFullNoticesView();
  if (viewName === "accountant") renderAccountantView();
  if (viewName === "teacher") renderTeacherView();
  if (viewName === "student") renderStudentView();
  if (viewName === "parent") renderParentView();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==========================================================================
// 07. ADMIN DASHBOARD VIEW (With Spec Segments 1, 2, 3, 4)
// ==========================================================================

function renderDashboard() {
  renderStatCards();
  renderAttendanceOverviewChart();
  renderFeeCollectionChart();
  renderClassPerformance();
  renderRecentActivities();
  renderUpcomingExams();
  renderPendingFees();
  renderMiniCalendar();
}

function renderStatCards() {
  const statStudents = document.getElementById("statTotalStudents");
  const statTeachers = document.getElementById("statTotalTeachers");
  const statAttendance = document.getElementById("statAttendanceRate");
  const statFees = document.getElementById("statFeeCollection");
  
  if (statStudents) statStudents.textContent = INITIAL_DATA.dashboardMetrics.totalStudents.toLocaleString();
  if (statTeachers) statTeachers.textContent = INITIAL_DATA.dashboardMetrics.totalTeachers;
  if (statAttendance) statAttendance.textContent = INITIAL_DATA.dashboardMetrics.attendanceRate + "%";
  if (statFees) statFees.textContent = "৳ " + INITIAL_DATA.dashboardMetrics.feeCollection.toLocaleString();
}

// Chart 1: Attendance Overview
function renderAttendanceOverviewChart() {
  const canvas = document.getElementById("attendanceChartCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  
  canvas.width = canvas.parentElement.clientWidth || 550;
  canvas.height = 230;

  const data = INITIAL_DATA.attendanceOverview;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const chartW = canvas.width - padding.left - padding.right;
  const chartH = canvas.height - padding.top - padding.bottom;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Background grid lines
  const gridCount = 4;
  ctx.strokeStyle = state.theme === "dark" ? "rgba(255,255,255,0.08)" : "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.fillStyle = state.theme === "dark" ? "#94a3b8" : "#64748b";
  ctx.font = "11px 'Plus Jakarta Sans', sans-serif";

  for (let i = 0; i <= gridCount; i++) {
    const y = padding.top + (chartH / gridCount) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(canvas.width - padding.right, y);
    ctx.stroke();

    const val = Math.round(1500 - (1500 / gridCount) * i);
    ctx.fillText(val, 10, y + 4);
  }

  // Draw Bars
  const barW = chartW / data.length * 0.45;
  const gap = chartW / data.length;

  data.forEach((item, idx) => {
    const x = padding.left + idx * gap + gap * 0.25;
    const h = (item.present / 1500) * chartH;
    const y = padding.top + chartH - h;

    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, "#4f46e5");
    grad.addColorStop(1, "#818cf8");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, h, [6, 6, 0, 0]);
    ctx.fill();

    // Day label
    ctx.fillStyle = state.theme === "dark" ? "#cbd5e1" : "#475569";
    ctx.textAlign = "center";
    ctx.fillText(item.day, x + barW / 2, canvas.height - 12);
  });
}

// Chart 2: Monthly Fee Collection
function renderFeeCollectionChart() {
  const canvas = document.getElementById("feeChartCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  canvas.width = canvas.parentElement.clientWidth || 550;
  canvas.height = 230;

  const data = INITIAL_DATA.feeCollectionMonthly;
  const padding = { top: 20, right: 20, bottom: 40, left: 60 };
  const chartW = canvas.width - padding.left - padding.right;
  const chartH = canvas.height - padding.top - padding.bottom;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const maxVal = 1600000;
  const points = data.map((item, idx) => ({
    x: padding.left + (idx / (data.length - 1)) * chartW,
    y: padding.top + chartH - (item.collected / maxVal) * chartH,
    month: item.month
  }));

  // Target Dashed Line
  ctx.strokeStyle = "#94a3b8";
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  data.forEach((item, idx) => {
    const x = padding.left + (idx / (data.length - 1)) * chartW;
    const y = padding.top + chartH - (item.target / maxVal) * chartH;
    if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Area gradient fill
  const areaGrad = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
  areaGrad.addColorStop(0, "rgba(249, 115, 22, 0.3)");
  areaGrad.addColorStop(1, "rgba(249, 115, 22, 0.0)");

  ctx.fillStyle = areaGrad;
  ctx.beginPath();
  ctx.moveTo(points[0].x, padding.top + chartH);
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
  ctx.closePath();
  ctx.fill();

  // Stroke Curve Line
  ctx.strokeStyle = "#f97316";
  ctx.lineWidth = 3;
  ctx.beginPath();
  points.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  // Dots & Labels
  points.forEach(p => {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = state.theme === "dark" ? "#cbd5e1" : "#475569";
    ctx.textAlign = "center";
    ctx.font = "11px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(p.month, p.x, canvas.height - 12);
  });
}

// Segment 3: Class Performance Bars
function renderClassPerformance() {
  const container = document.getElementById("classPerformanceBars");
  if (!container) return;

  container.innerHTML = INITIAL_DATA.classPerformance.map(cp => `
    <div class="perf-bar-row">
      <span class="class-label">${cp.class}</span>
      <div class="perf-bar-track">
        <div class="perf-bar-fill" style="width: ${cp.avgScore}%;"></div>
      </div>
      <span class="score-label">${cp.avgScore}%</span>
    </div>
  `).join("");
}

// Segment 3: Recent Activity Feed
function renderRecentActivities() {
  const container = document.getElementById("recentActivitiesList");
  if (!container) return;

  container.innerHTML = INITIAL_DATA.recentActivities.map(act => `
    <div class="activity-item">
      <div class="activity-icon-box ${act.type}">${act.icon}</div>
      <div class="activity-details">
        <div class="activity-title">${act.action}</div>
        <div class="activity-meta"><strong>${act.user}</strong> &bull; ${act.time}</div>
      </div>
      ${act.amount ? `<span class="badge-pill active" style="font-size:12px;">${act.amount}</span>` : ""}
    </div>
  `).join("");
}

function refreshActivities() {
  renderRecentActivities();
  showToast("Activity stream refreshed", "info");
}

// Segment 4: Upcoming Exams
function renderUpcomingExams() {
  const container = document.getElementById("upcomingExamsList");
  const countBadge = document.getElementById("upcomingExamsCount");
  if (!container) return;

  if (countBadge) countBadge.textContent = INITIAL_DATA.upcomingExams.length;

  container.innerHTML = INITIAL_DATA.upcomingExams.map(ex => `
    <div class="exam-widget-item">
      <div class="exam-date-badge">
        <span class="day">${ex.date.split(" ")[1].replace(",", "")}</span>
        <span class="month">${ex.date.split(" ")[0]}</span>
      </div>
      <div class="exam-details">
        <h4>${ex.subject} (${ex.class})</h4>
        <p>${ex.title} &bull; ${ex.time}</p>
      </div>
      <span class="badge-pill ${ex.badge}">In ${ex.daysLeft}d</span>
    </div>
  `).join("");
}

// Segment 4: Pending Fees List
function renderPendingFees() {
  const container = document.getElementById("pendingFeesList");
  const countBadge = document.getElementById("pendingFeesTotalCount");
  if (!container) return;

  if (countBadge) countBadge.textContent = INITIAL_DATA.pendingFees.length + " Dues";

  container.innerHTML = INITIAL_DATA.pendingFees.map(pf => `
    <div class="pending-fee-item">
      <div class="pending-avatar" style="background:${pf.avatarBg};">${pf.name.split(" ").map(n=>n[0]).join("")}</div>
      <div class="pending-meta">
        <div class="name">${pf.name} (${pf.class})</div>
        <div class="id">Roll: ${pf.roll} &bull; Due: ${pf.dueDate}</div>
      </div>
      <div style="text-align:right;">
        <div class="amount">৳ ${pf.amount.toLocaleString()}</div>
        <button class="btn-remind" onclick="remindFee('${pf.name}')">Remind</button>
      </div>
    </div>
  `).join("");
}

function remindFee(studentName) {
  showToast(`Automated payment SMS reminder sent to guardian of ${studentName}!`, "success");
}

// Segment 4: Mini Calendar
function renderMiniCalendar() {
  const container = document.getElementById("miniCalendarContainer");
  const sublist = document.getElementById("calendarEventsSublist");
  if (!container) return;

  const days = ["S", "M", "T", "W", "T", "F", "S"];
  let html = `<div class="mini-cal-grid">`;
  html += days.map(d => `<span class="weekday">${d}</span>`).join("");

  for (let i = 1; i <= 31; i++) {
    const isToday = i === 15;
    const hasEvent = [18, 22, 27].includes(i);
    html += `
      <span class="day-cell ${isToday ? 'today' : ''} ${hasEvent ? 'event' : ''}" onclick="selectCalendarDate(${i})">${i}</span>
    `;
  }
  html += `</div>`;
  container.innerHTML = html;

  if (sublist) {
    sublist.innerHTML = INITIAL_DATA.calendarEvents.slice(0, 3).map(ev => `
      <div class="cal-event-pill">
        <span class="date-tag">${ev.day} Oct</span>
        <div class="event-text">
          <strong>${ev.title}</strong>
          <span>${ev.time} &bull; ${ev.location}</span>
        </div>
      </div>
    `).join("");
  }
}

function selectCalendarDate(day) {
  showToast(`Selected October ${day}, 2026`, "info");
}

// ==========================================================================
// 08. ADMIN STUDENTS MANAGEMENT & 4-SEGMENT DRAWER
// ==========================================================================

function renderStudentsTable() {
  const tbody = document.getElementById("studentsTableBody");
  const pageInfo = document.getElementById("studentPageInfo");
  const pageControls = document.getElementById("studentPageControls");
  const totalBadge = document.getElementById("studentsTotalCount");
  if (!tbody) return;

  let filtered = state.students.filter(s => {
    const matchesSearch = state.studentFilters.search === "" ||
      s.name.toLowerCase().includes(state.studentFilters.search.toLowerCase()) ||
      s.id.toLowerCase().includes(state.studentFilters.search.toLowerCase()) ||
      s.roll.includes(state.studentFilters.search);

    const matchesClass = state.studentFilters.class === "all" || s.class === state.studentFilters.class;
    const matchesStatus = state.studentFilters.status === "all" || s.feeStatus === state.studentFilters.status;

    return matchesSearch && matchesClass && matchesStatus;
  });

  if (totalBadge) totalBadge.textContent = state.students.length.toLocaleString();

  const totalPages = Math.ceil(filtered.length / state.pagination.pageSize) || 1;
  const startIdx = (state.pagination.currentPage - 1) * state.pagination.pageSize;
  const pageData = filtered.slice(startIdx, startIdx + state.pagination.pageSize);

  tbody.innerHTML = pageData.map(s => `
    <tr onclick="openStudentDrawer('${s.id}')" style="cursor:pointer;">
      <td>
        <div class="student-name-cell">
          <div class="student-avatar-table" style="background:${s.avatarColor};">${s.avatarInitial}</div>
          <div class="meta">
            <div class="name">${s.name}</div>
            <div class="email">${s.id}</div>
          </div>
        </div>
      </td>
      <td>Class ${s.class} (Sec ${s.section})</td>
      <td><strong>${s.roll}</strong></td>
      <td>
        <div style="display:flex; align-items:center; gap:8px;">
          <div style="width:60px; height:6px; background:#e2e8f0; border-radius:3px; overflow:hidden;">
            <div style="width:${s.attendance}%; height:100%; background:#10b981;"></div>
          </div>
          <span style="font-size:12px; font-weight:700;">${s.attendance}%</span>
        </div>
      </td>
      <td>
        <span class="badge-pill ${s.feeStatus === 'paid' ? 'active' : (s.feeStatus === 'pending' ? 'warning' : 'danger')}">
          ${s.feeStatus.toUpperCase()}
        </span>
      </td>
      <td style="text-align:right;" onclick="event.stopPropagation()">
        <button class="btn-table-action" onclick="openStudentDrawer('${s.id}')" title="View Profile">👁️</button>
        <button class="btn-table-action" onclick="deleteStudent('${s.id}')" title="Delete">🗑️</button>
      </td>
    </tr>
  `).join("");

  if (pageInfo) {
    pageInfo.textContent = `Showing ${filtered.length === 0 ? 0 : startIdx + 1} to ${Math.min(startIdx + state.pagination.pageSize, filtered.length)} of ${filtered.length} students`;
  }

  if (pageControls) {
    let btns = `<button class="page-btn" ${state.pagination.currentPage === 1 ? 'disabled' : ''} onclick="goToStudentPage(${state.pagination.currentPage - 1})">&larr;</button>`;
    for (let p = 1; p <= totalPages; p++) {
      btns += `<button class="page-btn ${state.pagination.currentPage === p ? 'active' : ''}" onclick="goToStudentPage(${p})">${p}</button>`;
    }
    btns += `<button class="page-btn ${state.pagination.currentPage === totalPages ? 'disabled' : ''} onclick="goToStudentPage(${state.pagination.currentPage + 1})">&rarr;</button>`;
    pageControls.innerHTML = btns;
  }
}

function handleStudentSearch(val) {
  state.studentFilters.search = val.trim();
  state.pagination.currentPage = 1;
  renderStudentsTable();
}

function handleClassFilter(val) {
  state.studentFilters.class = val;
  state.pagination.currentPage = 1;
  renderStudentsTable();
}

function handleStatusFilter(val) {
  state.studentFilters.status = val;
  state.pagination.currentPage = 1;
  renderStudentsTable();
}

function goToStudentPage(page) {
  state.pagination.currentPage = page;
  renderStudentsTable();
}

function exportStudentsToCSV() {
  const headers = ["ID", "Name", "Class", "Section", "Roll", "AttendanceRate", "FeeStatus", "GuardianName", "Phone"];
  const rows = state.students.map(s => [
    s.id,
    `"${s.name}"`,
    s.class,
    s.section,
    s.roll,
    s.attendance,
    s.feeStatus,
    `"${s.guardian ? s.guardian.name : ''}"`,
    `"${s.phone || ''}"`
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `bornomala_students_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast("Students exported to CSV successfully", "success");
}

// 4-Segment Drawer Logic
function openStudentDrawer(studentId) {
  const student = state.students.find(s => s.id === studentId);
  if (!student) return;

  state.selectedStudent = student;

  // Header Cover details
  document.getElementById("drawerStudentName").textContent = student.name;
  document.getElementById("drawerStudentAvatar").textContent = student.avatarInitial || student.name.split(" ").map(n=>n[0]).join("");
  document.getElementById("drawerStudentClass").textContent = `Class ${student.class} - Section ${student.section}`;
  document.getElementById("drawerStudentRoll").textContent = `Roll: ${student.roll}`;
  document.getElementById("drawerStudentId").textContent = student.id;

  // Overview Tab
  document.getElementById("dStudentID").textContent = student.id;
  document.getElementById("dStudentRoll").textContent = student.roll;
  document.getElementById("dStudentClassSec").textContent = `Class ${student.class} (Section ${student.section})`;
  document.getElementById("dStudentTeacher").textContent = student.classTeacher || "Mr. Farhan Hossain";
  document.getElementById("dStudentDOB").textContent = student.dob || "2009-04-12";
  document.getElementById("dStudentGender").textContent = student.gender || "Male";
  document.getElementById("dStudentBlood").textContent = student.bloodGroup || "B+";
  document.getElementById("dStudentFeeStatus").innerHTML = `<span class="badge-pill ${student.feeStatus === 'paid' ? 'active' : 'warning'}">${student.feeStatus.toUpperCase()}</span>`;
  document.getElementById("dStudentAddress").textContent = student.address || "Dhanmondi, Dhaka";

  if (student.guardian) {
    document.getElementById("dGuardianName").textContent = student.guardian.name;
    document.getElementById("dGuardianRelation").textContent = student.guardian.relation;
    document.getElementById("dGuardianPhone").textContent = student.guardian.phone;
    document.getElementById("dGuardianEmail").textContent = student.guardian.email || "guardian@bornomala.edu.bd";
  }

  // Attendance Tab
  const attMonthly = student.attendanceMonthly || INITIAL_DATA.students[0].attendanceMonthly;
  document.getElementById("drawerAttendanceTableBody").innerHTML = attMonthly.map(m => `
    <tr>
      <td><strong>${m.month}</strong></td>
      <td><span style="color:#10b981; font-weight:700;">${m.present}</span></td>
      <td><span style="color:#ef4444; font-weight:700;">${m.absent}</span></td>
      <td><span style="color:#f59e0b; font-weight:700;">${m.late}</span></td>
      <td>${m.total}</td>
      <td><span class="badge-pill active">${m.rate}%</span></td>
    </tr>
  `).join("");

  // Marks Tab
  const marksList = student.marks || INITIAL_DATA.students[0].marks;
  document.getElementById("drawerMarksTableBody").innerHTML = marksList.map(mk => `
    <tr>
      <td><strong>${mk.subject}</strong></td>
      <td>${mk.examType}</td>
      <td><strong style="color:var(--primary);">${mk.marks}</strong></td>
      <td>${mk.total}</td>
      <td>${mk.percentage}%</td>
      <td><span class="badge-pill active">${mk.grade}</span></td>
    </tr>
  `).join("");

  // Open Drawer Modal
  const drawer = document.getElementById("studentDetailModal");
  if (drawer) drawer.classList.add("open");
}

function closeStudentDrawer() {
  const drawer = document.getElementById("studentDetailModal");
  if (drawer) drawer.classList.remove("open");
}

function handleDrawerBackdropClick(e) {
  if (e.target.id === "studentDetailModal") {
    closeStudentDrawer();
  }
}

function switchDrawerTab(tabName) {
  state.activeDrawerTab = tabName;
  document.querySelectorAll(".drawer-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
  });
  document.querySelectorAll(".drawer-tab-content .tab-pane").forEach(pane => {
    pane.classList.remove("active");
  });
  const activePane = document.getElementById("drawerTab" + tabName.charAt(0).toUpperCase() + tabName.slice(1));
  if (activePane) activePane.classList.add("active");
}

// Add Student Modal
function openAddStudentModal() {
  const m = document.getElementById("addStudentModal");
  if (m) m.classList.add("open");
}

function closeAddStudentModal() {
  const m = document.getElementById("addStudentModal");
  if (m) m.classList.remove("open");
}

function handleAddStudentSubmit() {
  const name = document.getElementById("newStudentName").value;
  const cls = document.getElementById("newStudentClass").value;
  const sec = document.getElementById("newStudentSection").value;
  const roll = document.getElementById("newStudentRoll").value;
  const gender = document.getElementById("newStudentGender").value;
  const blood = document.getElementById("newStudentBlood").value;
  const gName = document.getElementById("newGuardianName").value;
  const gPhone = document.getElementById("newGuardianPhone").value;
  const address = document.getElementById("newStudentAddress").value;
  const feeStatus = document.getElementById("newStudentFeeStatus").value;
  const attendance = Number(document.getElementById("newStudentAttendance").value) || 95;

  const newId = `BIS-2026-${String(state.students.length + 1).padStart(3, "0")}`;
  const newStudent = {
    id: newId,
    name: name,
    class: cls,
    section: sec,
    roll: roll,
    gender: gender,
    dob: "2010-01-01",
    bloodGroup: blood,
    classTeacher: "Mr. Farhan Hossain",
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@student.bornomala.edu.bd`,
    phone: gPhone,
    address: address,
    avatarColor: "#4f46e5",
    avatarInitial: name.split(" ").map(n => n[0]).slice(0, 2).join(""),
    attendance: attendance,
    feeStatus: feeStatus,
    guardian: {
      name: gName,
      relation: "Parent",
      phone: gPhone,
      email: "guardian@bornomala.edu.bd"
    },
    attendanceMonthly: INITIAL_DATA.students[0].attendanceMonthly,
    marks: INITIAL_DATA.students[0].marks
  };

  state.students.unshift(newStudent);
  localStorage.setItem("bornomala_students", JSON.stringify(state.students));

  closeAddStudentModal();
  renderStudentsTable();
  showToast(`Student ${name} successfully enrolled with ID: ${newId}`, "success");
}

function deleteStudent(id) {
  if (confirm("Are you sure you want to delete this student record?")) {
    state.students = state.students.filter(s => s.id !== id);
    localStorage.setItem("bornomala_students", JSON.stringify(state.students));
    renderStudentsTable();
    showToast("Student record removed successfully", "info");
  }
}

// ==========================================================================
// 09. DEDICATED ACCOUNTANT PORTAL & TERMINAL
// ==========================================================================

function renderAccountantView() {
  const selectEl = document.getElementById("accStudentSelect");
  if (selectEl && state.invoices.length > 0) {
    selectEl.innerHTML = state.invoices.map(inv => `
      <option value="${inv.studentId}" ${state.selectedInvoice && state.selectedInvoice.studentId === inv.studentId ? 'selected' : ''}>
        ${inv.studentName} - ${inv.class} (Roll ${inv.roll}) [Due: ৳${inv.dueAmount.toLocaleString()}]
      </option>
    `).join("");
  }

  handleAccountantStudentChange(state.selectedInvoice ? state.selectedInvoice.studentId : state.invoices[0].studentId);
  renderAccountantReceipts();
}

function handleAccountantStudentChange(studentId) {
  const inv = state.invoices.find(i => i.studentId === studentId) || state.invoices[0];
  state.selectedInvoice = inv;

  const sName = document.getElementById("accStudentName");
  const sMeta = document.getElementById("accStudentMeta");
  const sBadge = document.getElementById("accStudentStatusBadge");
  const total = document.getElementById("accInvoiceTotal");
  const paid = document.getElementById("accInvoicePaid");
  const due = document.getElementById("accInvoiceDue");
  const payInput = document.getElementById("accPayAmount");

  if (sName) sName.textContent = inv.studentName;
  if (sMeta) sMeta.textContent = `${inv.class} &bull; Section ${inv.section} &bull; Roll ${inv.roll} &bull; ID: ${inv.studentId}`;
  if (sBadge) {
    sBadge.textContent = inv.status.toUpperCase();
    sBadge.className = `badge-pill ${inv.status === 'paid' ? 'active' : (inv.status === 'partial' ? 'warning' : 'danger')}`;
  }
  if (total) total.textContent = `৳ ${inv.totalAmount.toLocaleString()}`;
  if (paid) paid.textContent = `৳ ${inv.paidAmount.toLocaleString()}`;
  if (due) due.textContent = `৳ ${inv.dueAmount.toLocaleString()}`;
  if (payInput) payInput.value = inv.dueAmount;
}

function selectPaymentMethod(method, el) {
  state.selectedPaymentMethod = method;
  document.querySelectorAll(".payment-method-btn").forEach(btn => btn.classList.remove("active"));
  if (el) el.classList.add("active");
}

function processFeePayment() {
  if (!state.selectedInvoice) return;

  const payAmount = Number(document.getElementById("accPayAmount").value) || 0;
  if (payAmount <= 0) {
    alert("Please enter a valid payment amount");
    return;
  }

  const trxId = document.getElementById("accTrxId").value || (state.selectedPaymentMethod + "-" + Math.floor(100000 + Math.random() * 900000));
  const receiptNo = "REC-2026-" + Math.floor(9800 + Math.random() * 200);

  // Update invoice
  state.selectedInvoice.paidAmount += payAmount;
  state.selectedInvoice.dueAmount = Math.max(0, state.selectedInvoice.totalAmount - state.selectedInvoice.paidAmount);
  state.selectedInvoice.status = state.selectedInvoice.dueAmount === 0 ? "paid" : "partial";
  state.selectedInvoice.lastPaymentDate = "2026-10-15";

  // Record payment
  const newPayment = {
    receiptNo: receiptNo,
    invoiceId: state.selectedInvoice.invoiceId,
    studentId: state.selectedInvoice.studentId,
    studentName: state.selectedInvoice.studentName,
    class: state.selectedInvoice.class,
    roll: state.selectedInvoice.roll,
    amount: payAmount,
    method: state.selectedPaymentMethod,
    trxId: trxId,
    date: new Date().toLocaleString(),
    receivedBy: "Mr. Akram Khan (Chief Accountant)",
    status: "Confirmed"
  };

  state.payments.unshift(newPayment);
  localStorage.setItem("bornomala_payments", JSON.stringify(state.payments));
  localStorage.setItem("bornomala_invoices", JSON.stringify(state.invoices));

  handleAccountantStudentChange(state.selectedInvoice.studentId);
  renderAccountantReceipts();
  openMoneyReceiptModal(receiptNo);

  showToast(`Payment of ৳${payAmount.toLocaleString()} confirmed via ${state.selectedPaymentMethod}! Receipt: ${receiptNo}`, "success");
}

function renderAccountantReceipts() {
  const tbody = document.getElementById("accReceiptsTableBody");
  if (!tbody) return;

  tbody.innerHTML = state.payments.map(p => `
    <tr>
      <td><strong>${p.receiptNo}</strong></td>
      <td>${p.studentName}</td>
      <td>${p.class} (Roll ${p.roll})</td>
      <td><strong style="color:#16a34a;">৳ ${p.amount.toLocaleString()}</strong></td>
      <td><span class="badge-pill info">${p.method}</span></td>
      <td>${p.date}</td>
      <td>
        <button class="cal-nav-btn" onclick="openMoneyReceiptModal('${p.receiptNo}')">Print Receipt</button>
      </td>
    </tr>
  `).join("");
}

function sendAutomatedFeeReminder() {
  if (!state.selectedInvoice) return;
  showToast(`Automated fee reminder SMS sent to guardian of ${state.selectedInvoice.studentName} for outstanding due ৳${state.selectedInvoice.dueAmount}!`, "success");
}

function printDailyClosingReport() {
  alert("Generating Bornomala Daily Cash & Digital Collection Closing Report for Accounts Audit...");
  window.print();
}

// Money Receipt Modal
function openMoneyReceiptModal(receiptNo) {
  const p = state.payments.find(pay => pay.receiptNo === receiptNo) || state.payments[0];
  if (!p) return;

  document.getElementById("recNumber").textContent = p.receiptNo;
  document.getElementById("recDate").textContent = p.date;
  document.getElementById("recStudentId").textContent = p.studentId;
  document.getElementById("recStudentName").textContent = p.studentName;
  document.getElementById("recClassRoll").textContent = `${p.class} (Roll ${p.roll})`;
  document.getElementById("recMethod").textContent = `${p.method} (${p.trxId})`;
  document.getElementById("recTotalAmount").textContent = `৳ ${p.amount.toLocaleString()}`;

  const m = document.getElementById("moneyReceiptModal");
  if (m) m.style.display = "flex";
}

function closeMoneyReceiptModal() {
  const m = document.getElementById("moneyReceiptModal");
  if (m) m.style.display = "none";
}

// ==========================================================================
// 10. DEDICATED TEACHER PORTAL LOGIC
// ==========================================================================

function renderTeacherView() {
  renderTeacherAttendanceRoster();
  renderTeacherMarksWorksheet();
  renderTeacherHomeworkList();
}

function renderTeacherAttendanceRoster() {
  const tbody = document.getElementById("teacherAttendanceRosterBody");
  if (!tbody) return;

  tbody.innerHTML = state.teacherWorkload.attendanceRoster.map(s => `
    <tr>
      <td><strong>${s.roll}</strong></td>
      <td><strong>${s.name}</strong></td>
      <td>
        <div class="status-toggle-group">
          <button class="status-btn P ${s.status === 'P' ? 'active' : ''}" onclick="toggleTeacherAttendance('${s.roll}', 'P')">P</button>
          <button class="status-btn A ${s.status === 'A' ? 'active' : ''}" onclick="toggleTeacherAttendance('${s.roll}', 'A')">A</button>
          <button class="status-btn L ${s.status === 'L' ? 'active' : ''}" onclick="toggleTeacherAttendance('${s.roll}', 'L')">L</button>
          <button class="status-btn E ${s.status === 'E' ? 'active' : ''}" onclick="toggleTeacherAttendance('${s.roll}', 'E')">E</button>
        </div>
      </td>
      <td style="color:var(--text-muted); font-size:13px;">${s.lastRemarks}</td>
    </tr>
  `).join("");

  updateTeacherAttendanceSummary();
}

function toggleTeacherAttendance(roll, newStatus) {
  const student = state.teacherWorkload.attendanceRoster.find(s => s.roll === roll);
  if (student) {
    student.status = newStatus;
    renderTeacherAttendanceRoster();
  }
}

function markAllPresent() {
  state.teacherWorkload.attendanceRoster.forEach(s => s.status = "P");
  renderTeacherAttendanceRoster();
  showToast("All Class 10 (Section A) students marked Present!", "success");
}

function updateTeacherAttendanceSummary() {
  const summaryEl = document.getElementById("tAttendanceSummary");
  if (!summaryEl) return;

  const roster = state.teacherWorkload.attendanceRoster;
  const pCount = roster.filter(s => s.status === "P").length;
  const aCount = roster.filter(s => s.status === "A").length;
  const lCount = roster.filter(s => s.status === "L").length;

  summaryEl.textContent = `${pCount} Present • ${aCount} Absent • ${lCount} Late`;
}

function saveTeacherAttendanceSheet() {
  showToast("Attendance Sheet for Class 10 (Sec A) successfully saved & locked for today!", "success");
}

// Teacher Marks Worksheet
function renderTeacherMarksWorksheet() {
  const tbody = document.getElementById("teacherMarksTableBody");
  if (!tbody) return;

  tbody.innerHTML = state.teacherWorkload.marksWorksheet.map(m => `
    <tr>
      <td><strong>${m.roll}</strong></td>
      <td>${m.name}</td>
      <td><input type="number" class="form-input" style="width:65px; padding:4px;" value="${m.ctMarks}" max="20" onchange="updateStudentMark('${m.roll}', 'ct', this.value)"></td>
      <td><input type="number" class="form-input" style="width:65px; padding:4px;" value="${m.assignMarks}" max="10" onchange="updateStudentMark('${m.roll}', 'assign', this.value)"></td>
      <td><input type="number" class="form-input" style="width:65px; padding:4px;" value="${m.writtenMarks}" max="70" onchange="updateStudentMark('${m.roll}', 'written', this.value)"></td>
      <td><strong style="color:var(--primary); font-size:15px;">${m.total}</strong></td>
      <td><span class="badge-pill active">${m.grade}</span></td>
      <td><strong>${m.gpa.toFixed(1)}</strong></td>
    </tr>
  `).join("");
}

function updateStudentMark(roll, field, val) {
  const item = state.teacherWorkload.marksWorksheet.find(m => m.roll === roll);
  if (!item) return;

  const numVal = Number(val) || 0;
  if (field === "ct") item.ctMarks = Math.min(20, numVal);
  if (field === "assign") item.assignMarks = Math.min(10, numVal);
  if (field === "written") item.writtenMarks = Math.min(70, numVal);

  item.total = item.ctMarks + item.assignMarks + item.writtenMarks;

  if (item.total >= 80) { item.grade = "A+"; item.gpa = 5.0; }
  else if (item.total >= 70) { item.grade = "A"; item.gpa = 4.0; }
  else if (item.total >= 60) { item.grade = "A-"; item.gpa = 3.5; }
  else if (item.total >= 50) { item.grade = "B"; item.gpa = 3.0; }
  else if (item.total >= 40) { item.grade = "C"; item.gpa = 2.0; }
  else if (item.total >= 33) { item.grade = "D"; item.gpa = 1.0; }
  else { item.grade = "F"; item.gpa = 0.0; }

  renderTeacherMarksWorksheet();
}

function renderTeacherHomeworkList() {
  const container = document.getElementById("teacherHomeworkList");
  if (!container) return;

  container.innerHTML = state.teacherWorkload.homeworks.map(hw => `
    <div style="background:var(--bg-input); border:1px solid var(--border-subtle); border-radius:var(--radius-md); padding:16px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
      <div>
        <span class="badge-pill info" style="margin-bottom:6px;">${hw.class} &bull; ${hw.subject}</span>
        <h4 style="font-size:15px; font-weight:800; color:var(--text-main); margin:4px 0;">${hw.title}</h4>
        <p style="font-size:12px; color:var(--text-muted); margin:0;">Submission Deadline: ${hw.deadline}</p>
      </div>
      <div style="text-align:right;">
        <span style="font-size:13px; font-weight:700; color:#16a34a;">${hw.submissions} Submitted</span>
        <span class="badge-pill active" style="margin-left:8px;">${hw.status}</span>
      </div>
    </div>
  `).join("");
}

// ==========================================================================
// 11. DEDICATED STUDENT PORTAL LOGIC
// ==========================================================================

function renderStudentView() {
  const routineTbody = document.getElementById("studentRoutineTableBody");
  if (routineTbody) {
    routineTbody.innerHTML = state.classRoutines.map(r => `
      <tr>
        <td><strong>${r.period}</strong></td>
        <td>${r.time}</td>
        <td><strong style="color:var(--primary);">${r.subject}</strong></td>
        <td>${r.teacher}</td>
        <td><span class="badge-pill info">${r.room}</span></td>
      </tr>
    `).join("");
  }
}

function openStudentReportCardModal() {
  const tbody = document.getElementById("reportCardTableBody");
  if (tbody) {
    tbody.innerHTML = state.studentReportCard.subjects.map(s => `
      <tr>
        <td>${s.code}</td>
        <td style="text-align:left;"><strong>${s.subject}</strong></td>
        <td>${s.fullMarks}</td>
        <td><strong style="color:#1e40af;">${s.obtained}</strong></td>
        <td><span class="badge-pill active">${s.grade}</span></td>
        <td><strong>${s.gpa.toFixed(2)}</strong></td>
      </tr>
    `).join("");
  }

  const m = document.getElementById("reportCardModal");
  if (m) m.style.display = "flex";
}

function closeStudentReportCardModal() {
  const m = document.getElementById("reportCardModal");
  if (m) m.style.display = "none";
}

// ==========================================================================
// 12. DEDICATED PARENT / GUARDIAN PORTAL LOGIC
// ==========================================================================

function renderParentView() {
  const child = state.parentAccount.children.find(c => c.studentId === state.parentActiveChildId) || state.parentAccount.children[0];

  document.getElementById("parentArrivalTitle").textContent = `${child.name.split(" ")[0]} arrived safely at school today!`;
  document.getElementById("parentArrivalMeta").textContent = `${child.attendanceToday} &bull; ${child.classTeacher}`;
  document.getElementById("parentChildGpa").textContent = child.lastGpa;
  document.getElementById("parentClassTeacherPhone").textContent = child.classTeacher;
  document.getElementById("parentTotalDue").textContent = `৳ ${child.dueAmount.toFixed(2)}`;
}

function switchParentActiveChild(childId, el) {
  state.parentActiveChildId = childId;
  document.querySelectorAll(".child-select-tab").forEach(tab => tab.classList.remove("active"));
  if (el) el.classList.add("active");
  renderParentView();
}

// ==========================================================================
// 13. ADMIN ANCILLARY VIEWS (Teachers, Classes, Exams, Notices)
// ==========================================================================

function renderTeachersTable() {
  const tbody = document.getElementById("teachersTableBody");
  if (!tbody) return;

  tbody.innerHTML = state.teachers.map(t => `
    <tr>
      <td><strong>${t.name}</strong></td>
      <td>${t.designation}</td>
      <td><span class="badge-pill info">${t.classTeacher}</span></td>
      <td>${t.email}</td>
      <td>${t.phone}</td>
      <td><span class="badge-pill active">${t.status}</span></td>
    </tr>
  `).join("");
}

function renderClassesGrid() {
  const container = document.getElementById("classesCardsGrid");
  if (!container) return;

  container.innerHTML = INITIAL_DATA.classesList.map(c => `
    <div style="background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radius-lg); padding:20px; box-shadow:var(--shadow-sm);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 style="font-size:18px; font-weight:800; color:var(--text-main);">${c.name}</h3>
        <span class="badge-pill info">${c.room}</span>
      </div>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:8px;">Class Teacher: <strong>${c.classTeacher}</strong></p>
      <div style="display:flex; justify-content:space-between; font-size:13px; border-top:1px solid var(--divider); padding-top:10px;">
        <span>Sections: <strong>${c.sections.join(", ")}</strong></span>
        <span>Students: <strong style="color:var(--primary);">${c.totalStudents}</strong></span>
      </div>
    </div>
  `).join("");
}

function renderAttendanceMarkTable() {
  const tbody = document.getElementById("attendanceMarkTableBody");
  if (!tbody) return;

  tbody.innerHTML = state.students.slice(0, 10).map(s => `
    <tr>
      <td><strong>${s.roll}</strong></td>
      <td>${s.name}</td>
      <td>Class ${s.class} (${s.section})</td>
      <td><span class="badge-pill active">Present</span></td>
      <td>
        <button class="cal-nav-btn" onclick="showToast('Attendance updated for ${s.name}', 'info')">Toggle</button>
      </td>
    </tr>
  `).join("");
}

function renderFeesTable() {
  const tbody = document.getElementById("feesTableBody");
  if (!tbody) return;

  tbody.innerHTML = state.invoices.map(inv => `
    <tr>
      <td><strong>${inv.studentName}</strong></td>
      <td>${inv.class} (Roll ${inv.roll})</td>
      <td>৳ ${inv.totalAmount.toLocaleString()}</td>
      <td><strong style="color:#16a34a;">৳ ${inv.paidAmount.toLocaleString()}</strong></td>
      <td><span class="badge-pill ${inv.status === 'paid' ? 'active' : 'warning'}">${inv.status.toUpperCase()}</span></td>
      <td>${inv.dueDate}</td>
    </tr>
  `).join("");
}

function renderExamsGrid() {
  const container = document.getElementById("examsGridContainer");
  if (!container) return;

  container.innerHTML = INITIAL_DATA.upcomingExams.map(ex => `
    <div style="background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radius-lg); padding:20px; box-shadow:var(--shadow-sm);">
      <span class="badge-pill ${ex.badge}" style="margin-bottom:8px;">${ex.class}</span>
      <h3 style="font-size:17px; font-weight:800; color:var(--text-main); margin-bottom:6px;">${ex.subject}</h3>
      <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">${ex.title} &bull; ${ex.date}</p>
      <div style="font-size:12px; color:var(--text-muted); border-top:1px solid var(--divider); padding-top:8px;">
        Time: ${ex.time}
      </div>
    </div>
  `).join("");
}

function renderFullCalendarView() {
  const container = document.getElementById("calendarFullContainer");
  if (container) {
    container.innerHTML = `
      <div style="background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radius-xl); padding:32px;">
        <h3 style="margin-bottom:16px;">Bornomala Academic Calendar (Full Term 2026-2027)</h3>
        <div class="students-table-responsive">
          <table class="students-data-table">
            <thead>
              <tr><th>Date</th><th>Event Title</th><th>Type</th><th>Location</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${INITIAL_DATA.calendarEvents.map(e => `
                <tr>
                  <td><strong>${e.date}</strong></td>
                  <td>${e.title}</td>
                  <td><span class="badge-pill ${e.type === 'exam' ? 'danger' : 'info'}">${e.type}</span></td>
                  <td>${e.location}</td>
                  <td><button class="cal-nav-btn" onclick="alert('Event details: ' + '${e.title}')">Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
}

function renderFullNoticesView() {
  const container = document.getElementById("noticesFullList");
  if (container) {
    container.innerHTML = state.notices.map(n => `
      <div style="background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radius-lg); padding:24px; box-shadow:var(--shadow-sm);">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
          <span class="badge-pill ${n.priority === 'High' ? 'danger' : 'info'}">${n.category}</span>
          <span style="font-size:13px; color:var(--text-muted);">${n.date}</span>
        </div>
        <h3 style="font-size:18px; font-weight:800; color:var(--text-main); margin-bottom:8px;">${n.title}</h3>
        <p style="font-size:14px; color:var(--text-muted); line-height:1.6;">${n.content}</p>
      </div>
    `).join("");
  }
}

// Global Search
function initGlobalSearch() {
  const input = document.getElementById("globalSearchInput");
  if (!input) return;

  input.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (query.length > 1) {
      switchView("students");
      const searchBox = document.getElementById("studentSearchInput");
      if (searchBox) {
        searchBox.value = query;
        handleStudentSearch(query);
      }
    }
  });
}

function toggleNotifDropdown() {
  showToast("You have 3 unread administrative notifications.", "info");
}

// Toast System
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;

  const iconMap = {
    success: "✅",
    error: "❌",
    info: "ℹ️",
    warning: "⚠️"
  };

  toast.innerHTML = `
    <span>${iconMap[type] || "ℹ️"}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => {
      if (toast.parentElement) toast.parentElement.removeChild(toast);
    }, 300);
  }, 4000);
}
