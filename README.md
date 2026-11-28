# Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল)
### Enterprise School Management System & ERP (Full Production Ready)
**Location:** House 14, Road 5, Dhanmondi, Dhaka - 1205  
**ESTD:** 2000 | **EIIN:** 134215 | **School Code:** BIS-DH-2000

---

## 🌟 Overview
Bornomala Ideal School is a modern, full-stack, enterprise-grade School Management System (SMS) & ERP. It combines a public-facing school portal with five dedicated role-based portals (**Admin**, **Accountant**, **Teacher**, **Student**, and **Parent/Guardian**), powered by a **Next.js (App Router) + Tailwind CSS** frontend, a **Node.js + Express** REST API, and a **MongoDB (Mongoose)** database.

---

## 🚀 Key Features

### 1. Public School Website (`/`)
- **Live Dhaka Clock:** Real-time ticking Bangladesh Standard Time (BST, UTC+6).
- **Interactive Calendar:** Highlights school examinations, inter-school tournaments, and parent-teacher meetings.
- **Hero & Notice Board:** High-priority notices, academic notifications, and event previews.
- **Online Admission Modal:** Direct application submission with auto-generated tracking ID.
- **Faculty & Facilities Showcase:** Interactive tabs for Science Labs, ICT Center, Library, and Sports Ground.

### 2. Multi-Role Authentication & Portals (`/login`)
- **Admin Portal (`/admin`):**
  - KPI Overview: Total Students, Teachers, Staff, Classes, Today's Attendance, Monthly Collections, and Outstanding Dues.
  - Student Management: Search, class filtering, and comprehensive 4-segment Add/Edit Drawer (Basic Info, Academic, Guardian, Health/Emergency).
  - Teacher & Staff Management: Experience, qualifications, assigned classes, and salaries.
  - Academic Class Management: Classes 1 to 10 with section distribution and assigned Class Teachers.
  - Financial Control: Monthly revenue, expense tracking, and invoice breakdown.
  - Notice Board Manager: Create, edit, and publish school-wide announcements.
- **Accountant Portal (`/accountant`):**
  - Fee Collection Terminal: Accept payments via **bKash**, **Nagad**, **Cash**, and **Bank**.
  - Partial, Full, and Advance payments with real-time due calculation.
  - Printable Money Receipt modal with student details and official signature placeholder.
- **Teacher Portal (`/teacher`):**
  - Assigned class routine & today's schedule.
  - Morning Attendance Sheet with **Present (P)**, **Absent (A)**, **Late (L)**, and **Excused (E)** toggles.
  - Half-Yearly examination marks entry worksheet.
- **Student Portal (`/student`):**
  - Academic profile, weekly timetable, attendance rate, and fee status.
  - Printable official Report Card with subject-wise marks, percentage, letter grades (A+, A, etc.), and GPA.
- **Parent / Guardian Portal (`/parent`):**
  - Multi-child switcher (seamlessly toggle between Rahim Ahmed in Class 10 and Tasnim Zerin in Class 4).
  - Morning attendance status alert (e.g. *"Rahim reached school at 8:12 AM"*).
  - Fee dues and online payment shortcut.

---

## 🔑 Demo Login Credentials

The system includes pre-seeded accounts for each role. You can either log in with these credentials or click the **1-click fast-fill demo chips** on the `/login` page:

| Role | Email | Password | Assigned Persona |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@bornomala.edu.bd` | `admin123` | Principal Md. Mizanur Rahman |
| **Accountant** | `accounts@bornomala.edu.bd` | `accounts123` | Mr. Akram Khan (Chief Accountant) |
| **Teacher** | `farhan.hossain@bornomala.edu.bd` | `teacher123` | Mr. Farhan Hossain (Class 10-A) |
| **Student** | `rahim.ahmed@student.bornomala.edu.bd` | `student123` | Rahim Ahmed (Roll 01, Class 10-A) |
| **Parent** | `guardian@bornomala.edu.bd` | `parent123` | Md. Kamal Ahmed (Rahim & Tasnim's Father) |

---

## 🛠️ Tech Stack & Architecture

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons.
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (JSON Web Tokens), bcryptjs.
- **Database:** MongoDB (`mongodb://127.0.0.1:27017/bornomala_school_db`).
- **Resilience Layer:** Next.js API client (`frontend/src/lib/api.ts`) communicates directly with Express REST endpoints (`/api/v1/...`) and includes an automatic in-memory fallback store so the UI is immediately functional even when MongoDB or backend is running offline.

```
Bornomala School/
├── backend/                  # Node.js + Express REST API
│   ├── src/
│   │   ├── config/db.js      # MongoDB Mongoose connection
│   │   ├── controllers/      # Auth, Students, Teachers, Finance, Notices
│   │   ├── middleware/       # JWT Auth & Role-based Guard
│   │   ├── models/           # Mongoose Schemas (User, Student, Teacher, etc.)
│   │   ├── routes/           # REST Endpoints mounted on /api/v1
│   │   ├── seeds/seed.js     # Database seeder
│   │   └── server.js         # Express app entry (Port 5000)
│   ├── .env                  # Port, Mongo URI, JWT Secret
│   └── package.json
├── frontend/                 # Next.js 14 App Router + Tailwind
│   ├── src/
│   │   ├── app/              # Routes: /, /login, /admin, /accountant, /teacher, /student, /parent
│   │   └── lib/api.ts        # Resilient API client & local seed fallback
│   ├── public/               # Logos and images
│   └── package.json
├── index.html                # Standalone vanilla HTML5 prototype (double-click to preview)
├── js/ & css/                # Standalone scripts and styles
├── package.json              # Monorepo root scripts (concurrently)
└── README.md
```

---

## 🚦 How to Run the Project

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on port 27017 (`brew services start mongodb-community` or `mongod`)

### Option 1: Run Both Backend & Frontend Simultaneously (Recommended)
From the root directory:
```bash
# 1. Populate the MongoDB database with seed data
npm run seed

# 2. Start both Express Backend (Port 5000) and Next.js Frontend (Port 3000)
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

### Option 2: Run Separately

#### Start Backend:
```bash
cd backend
npm run seed     # Seeds Users, Students, Teachers, Classes, Invoices, Notices
npm run dev      # Starts on http://localhost:5000
```
Health Check: `http://localhost:5000/api/v1/health`

#### Start Frontend:
```bash
cd frontend
npm run dev      # Starts Next.js on http://localhost:3000
```
Or build for production:
```bash
npm run build
npm start
```

---

### Option 3: Immediate Standalone Browser Preview
If you want to quickly preview the system without running a terminal server, double-click `index.html` in the root folder to view the standalone interactive prototype with all 5 portals and the public site.

---

## 📋 REST API Endpoints Reference

All endpoints are prefixed with `/api/v1`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server health and uptime check |
| `POST` | `/auth/login` | Authenticate and issue JWT token |
| `GET` | `/auth/me` | Current user profile |
| `GET` | `/students` | Get all students (search, class filter, pagination) |
| `POST` | `/students` | Create new student record |
| `PUT` | `/students/:id` | Update student profile |
| `DELETE`| `/students/:id` | Delete student record |
| `GET` | `/teachers` | List all faculty members |
| `POST` | `/teachers` | Add new teacher |
| `GET` | `/finance/invoices` | List invoices and fee statuses |
| `POST` | `/finance/payments`| Record payment (Cash, bKash, Nagad, Bank) |
| `GET` | `/finance/stats` | Today's & monthly revenue stats |
| `GET` | `/notices` | List published school notices |
| `POST` | `/notices` | Post new school notice |
| `POST` | `/admissions/apply`| Submit online admission application |
| `GET` | `/admissions` | Review incoming applications |

---

## 🏫 About Bornomala Ideal School
- **EIIN:** 134215
- **Campus:** House 14, Road 5, Dhanmondi, Dhaka - 1205
- **Phone:** +880 2-9876543 | +880 1711-234567
- **Email:** info@bornomala.edu.bd
- **Academic Programs:** Play to Class 10 (SSC Curriculum in Bangla & English Version)
