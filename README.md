# 💼 HireHub: Job Portal and Recruitment Management System

HireHub is a MERN stack web application that connects **job seekers** and **recruiters** in one place.
Job seekers can search for jobs, apply with their resume and track their application status.
Recruiters can post jobs, see who applied and move candidates through the hiring process.
An **admin** looks after the whole platform.

![Job listings](docs/screenshots/jobs.png)

## The problem

Students and freshers usually hear about jobs from many places: WhatsApp groups, college notice boards and different websites. After applying, they often never hear back and do not know where their application stands. Small companies have the opposite problem: resumes arrive by email, and it is hard to keep track of who was shortlisted or rejected.

HireHub solves this with one simple platform:

- **Job seekers** find jobs, apply in one click and always see the current status of each application.
- **Recruiters** post jobs and manage all applicants in one list.
- **Admins** can block fake users, remove bad job posts and act on reports.

---

## User roles

| Role | What they can do |
|---|---|
| **Job Seeker** | Register, build a profile (skills, experience), upload a PDF resume, search and filter jobs, apply, save jobs, report suspicious jobs, track application status |
| **Recruiter** | Register, create a company profile, post, edit, close and delete jobs, view applicants and their resumes, change application status |
| **Admin** | See platform statistics, block or unblock users, delete any job, review reports and mark them resolved or dismissed |

## Features

1. **Login and registration with JWT.** Passwords are hashed with bcrypt. Each role can only open its own pages and APIs.
2. **Job posts.** Recruiters create, update, close and delete jobs.
3. **Job search.** Search by skill or title, and filter by location, job type, minimum salary and experience. Results are split into pages.
4. **Job applications.** Seekers apply with the resume from their profile or upload a new PDF just for that job. A seeker can apply to the same job only once.
5. **Application tracking.** The statuses are **Applied, Under Review, Shortlisted, Rejected and Selected**. The recruiter changes the status, and the seeker sees it on their dashboard.
6. **Recruiter dashboard.** Shows jobs posted, open jobs and total applicants, and lists every job with its number of applicants.
7. **Job seeker dashboard.** Shows the jobs applied for, their status and the saved jobs.
8. **Admin dashboard.** Shows statistics, users (block or unblock), all jobs (delete) and reports (resolve or dismiss).
9. **Validation and error handling.** Every form is checked in the browser and again on the server. The user sees a clear message for each problem, for example "Password must be at least 6 characters" or "You have already applied for this job".

### Main workflow

```
Register / Login
   ├── Job Seeker → complete profile + upload resume → search jobs → apply → track status
   ├── Recruiter  → create company profile → post job → view applicants → shortlist / reject / select
   └── Admin      → view stats → block users / delete jobs → handle reports
```

---

## Technologies used

| Technology | Purpose |
|---|---|
| **React** (with Vite) | Frontend |
| **React Router** | Page navigation and protected pages |
| **Axios** | Calling the backend API |
| **Node.js** | Backend runtime |
| **Express.js** | REST API |
| **MongoDB** | Database |
| **Mongoose** | Database models and relationships |
| **JWT + bcryptjs** | Login tokens and password hashing |
| **Multer** | Resume (PDF) upload |
| **express-validator** | Checking request data on the server |
| **Jest + Supertest** | API testing |
| **Plain CSS** | Styling |

> **Note on file uploads:** the original plan used Cloudinary for resumes. I used **Multer with local disk storage** so that the project runs without creating a Cloudinary account or adding API keys. Resumes are saved in `server/uploads/resumes`. Moving to Cloudinary later only needs a change in `middleware/upload.js`.

---

## Application architecture

```
┌────────────── React (client) ──────────────┐
│ pages/        one file per screen           │
│ components/   Navbar, JobCard, StatusBadge  │
│ context/      AuthContext (logged-in user)  │
│ api/http.js   axios + adds the JWT token    │
└──────────────────────┬──────────────────────┘
                       │  HTTP / JSON  (/api/...)
┌──────────────────────▼──────────────────────┐
│ Express (server)                             │
│ routes → auth middleware → validators →      │
│ controllers → Mongoose models                │
│ errorHandler: one place for all errors       │
└──────────────────────┬──────────────────────┘
                       │  Mongoose
               ┌───────▼───────┐
               │    MongoDB    │
               └───────────────┘
```

**How one request works**, for example applying to a job:
`POST /api/jobs/:id/apply` → `protect` (checks the JWT) → `authorize('seeker')` (checks the role) → Multer (saves the PDF if one was sent) → validation rules → controller (checks the job is open and not already applied) → saves to MongoDB → JSON response.

### Database collections

| Collection | What it stores | Links to |
|---|---|---|
| **users** | name, email, hashed password, role, phone, skills, experience, resume link, active/blocked | none |
| **companies** | company name, website, location, description | recruiter (users) |
| **jobs** | title, description, skills, location, job type, salary range, experience, Open/Closed | company, recruiter |
| **applications** | resume link, cover letter, status | job, applicant (users) |
| **savedjobs** | which seeker saved which job | user, job |
| **reports** | reason, status (Open / Resolved / Dismissed) | job, reportedBy (users) |

Unique indexes stop duplicates: one application per seeker per job, one saved entry per job, and one report per seeker per job.

### Folder structure

```
hirehub/
├── client/                         # React frontend
│   └── src/
│       ├── api/http.js             # axios setup + error messages
│       ├── context/AuthContext.jsx # login state for the whole app
│       ├── components/             # Navbar, ProtectedRoute, JobCard, StatusBadge, Alert
│       ├── pages/                  # Jobs, JobDetails, Login, Register, Profile
│       │   ├── seeker/             # SeekerDashboardPage
│       │   ├── recruiter/          # RecruiterDashboard, Company, JobForm, Applicants
│       │   └── admin/              # AdminDashboardPage
│       └── utils/format.js         # salary and date formatting
├── server/                         # Express backend
│   ├── src/
│   │   ├── config/                 # database connection, allowed values
│   │   ├── models/                 # User, Company, Job, Application, SavedJob, Report
│   │   ├── middleware/             # auth (JWT + roles), upload (Multer), validate, errorHandler
│   │   ├── validators/             # request validation rules
│   │   ├── controllers/            # the logic for each API
│   │   ├── routes/                 # API routes
│   │   ├── utils/                  # ApiError, asyncHandler, generateToken
│   │   ├── app.js                  # Express app
│   │   ├── server.js               # starts the server
│   │   └── seed.js                 # sample data
│   └── tests/                      # Jest + Supertest tests
├── docs/
│   ├── screenshots/
│   └── CODE0_USAGE.md              # how Code0 was used
└── docker-compose.yml              # optional local MongoDB
```

### API endpoints

Base URL: `http://localhost:5000/api`  (🔒 = login needed)

| Method | Endpoint | Who | What it does |
|---|---|---|---|
| POST | `/auth/register` | Anyone | Create a seeker or recruiter account |
| POST | `/auth/login` | Anyone | Log in and get a token |
| GET | `/auth/me` | 🔒 Any | Get the logged-in user |
| PUT | `/users/profile` | 🔒 Seeker, Recruiter | Update name, phone, skills, experience |
| POST | `/users/resume` | 🔒 Seeker | Upload a resume (PDF, max 2 MB) |
| GET / PUT | `/companies/mine` | 🔒 Recruiter | Get or save the company profile |
| GET | `/jobs` | Anyone | Search open jobs (`keyword`, `location`, `jobType`, `minSalary`, `experience`, `page`) |
| GET | `/jobs/:id` | Anyone | Job details |
| GET | `/jobs/mine` | 🔒 Recruiter | My jobs with applicant counts |
| POST | `/jobs` | 🔒 Recruiter | Post a job |
| PUT | `/jobs/:id` | 🔒 Recruiter (owner) | Edit, close or reopen a job |
| DELETE | `/jobs/:id` | 🔒 Recruiter (owner), Admin | Delete a job and its applications |
| POST | `/jobs/:id/apply` | 🔒 Seeker | Apply (optional new resume + cover letter) |
| GET | `/jobs/:id/applications` | 🔒 Recruiter (owner) | List the applicants for a job |
| POST | `/jobs/:id/report` | 🔒 Seeker | Report a job |
| GET | `/applications/mine` | 🔒 Seeker | My applications with status |
| PATCH | `/applications/:id/status` | 🔒 Recruiter (owner) | Change an application's status |
| GET | `/saved-jobs` | 🔒 Seeker | My saved jobs |
| POST / DELETE | `/saved-jobs/:jobId` | 🔒 Seeker | Save or remove a saved job |
| GET | `/admin/stats` | 🔒 Admin | Platform numbers |
| GET | `/admin/users`, `/admin/jobs`, `/admin/reports` | 🔒 Admin | Lists for the admin dashboard |
| PATCH | `/admin/users/:id/block` | 🔒 Admin | Block or unblock a user |
| PATCH | `/admin/reports/:id` | 🔒 Admin | Resolve or dismiss a report |

**Error responses** always look like this:

```json
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Enter a valid email" }] }
```

| Code | When |
|---|---|
| 400 | Wrong or missing data, invalid id, non-PDF file, file over 2 MB, applying to a closed job |
| 401 | Not logged in, or the token is invalid or expired |
| 403 | Logged in but not allowed (wrong role, not your job, blocked account) |
| 404 | Job, application or route not found |
| 409 | Duplicate: email already registered, already applied, already reported |
| 500 | Unexpected server error (details are only logged on the server) |

---

## Setup and installation

### What you need

- **Node.js 18 or newer**: https://nodejs.org
- **MongoDB**, using any one of these:
  - **MongoDB Atlas** (free cloud database, easiest): https://www.mongodb.com/cloud/atlas
  - MongoDB installed on your computer
  - Docker: run `docker compose up -d` in the project folder

### Steps

```bash
# 1. Get the code
git clone https://github.com/Amulya486/HIREHUB_MERN_APPLICATION.git
cd HIREHUB_MERN_APPLICATION

# 2. Install everything (root, server and client)
npm run install:all

# 3. Create the server settings file
cd server
cp .env.example .env        # Windows PowerShell: copy .env.example .env
cd ..
```

Open `server/.env` and fill it in:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hirehub
JWT_SECRET=any_long_random_text_here
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@hirehub.com
ADMIN_PASSWORD=Admin@123
```

If you use MongoDB Atlas, put your Atlas connection string in `MONGO_URI`, with `hirehub` after `.mongodb.net/`:
`mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/hirehub?retryWrites=true&w=majority`

```bash
# 4. Add sample data (admin, recruiters, seekers, jobs)
npm run seed
```

---

## Running the application

```bash
npm run dev
```

This starts both parts:

- **Website:** http://localhost:5173
- **API:** http://localhost:5000/api/health (should show "HireHub API is running")

Press `Ctrl + C` to stop.

### Sample logins (after `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | Admin@123 |
| Recruiter | priya@technova.com | Test@123 |
| Recruiter | rahul@greenleaf.com | Test@123 |
| Job Seeker | ananya@example.com | Test@123 |
| Job Seeker | karthik@example.com | Test@123 |

---

## Testing

```bash
cd server
npm test              # all tests
npm run test:unit     # validation and login-protection tests (no database needed)
npm run test:db       # full workflow tests (uses a temporary in-memory MongoDB)
```

- **`validation.test.js` (13 tests):** register and login validation, admin role blocked at register, 401 without or with a bad token, search filter validation, invalid id, invalid JSON, 404 route, health check.
- **`api.test.js` (16 tests):** register, login and profile; password stored as a hash; duplicate email (409); wrong password (401); role checks (403); company required before posting; job create, update and delete; salary range check; every search filter; the full apply → shortlist → seeker-sees-status flow; PDF-only upload; duplicate apply (409); closed job; saved jobs; reports; admin stats; blocking and unblocking; admin deleting a job together with its applications.

The first `npm run test:db` downloads a small MongoDB for testing, so it needs internet once.

All 29 tests passing on my laptop:

![npm test result: 29 tests passed](docs/screenshots/npm_test.png)

**Running the app:** I also ran the app locally with the sample data from `npm run seed`.

### Bugs found and fixed

1. **Email changed on register.** The first version used express-validator's `normalizeEmail()`, which removes dots from Gmail addresses (`k.amulya@gmail.com` became `kamulya@gmail.com`). The user then saw a different email in their profile. It now only trims and lower-cases the email.
2. **Leftover resume files.** If an application failed (for example a closed job or a duplicate application), the uploaded PDF stayed on the disk. Failed requests now delete the uploaded file.
3. **Search bar overflow.** On a laptop screen the search filters were wider than the card. The layout now wraps the fields.

---

## Screenshots

All screenshots are also available in the project folder: [`docs/screenshots/`](docs/screenshots/).

| Job search | Job details and apply |
|---|---|
| ![Jobs](docs/screenshots/jobs.png) | ![Job details](docs/screenshots/job-details.png) |

| Job seeker dashboard | Recruiter dashboard |
|---|---|
| ![Seeker](docs/screenshots/seeker-dashboard.png) | ![Recruiter](docs/screenshots/recruiter-dashboard.png) |

| Applicants and status update | Admin dashboard |
|---|---|
| ![Applicants](docs/screenshots/applicants.png) | ![Admin](docs/screenshots/admin-dashboard.png) |

| Register with validation |
|---|
| ![Register](docs/screenshots/register.png) |

---

## AI development experience (Code0)

I used the **[Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)** for five development tasks: planning the database design, login and roles, resume upload, debugging and testing. For each task I asked Code0 one clear question, compared its answer with my project, kept what fitted, and corrected or skipped what did not (for example, its test file used the wrong API paths, and its login did not block deactivated users). I only kept a change after the automated tests passed. The screenshots of every Code0 answer are in the document linked below.

### Tasks where I used Code0

1. **Planning the database design and project structure:** the six collections, how they link, and the routes → middleware → controllers → models layers.
2. **Login and role-based access:** JWT login, bcrypt password hashing, and the `protect` and `authorize` middleware.
3. **Resume upload with Multer:** PDF-only, a 2 MB limit, and cleaning up files when a request fails.
4. **Debugging:** finding why a Gmail address was saved differently from what the user typed.
5. **Writing tests:** Jest and Supertest tests for the full apply → shortlist → status flow and the access rules.

Full details (how Code0 helped, what I checked myself, and the final outcome) are in **[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)**.

---

## Known limitations

- **Resumes are stored on the server's disk**, not in the cloud (Cloudinary). If the app is deployed to a host that deletes files on restart, the resumes are lost.
- **Resume links are not private.** Anyone with the exact link can open a resume. The file names are long and random, so they are hard to guess, but a fully secure version would serve files only to logged-in recruiters.
- **No email notifications.** Seekers see status changes only when they open their dashboard.
- **No password reset** ("forgot password") and **no email verification**.
- **One company per recruiter**, and the company has no logo.
- **The admin account is created by the seed script.** There is no screen to add a new admin.
- **Frontend testing is manual.** There are no automated React component tests yet.

## Future improvements

- Store resumes on Cloudinary or AWS S3
- Email alerts when an application status changes
- Forgot password and email verification
- Recommend jobs that match the seeker's skills
- Interview scheduling for shortlisted candidates

---

**Author:** K Amulya, Integrated M.Tech, 4th year
