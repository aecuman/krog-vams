# krog-vams

Visitor Management System (VAMS) focused on a **minimal school deployment MVP**.

## Target Technical Stack

- **Backend:** .NET (ASP.NET Core Web API) for authentication, user management, visitor/visit lifecycle, QR validation, and activity logs.
- **Frontend:** React web application for role-based interfaces (System Admin, School Admin, Guard, Teacher).

## MVP Scope

This MVP supports school onboarding and the core visitor check-in/check-out lifecycle.

### Phase 1: School Enrollment
- System Admin creates a School.
- System Admin assigns an initial School Admin.

### Phase 2: School Operations
- School Admin manages school users (Guard, Teacher).
- Guard handles all gate operations.
- Teacher can pre-register expected visitors/contractors.

## Roles and Permissions

### System Admin
- Create and manage schools.
- Create and manage School Admin accounts.

### School Admin
- Manage school profile and settings.
- Create and manage Guard and Teacher users.
- View school-wide activity logs.

### Guard
- Register walk-in visitors with required fields:
  - Visitor Full Name
  - Contact Phone Number
  - Vehicle License Plate
  - Purpose of Visit
- Scan pre-registered visitor/contractor QR for check-in.
- Scan departing visitor/contractor badge for check-out.
- View activity logs for gate operations.

### Teacher
- Pre-register visitors/contractors linked to students/classes where applicable.

## Core Workflows

### 1) Walk-in Check-in (Guard)
1. Guard opens walk-in form.
2. Guard captures required visitor details.
3. System creates/updates visitor in master visitor list.
4. System creates a visit record with `checked_in_at` and status `IN`.
5. Badge is issued for check-out scan.

### 2) Pre-Registered QR Check-in (Guard)
1. Visitor/contractor presents QR.
2. Guard scans QR.
3. System validates QR and identity reference.
4. System creates/updates visitor in master visitor list.
5. System creates a visit record with status `IN`.

### 3) Check-out (Guard)
1. Guard scans departing visitor/contractor badge.
2. System finds active visit record.
3. System sets `checked_out_at` and status `OUT`.
4. System writes audit activity log entry.

## Minimum Data Model

### User
- id, school_id, role, name, phone/email, status
- authentication fields (password hash, 2FA enabled, 2FA secret reference)

### School
- id, name, status, created_by

### Visitor (Master Visitor List)
- id, school_id, full_name, phone, vehicle_plate, notes

### Visit
- id, school_id, visitor_id, visit_type (`WALK_IN` / `PRE_REGISTERED`)
- purpose, host_teacher_id (optional), qr_token_ref (optional)
- checked_in_at, checked_out_at, status (`IN` / `OUT`)

### Activity Log
- id, school_id, actor_user_id, action, entity_type, entity_id, timestamp, metadata

## QR and Badge Strategy
- Generate QR tokens for pre-registered visitors/contractors.
- Parent/guardian flows can be seeded from student lists and distributed as QR references.
- Keep QR payload minimal; resolve full details server-side for security.
- Use badge scan ID to complete check-out reliably.

## Authentication and Security Baseline
- User management for all roles with role-based access control (RBAC).
- Mandatory 2FA enrollment for privileged users (System Admin, School Admin), recommended for all users.
- Support OTP-based 2FA login verification.
- Persist full audit trail for check-in/check-out and user management actions.
- Minimize stored PII and protect data in transit and at rest.

## Suggested Module Split (.NET + React)

### .NET Backend Modules
- Auth & 2FA
- School & User Management
- Visitor Master List
- Visit Check-in/Check-out
- QR/Badge Validation
- Activity Logging

### React Frontend Modules
- Login + 2FA verification
- System Admin screens (school onboarding)
- School Admin screens (user management)
- Guard screens (walk-in, QR check-in, badge check-out, logs)
- Teacher screens (pre-registration)

## Repository Layout

- `/backend` - ASP.NET Core minimal API for VAMS.
- `/frontend` - React + TypeScript web app for role-based operations.

## Local Development

### Backend (.NET)
```bash
cd /home/runner/work/krog-vams/krog-vams/backend
dotnet restore
dotnet run
```

Backend default API base URL:
- `http://localhost:5062/api` (or the URL shown by `dotnet run`)
- Database: Azure SQL via `ConnectionStrings__AzureSql` (or `AZURE_SQL_CONNECTION_STRING`) environment variable.

Example:
```bash
export ConnectionStrings__AzureSql="Server=tcp:<server>.database.windows.net,1433;Initial Catalog=<database>;Persist Security Info=False;User ID=<user>;******;MultipleActiveResultSets=False;Encrypt=True;TrustServerCertificate=False;Connection Timeout=30;"
```

### Frontend (React)
```bash
cd /home/runner/work/krog-vams/krog-vams/frontend
cp .env.example .env
npm install
npm run dev
```

Frontend default URL:
- `http://localhost:5173`

Set API URL for frontend:
- `VITE_API_BASE_URL=http://localhost:5062/api`
- For deployed frontend, set this to your Azure backend URL, e.g. `https://<app-name>.azurewebsites.net/api`

## Implemented MVP API Endpoints

### Auth
- `POST /api/auth/login` - demo login with optional OTP (`123456`).

### School & User Management
- `GET /api/schools`
- `POST /api/system-admin/schools`
- `GET /api/schools/{schoolId}/users`
- `POST /api/schools/{schoolId}/users`

### Visitors & Visits
- `GET /api/schools/{schoolId}/visitors`
- `POST /api/visitors/pre-register`
- `POST /api/visitors/walkin-checkin`
- `POST /api/visits/qr-checkin`
- `POST /api/visits/badge-checkout`
- `GET /api/schools/{schoolId}/visits`

### Activity Logs
- `GET /api/schools/{schoolId}/activity-logs`

## Deployment

### Frontend to Firebase Hosting
From repository root:
```bash
cd /home/runner/work/krog-vams/krog-vams/frontend
npm install
npm run build
cd /home/runner/work/krog-vams/krog-vams
firebase use <your-firebase-project-id>
firebase deploy --only hosting
```

Files included:
- `/firebase.json` configured to host `frontend/dist`
- `/.firebaserc` placeholder project configuration

### Backend to Azure
#### Option A: App Service (code deploy)
```bash
cd /home/runner/work/krog-vams/krog-vams/backend
dotnet publish -c Release
```
Deploy published output to Azure App Service.
Set App Service setting:
- `ConnectionStrings__AzureSql=<your Azure SQL connection string>`

#### Option B: Container deploy (App Service / Container Apps)
```bash
cd /home/runner/work/krog-vams/krog-vams/backend
docker build -t krog-vams-backend .
```
Use `/backend/Dockerfile` and push the image to Azure Container Registry, then deploy.
Set container environment variable:
- `ConnectionStrings__AzureSql=<your Azure SQL connection string>`
