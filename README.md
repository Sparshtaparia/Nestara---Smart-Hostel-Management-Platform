# Nestara — Smart Hostel Management Platform

<div align="center">

![Nestara](https://img.shields.io/badge/Nestara-Hostel%20OS-7c3aed?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0xMiAyTDIgN2wxMCA1IDEwLTVMMTIgMnoiLz48L3N2Zz4=)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-AI%20Layer-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)

**A next-generation, AI-powered hostel management system with real-time oversight, biometric kiosk, and multi-role access control.**

</div>

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Features by Role](#features-by-role)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Prerequisites](#prerequisites)
7. [Environment Setup](#environment-setup)
8. [Installation & Running](#installation--running)
9. [API Reference](#api-reference)
10. [Database Schema](#database-schema)
11. [Hostel Structure](#hostel-structure)
12. [AI/ML Services](#aiml-services)
13. [Security Model](#security-model)
14. [Contributing](#contributing)

---

## Overview

Nestara is a full-stack, multi-service hostel management platform built for modern hostels. It replaces paper-based processes with a real-time digital system featuring:

- **Biometric Face Kiosk** for contactless attendance and gate-pass validation
- **AI Security Firewall** (Gemini LLM + anomaly detection) on every API request
- **Role-Based Access Control** (RBAC) across 5 roles: Admin, Warden, Student, Contractor, Guest/Parent
- **Unified Gate Pass Flow** from student request → warden approval → OTP parent verification → kiosk scan
- **Real-time Analytics** with live charts for room occupancy, complaints, fees, and IT issues

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Nestara Platform                         │
│                                                              │
│  ┌──────────────────┐    ┌──────────────────────────────┐   │
│  │  hostelflow-web  │    │      hostelflow-api           │   │
│  │  React + Vite    │◄──►│  Express.js + Prisma ORM     │   │
│  │  Port: 5173      │    │  Port: 4000                  │   │
│  └──────────────────┘    └──────────┬───────────────────┘   │
│                                      │                        │
│                          ┌───────────▼─────────────┐         │
│                          │    hostelflow-ai          │         │
│                          │  FastAPI + DeepFace       │         │
│                          │  + LangChain (Gemini)     │         │
│                          │  Port: 8000               │         │
│                          └──────────────────────────-┘         │
│                                                              │
│  ┌────────────────────────────────────────────────────┐     │
│  │            PostgreSQL Database (Prisma)              │     │
│  └────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Request Flow

```
Browser → React App → Express API → [AI Firewall (1s timeout)] → Route Handler → Prisma → PostgreSQL
                                           ↑
                                    FastAPI AI Service
                                    (Gemini LLM anomaly detection)
```

---

## Features by Role

### 👤 Admin
- Full system analytics dashboard (fees, rooms, complaints, IT issues)
- User provisioning (students, wardens, contractors)
- Hostel & room configuration
- Attendance correction approvals
- IT issues management
- Financial overview (fee collection, penalties, guest house)

### 🏠 Warden
- Live complaint logs with inline status updates
- Leaves & Gate Pass management (approve/reject + notify parents)
- Face Kiosk interface (biometric attendance + vacation validation)
- Student roster with hostel/room assignment
- Mess quality inspection table (status dropdown)
- Penalty issuance (dropdown selection from student roster)
- Monthly printable report
- Attendance correction requests

### 🎓 Student
- Room & hostel overview
- Gate pass request form (in-app UI modal, not browser prompt)
- Attendance history
- Hostel complaints
- Fee receipts
- Mess menu viewer
- Notification center

### 🍽️ Mess Contractor
- Daily quality check submission (with same-day kitchen photo upload)
- Weekly menu management (CRUD)

### 👨‍👩‍👦 Parent / Guest Portal
- OTP-based login via student email
- Visit request / leave request / complaint submission
- Request history tracking

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TailwindCSS (custom), Framer Motion |
| Backend API | Node.js, Express.js v5, Prisma ORM |
| Database | PostgreSQL |
| AI Service | FastAPI, DeepFace (Facenet), LangChain, Gemini 2.5 Flash |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Email | Nodemailer (SMTP) |
| Charts | Recharts |
| Scheduling | node-cron |
| Face Recognition | DeepFace (Facenet model, Euclidean L2) |

---

## Project Structure

```
Hackathon/
├── hostelflow-web/        # React Frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── WardenDashboard.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── ContractorDashboard.jsx
│   │   │   ├── GuestDashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Home.jsx
│   │   │   └── Kiosk.jsx
│   │   └── components/
│   │       ├── Chatbot.jsx
│   │       └── ThemeToggle.jsx
│   ├── index.html
│   └── vite.config.js
│
├── hostelflow-api/        # Node.js Backend
│   ├── index.js           # Entry point + AI Firewall middleware
│   ├── routes.js          # All API routes (~1400 lines)
│   ├── cron.js            # Scheduled jobs (fee reminders, etc.)
│   ├── seed.js            # Database seed (8 hostels, rooms, users)
│   ├── prisma/
│   │   └── schema.prisma  # Full data model
│   └── .env.example       # Environment variable template
│
└── hostelflow-ai/         # Python AI Microservice
    ├── main.py            # FastAPI app
    │   ├── /analyze-anomaly   → LLM security firewall
    │   ├── /generate-insights → RAG warden analytics
    │   ├── /chat              → RBAC-aware AI chatbot
    │   ├── /extract-face      → Facenet embedding extraction
    │   └── /verify-face       → Biometric verification
    └── .env               # GOOGLE_API_KEY
```

---

## Prerequisites

- **Node.js** >= 18.x
- **Python** >= 3.10 (Anaconda recommended)
- **PostgreSQL** >= 14 (running locally or remote)
- A **Google API Key** with Gemini access (for AI features)
- A **Gmail App Password** or SMTP credentials (for email OTPs)

---

## Environment Setup

### 1. API Service (`hostelflow-api/.env`)

Copy `.env.example` to `.env` and fill in your values:

```env
# === DATABASE ===
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/nestara?schema=public"

# === AUTH ===
JWT_SECRET="your-very-long-random-secret-minimum-64-chars"

# === SERVER ===
PORT=4000

# === EMAIL (SMTP) ===
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password   # NOT your Gmail password

# === AI SERVICE ===
AI_SERVICE_URL=http://127.0.0.1:8000
```

> ⚠️ **SMTP_PASS** must be a [Gmail App Password](https://myaccount.google.com/apppasswords), not your regular Gmail password.

### 2. AI Service (`hostelflow-ai/.env`)

```env
GOOGLE_API_KEY=your-gemini-api-key-here
GEMINI_MODEL=gemini-2.5-flash
```

---

## Installation & Running

### Step 1 — Database

```bash
# Create the PostgreSQL database
createdb nestara

# Or using psql:
psql -U postgres -c "CREATE DATABASE nestara;"
```

### Step 2 — API Service

```bash
cd hostelflow-api
npm install

# Push schema to the database
npx prisma db push

# Seed with initial data (8 hostels, 16 rooms, sample users)
node seed.js

# Start the server
node index.js
```

Server starts at `http://localhost:4000`

### Step 3 — AI Microservice

```bash
cd hostelflow-ai

# Create and activate Python environment
conda create -n nestara python=3.10
conda activate nestara

# Install dependencies
pip install fastapi uvicorn deepface langchain langchain-google-genai python-dotenv opencv-python numpy tf-keras

# Start the AI service
uvicorn main:app --reload
```

AI service starts at `http://localhost:8000`

> 💡 The API has a **1-second timeout** on the AI firewall. If the AI service is down, it gracefully falls back to pass-through mode — the API continues to work normally.

### Step 4 — Frontend

```bash
cd hostelflow-web
npm install
npm run dev
```

Frontend starts at `http://localhost:5173`

---

## API Reference

### Auth Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Login (Student/Warden/Admin/Contractor) |
| POST | `/api/auth/signup` | Student self-registration |
| POST | `/api/auth/guest/otp` | Send OTP to parent email |
| POST | `/api/auth/guest/verify` | Verify OTP and get guest JWT |

### Dashboard Aggregation (Single-request data loads)

| Method | Endpoint | Role |
|---|---|---|
| GET | `/api/dashboard/student` | STUDENT |
| GET | `/api/dashboard/warden` | WARDEN |
| GET | `/api/dashboard/admin` | ADMIN |

### Gate Pass Flow

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/gatepasses` | Student creates gate pass request |
| PUT | `/api/gatepasses/:id` | Warden approves/rejects (generates gate code on approval) |
| POST | `/api/gatepasses/:id/notify-parent` | Send gate pass details to parent email |
| POST | `/api/gatepasses/code-entry` | Warden enters gate code (departure/return + auto-penalty) |

### Attendance

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/attendance` | Fetch attendance logs |
| POST | `/api/attendance/correct` | Warden submits correction request |
| PATCH | `/api/admin/attendance-corrections/:id` | Admin approves/rejects correction |

---

## Database Schema

### Core Models

```
Hostel (8 total: BOYS A-E, GIRLS A-C)
  └── Room (assigned to hostel, has roomType, status)
        └── User [STUDENT] (assigned to room → hostel)

User [WARDEN]
  └── assignedHostel (one hostel per warden)

GatePass
  ├── student (User)
  ├── gateCode (generated on WARDEN approval)
  ├── fromDate / toDate
  ├── exitTimestamp / returnTimestamp
  └── parentOtpVerified

Payment (type: FEE | PENALTY | GUEST_HOUSE)
Complaint (status: OPEN → ASSIGNED → IN_PROGRESS → RESOLVED)
Attendance (regular + vacation entries)
MessQualityCheck (contractor daily submissions)
GuestRequest (parent portal submissions)
Notification (per-student alerts)
```

---

## Hostel Structure

| Block | Type | Capacity |
|---|---|---|
| Hostel A (Boys) | BOYS | 2 rooms |
| Hostel B (Boys) | BOYS | 2 rooms |
| Hostel C (Boys) | BOYS | 2 rooms |
| Hostel D (Boys) | BOYS | 2 rooms |
| Hostel E (Boys) | BOYS | 2 rooms |
| Hostel A (Girls) | GIRLS | 2 rooms |
| Hostel B (Girls) | GIRLS | 2 rooms |
| Hostel C (Girls) | GIRLS | 2 rooms |

---

## AI/ML Services

### 1. Security Firewall (`/analyze-anomaly`)
- Invoked on every non-auth API request
- Uses **Gemini 2.5 Flash** via LangChain to detect privilege escalation, scraping, and anomalous payload sizes
- 1-second timeout with graceful pass-through fallback

### 2. Warden Insights (`/generate-insights`)
- RAG-style LLM analysis of complaint data
- Generates plain-language patterns: *"3x spike in plumbing issues in Block B"*

### 3. RBAC Chatbot (`/chat`)
- Role-aware AI assistant
- Reads only the data the user's role is authorized to access
- Refuses to hallucinate or cross role boundaries

### 4. Face Kiosk (`/extract-face`, `/verify-face`)
- **Facenet** model via DeepFace for 128D facial embeddings
- Euclidean L2 distance with threshold `10.0`
- On match → asks: **Regular Attendance** or **Vacation Leave**
- Vacation path validates gate pass code + parent OTP before logging

---

## Security Model

| Layer | Mechanism |
|---|---|
| API Auth | JWT Bearer token (HS256, signed with `JWT_SECRET`) |
| Password Storage | bcryptjs (salt rounds: 10) |
| AI Firewall | Per-request LLM anomaly detection (Gemini) |
| Role Enforcement | Server-side RBAC on every route handler |
| Guest JWT | Short-lived, contains `targetStudentId` for scoped data access |
| Parent OTP | Time-limited 6-digit code sent via SMTP |
| Kitchen Photos | Frontend validates `file.lastModified` to enforce same-day uploads |
| Penalty Auto-trigger | Server-side: checks `returnTimestamp > toDate + 12h` and creates `PENALTY` payment |

---

## Default Seed Credentials

After running `node seed.js`, the following accounts are created:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@nestara.com` | `admin123` |
| Warden (Boys A) | `warden_ba@nestara.com` | `warden123` |
| Student | `student1@nestara.com` | `student123` |
| Contractor | `contractor@nestara.com` | `contractor123` |

> ⚠️ **Change all default passwords immediately in any non-development environment.**

---

## Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'feat: add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

<div align="center">

Built with ❤️ for the Hackathon | **Nestara** — *Where Technology Meets Hostel Life*

</div>
