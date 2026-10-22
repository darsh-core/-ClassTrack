# LyticLearn ERP — Multi-Tenant School Management ERP SaaS

[![Company](https://img.shields.io/badge/Company-Lytic-0284c7.svg)](https://lytic.com)
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20Android%20Native-0f172a.svg)](#)
[![Stack](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express%20%7C%20PostgreSQL-334155.svg)](#)

**LyticLearn ERP** is an enterprise-grade, secure, multi-tenant School Management ERP SaaS developed under **Lytic**. The platform is architected to serve multiple independent educational institutions, ensuring strict tenant isolation, role-based access control (RBAC), and modular school administration.

---

## 1. Architectural Highlights

- **Multi-Tenant Database Isolation:**
  - **Main Registry Database (`lyticlearn_erp_main`):** Houses the central platform records, institute metadata, module catalog, subscription tiers, and the database registry.
  - **School Tenant Database (`school_erp_template`):** Dedicated schema containing student records, staff, classes, sections, attendance, timetable, examinations, marks, homework, fees, invoices, payments, and leaves.
  - **Dynamic Tenant Resolver (`backend/src/services/instituteDatabaseService.js`):** Validates the tenant status, verifies `database_registry` readiness, enforces a server-side database allowlist, and dynamically pools PostgreSQL connections without exposing database credentials to the client.
- **Cross-Platform Access:**
  - **Web Application (`apps/web`):** Built with React, Vite, React Router, Lucide React icons, and a Slate/Teal/Navy design system. Fully responsive across desktop, tablet, and mobile browsers.
  - **Native Android Application (`apps/mobile/LyticLearnMobile`):** Pure React Native CLI application (no Expo) with custom safe-area navigation, role-based bottom tab bars, and dual-mode backend connectivity (USB reverse proxy or Wi-Fi LAN IP).
- **Comprehensive RBAC (Role-Based Access Control):**
  - Tailored operational views and capabilities for **School Admin**, **Principal**, **Teacher**, **Accountant**, **Parent**, and **Student**.

---

## 2. Repository Structure

```text
lyticlearn-erp/
├── apps/
│   ├── web/                          # Responsive React + Vite Web Application
│   │   ├── src/
│   │   │   ├── components/           # Topbar, Sidebar, Modal, Layout, UI Components
│   │   │   ├── context/              # AuthContext (JWT session management)
│   │   │   ├── pages/                # 14 Full Module Pages (Dashboard, Students, Fees, etc.)
│   │   │   ├── services/             # Axios API Client with auto-token injection
│   │   │   └── App.jsx               # Protected Route configuration & Layout wrapper
│   │   ├── package.json
│   │   └── vite.config.js            # Port 5173 with proxy to backend:5001
│   │
│   └── mobile/                       # Native Android Application (React Native CLI)
│       └── LyticLearnMobile/
│           ├── src/
│           │   ├── components/       # BottomTabBar (Role-adaptive bottom bar)
│           │   ├── config/           # apiConfig (USB, LAN, and Emulator URL presets)
│           │   ├── context/          # AuthContext (Mobile authentication state)
│           │   ├── screens/          # 10 Mobile Screens (Dashboard, Attendance, Fees, etc.)
│           │   └── services/         # mobileApi (Lightweight, zero-overhead Fetch client)
│           ├── android/              # Native Gradle & Android Studio project files
│           ├── App.tsx               # Root Navigation Container
│           └── package.json
│
├── backend/                          # Shared Node.js & Express REST Backend
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js           # Main & Template connection pools
│   │   │   └── seedInitialData.js    # Idempotent database seeder
│   │   ├── controllers/              # 13 Dedicated ERP Module Controllers
│   │   ├── middleware/               # authenticate, authorize, tenantIsolation, errorHandler
│   │   ├── routes/                   # REST API route modules
│   │   ├── services/
│   │   │   └── instituteDatabaseService.js  # Dynamic multi-tenant pool resolver
│   │   ├── app.js                    # Express app configuration & middleware mounts
│   │   └── server.js                 # Server startup, tenant verification & port binding
│   ├── .env.example                  # Environment variable reference template
│   └── package.json
│
└── database/
    └── migrations/                   # PostgreSQL schema definitions
```

---

## 3. Technology Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Backend API** | Node.js, Express.js | Helmet, CORS, Rate Limiting, JWT, Bcrypt |
| **Databases** | PostgreSQL (`pg` pool) | `lyticlearn_erp_main` & `school_erp_template` |
| **Web Frontend** | React, Vite | React Router, Lucide Icons, Modern CSS |
| **Mobile App** | React Native CLI (v0.87) | Android-first, USB debugging, LAN Wi-Fi switch |
| **Authentication**| JWT (JSON Web Tokens) | Bearer Token, Role validation, Institute claim |

---

## 4. Default Seeded Accounts & Credentials

The seed utility initializes standard test accounts within the active institute:
- **Institute Name:** ViviDarsh Public School
- **Institute Code:** `VIVIDARSH001`
- **Institute UUID:** `ca684af8-c17c-4062-98b0-bb56fdce8861`

| Role | Email Address | Password | Permissions & Views |
| :--- | :--- | :--- | :--- |
| **School Administrator** | `vividarshadmin@example.com` | `Admin@Lytic2026!` | Full administrative control across all 13 modules |
| **Teacher** | `teacher.sharma@example.com` | `Admin@Lytic2026!` | Class attendance, marks entry, homework, schedule |
| **Parent** | `parent.patel@example.com` | `Admin@Lytic2026!` | Child's academic record, attendance, fee invoices |
| **Accountant** | `accountant@example.com` | `Admin@Lytic2026!` | Fee structures, invoice generation, payment records |

---

## 5. Getting Started & Local Setup

### Step 1: Backend Setup
1. Open terminal and navigate to `backend/`:
   ```bash
   cd backend
   ```
2. Ensure `backend/.env` is configured (see `backend/.env.example`):
   ```env
   PORT=5001
   NODE_ENV=development
   PGHOST=localhost
   PGPORT=5432
   PGUSER=postgres
   PGPASSWORD=your_password
   INSTITUTE_ID=ca684af8-c17c-4062-98b0-bb56fdce8861
   MAIN_DB=lyticlearn_erp_main
   TEMPLATE_DB=school_erp_template
   ```
3. Start the backend:
   ```bash
   node src/server.js
   ```
   *The server binds to port 5001, verifies the database registry, and connects to both PostgreSQL pools.*

---

### Step 2: Web Application Setup
1. In a new terminal window:
   ```bash
   cd apps/web
   npm run dev
   ```
2. Open your browser and navigate to `http://localhost:5173`.
3. Sign in using any of the credentials from Section 4.

---

### Step 3: Android Native Mobile App Setup

The mobile application is built using **React Native CLI** (No Expo). It supports testing on both physical Android devices and the Android Emulator.

#### A. Running on a Physical Android Device via USB
1. Connect your Android phone via USB cable and enable **USB Debugging** in Developer Options.
2. Verify device detection:
   ```bash
   adb devices
   ```
3. Reverse port 5001 so the device can access the Mac backend on `localhost`:
   ```bash
   adb reverse tcp:5001 tcp:5001
   ```
4. Start Metro bundler:
   ```bash
   cd apps/mobile/LyticLearnMobile
   npx react-native start
   ```
5. In another terminal, install and launch the APK:
   ```bash
   cd apps/mobile/LyticLearnMobile
   npx react-native run-android
   ```

#### B. Running on a Physical Android Device via Local Wi-Fi
If not using USB reverse proxy, connect your phone to the same Wi-Fi network as your Mac:
1. Note your Mac LAN IP (e.g., `192.168.1.6`).
2. Open the mobile app. On the Login screen or Profile screen, tap **Change** under Backend Server.
3. Select the **Wi-Fi (192.168.1.6)** preset or type `http://<your-mac-ip>:5001/api`.

#### C. Running on the Android Studio Emulator
1. Launch your Android Virtual Device (AVD).
2. The app automatically detects Android and offers the preset `http://10.0.2.2:5001/api`.

---

## 6. Functional ERP Modules

1. **Dashboard:** Role-specific KPIs. Institutional overview for Admins, financial summary for Accountants, subject assignments for Teachers, student progress for Parents.
2. **Student Information System (SIS):** Admissions, roll numbers, guardian links, contact details, status management.
3. **Teacher & Faculty Management:** Departmental assignments, subject allocations, teacher profiles.
4. **Academics & Curriculum:** Academic years, classes, class sections, subjects, syllabus mapping.
5. **Daily Attendance:** Student attendance sessions with PRESENT, ABSENT, LATE, and EXCUSED markers; section-wise and student-wise attendance percentage reporting.
6. **Class Timetable & Scheduling:** Conflict-free timetable engine that validates teacher overlap and classroom double-booking.
7. **Examinations & Grading:** Exam creation, subject schedules, marks entry, automated total/percentage calculation, and report card generation.
8. **Homework & Assignments:** Assignment creation, due dates, class-level assignment tracking.
9. **Fees & Payments:** Fee structure definitions, student invoice creation, automated invoice status management (`UNPAID`, `PARTIAL`, `PAID`), and payment receipts.
10. **Parents & Guardians:** Parent-student associations, emergency contacts, parent portal access.
11. **Leaves & Approvals:** Teacher and student leave applications, approval/rejection workflows.
12. **Announcements & Notifications:** School-wide and section-targeted announcements with broadcast timestamps.
13. **Reports & Analytics:** Attendance reports, fee collection summaries, academic performance distributions.
14. **Settings:** Institute branding, academic session configuration, operational policies.

---

## 7. Security Best Practices Implemented

- **Password Hashing:** Passwords hashed with `bcrypt` (10 rounds); passwords are never logged or returned in responses.
- **SQL Injection Prevention:** 100% of queries use PostgreSQL parameterized statements (`$1, $2, ...`).
- **Strict Database Mapping:** Tenant databases are verified against server-controlled allowlists before connecting.
- **Helmet & Rate Limiting:** HTTP headers secured against XSS/clickjacking; API endpoints rate-limited to prevent brute-force attacks.
- **Data Protection:** Multi-tenant queries include strict tenant context isolation.

---

© 2026 Lytic. All rights reserved.
