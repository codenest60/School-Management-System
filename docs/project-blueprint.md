# Bornomala Ideal School Management System (SMS & ERP)
## Master Architecture & System Blueprint

This document contains the official architectural blueprint, database schema, route structure, and phased roadmap for Bornomala Ideal School (বর্ণমালা আইডিয়াল স্কুল).

Please refer to the complete artifact at:
`bornomala_school_master_blueprint.md`

### Architecture Summary
- **Public School Portal**: Real-time Dhaka clock, academic calendar, notices, events, faculty directory, online admission application.
- **Enterprise Management Portals**:
  - Super Admin & Admin
  - Accountant (Fee collection, bKash/Nagad/Cash, receipts, due reports)
  - Teacher (Attendance, marks entry, routines, homework)
  - Student (Grades, attendance, fee history, routine)
  - Parent / Guardian (Multi-child switcher, attendance alerts, progress reports)
- **Database Model**: PostgreSQL + Prisma ORM (Decoupled student enrollment, immutable financial transactions, full audit logs).
- **Technology Stack**: React 18/19, TypeScript, Tailwind CSS, Lucide Icons, Node.js, Express, PostgreSQL, Prisma.
