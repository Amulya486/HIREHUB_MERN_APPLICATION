# How I Used Code0 While Building HireHub

**Tool:** [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0)
**Project:** HireHub, a MERN job portal and recruitment management system
**Author:** K Amulya

## How I worked with Code0

I used Code0 as a helper, not as something that builds the whole app for me. For every task I:

1. asked Code0 one clear question about that part of the project,
2. read the answer and changed anything that did not fit my project,
3. **checked the result myself** with the automated tests (`npm test`) and by running the app.

---

## Activity 1: Planning the database design and project structure

**Goal:** decide which MongoDB collections I need, how they connect, and how to organise the backend.

**What I asked Code0:**

> "I am building a job portal with three roles: job seeker, recruiter and admin. Seekers apply to jobs with a resume, save jobs and report fake jobs. Recruiters have a company and post jobs. Suggest MongoDB collections with Mongoose, how they should reference each other, and a clean Express folder structure."

**Code0's answer (screenshots):**

![Screenshot 1: Code0 suggests the collections and Mongoose schemas](screenshots/code0-1.jpg)
*Screenshot 1: Code0 suggests the collections and Mongoose schemas*

![Screenshot 2: how the collections reference each other](screenshots/code0-2.jpg)
*Screenshot 2: how the collections reference each other*

![Screenshot 3: suggested Express folder structure](screenshots/code0-3.jpg)
*Screenshot 3: suggested Express folder structure*

**How Code0 helped:**

- Code0 suggested one `users` collection with a `role` field, separate collections for companies, jobs, applications, saved jobs and job reports linked by `_id`, and compound unique indexes so a seeker cannot apply to or save the same job twice. It also explained why applications should not be embedded inside a job (documents can grow past MongoDB's 16 MB limit), and suggested a routes / controllers / models / middleware folder structure.
- I changed some parts to keep the project simple: I kept profile details (skills, experience, resume) inside the `users` collection instead of separate seeker and recruiter profile collections, used only the `savedjobs` collection instead of also storing saved jobs in the profile, used the statuses Applied / Under Review / Shortlisted / Rejected / Selected from my project plan, and skipped refresh tokens and a separate services layer. I also added a unique index on reports so one seeker cannot report the same job twice.

**What I checked myself:**

- Ran the full test suite (29 tests, all passing). The workflow tests create users, companies, jobs and applications in a real MongoDB and read them back with `populate()`, which confirms the references between collections work.
- The tests also confirm the unique indexes: applying to the same job twice gives 409, and saving the same job twice keeps only one copy.

**Final outcome:** six Mongoose models in `server/src/models/` with unique indexes, and the routes → middleware → validators → controllers → models structure.

---

## Activity 2: Login and role-based access (JWT + bcrypt)

**Goal:** secure login, with each role allowed only its own actions.

**What I asked Code0:**

> "Write Express middleware for JWT login: protect should read a Bearer token, verify it and load the user; authorize(...roles) should allow only certain roles. Also hash passwords with bcrypt in the Mongoose User model and never return the password in responses."

**Code0's answer (screenshots):**

![Screenshot 4: Code0's User model with select: false and bcrypt hashing](screenshots/code0-4.jpg)
*Screenshot 4: Code0's User model with `select: false` and bcrypt hashing*

![Screenshot 5: Code0's login controller](screenshots/code0-5.jpg)
*Screenshot 5: Code0's login controller (note: no check for blocked accounts)*

**How Code0 helped:**

- Code0 generated the User model with `select: false` on the password and a `toJSON` transform that removes it from every response, a `pre('save')` hook that hashes the password with bcrypt only when it changes, a method to compare passwords at login, and the `protect` and `authorize(...roles)` middleware with an `asyncHandler` wrapper.
- I changed three things. First, Code0's `protect` did not catch errors from `jwt.verify`, so a fake or expired token would give a 500 server error; I wrapped it in try/catch so it returns a clear 401. Second, Code0's login did not check if the account is blocked, so a blocked user could still get a new token; I added the `isActive` check at login as well, returning 403. Third, I made sure the register API only accepts the seeker and recruiter roles, so nobody can create an admin account.

**What I checked myself:**

- A test confirms the saved password is a bcrypt hash, not plain text, and that it is never sent back in responses.
- Calling `/api/auth/me` without a token gives 401, and with a fake token also gives 401.
- A seeker calling `POST /api/jobs` or `/api/admin/stats` gets 403.
- After the admin blocks a user, that user cannot log in (403) and their old token also stops working (403). There is a test for this.
- The register API refuses `role: "admin"`, so nobody can make themselves an admin.

**Final outcome:** `middleware/auth.js` (`protect` + `authorize`), password hashing in `models/User.js`, and protected pages in React (`ProtectedRoute.jsx`).

---

## Activity 3: Resume upload with Multer

**Goal:** let seekers upload a PDF resume safely.

**What I asked Code0:**

> "Set up Multer in Express to upload a resume. Accept only PDF files up to 2 MB, give each file a unique name, and show a clear error message for a wrong file type or a file that is too big. Also: if the file is uploaded but the request fails later (for example the job is closed), what happens to the file and how should I handle it?"

**Code0's answer (screenshots):**

![Screenshot 6: Code0's Multer setup](screenshots/code0-6.jpg)
*Screenshot 6: Code0's Multer setup (diskStorage, PDF-only fileFilter, 2 MB limit)*

![Screenshot 7: Code0 explains how to handle leftover files](screenshots/code0-7.jpg)
*Screenshot 7: Code0 explains how to handle files left behind when a request fails, plus extra hardening ideas*

**How Code0 helped:**

- Code0 suggested a Multer setup with `diskStorage` (saving to `uploads/resumes` and creating the folder automatically), random unique file names, a `fileFilter` that accepts only PDFs, a 2 MB `fileSize` limit, and turning Multer's "file too large" error into a clear message in the error handler.
- Code0 also explained an important problem: Multer saves the file before the controller runs, so if the request fails later (closed job, already applied, database error) the file stays on disk with nothing pointing to it. It suggested deleting the uploaded file in the error handler when a request fails, and I used this approach. Code0 also suggested an hourly clean-up job, checking the PDF's "magic bytes", and serving resumes only to logged-in users. I kept the project simpler and did not add these; I listed private resume links as a known limitation and future improvement in the README.

**What I checked myself:**

- Uploading a `.txt` file gives "Resume must be a PDF file" (400). There is a test for this.
- A test confirms that a PDF upload is saved and returns its link (`/uploads/resumes/<file>.pdf`).
- **Problem I found:** when an application failed (closed job, or already applied), the uploaded PDF still stayed on the disk. Code0 pointed out this problem when I asked what happens to the file if the request fails, and I added the clean-up in the error handler and the validation middleware to delete the file when a request fails.

**Final outcome:** `middleware/upload.js`, used for the profile resume and for applying with a new resume.

---

## Activity 4: Debugging, an email that changed after registering

**Goal:** check why `normalizeEmail()` changes Gmail addresses (removes dots), and make sure the email is saved exactly as the user typed it.

**What I asked Code0:**

> "In my register route I validate the email with express-validator isEmail().normalizeEmail(). When I register with a Gmail address that has a dot, the saved email has no dot. Why does this happen and how should I fix it?"

**Code0's answer (screenshots):**

![Screenshot 8: Code0 explains why the dot disappears](screenshots/code0-8.jpg)
*Screenshot 8: Code0 explains why the dot disappears and gives three fix options*

![Screenshot 9: Code0's recommended fix](screenshots/code0-9.jpg)
*Screenshot 9: Code0's recommended fix (note: `isEmail()` runs before `trim()`)*

**How Code0 helped:**

- Code0 explained that express-validator's `normalizeEmail()` removes all dots from Gmail addresses by default (because Gmail ignores dots), so `john.doe@gmail.com` is saved as `johndoe@gmail.com`. It suggested three fixes and recommended removing `normalizeEmail()` and only trimming and lower-casing the email. It also explained the trade-off: the dotted and dot-less versions of a Gmail address could then be registered as two accounts.
- I used its recommended fix, with two corrections. Code0's example ran `isEmail()` before `trim()`, which would reject an email typed with extra spaces, so I put `trim().toLowerCase()` before `isEmail()`. Code0 also suggested the unique index was part of the cause, but the dot is removed only by `normalizeEmail()`. I also noted a simpler option Code0 did not mention: `normalizeEmail({ gmail_remove_dots: false })`.

**What I checked myself:**

- After the fix (`trim().toLowerCase()` instead of `normalizeEmail()`), a test confirms that `Amulya@Test.com` is saved as `amulya@test.com`.
- Logging in with the same email still works, including with capital letters, because both register and login lower-case the email.

**Final outcome:** the email rules in `validators/authValidators.js` now keep the address the user typed and only lower-case it.

---

## Activity 5: Writing tests for the main workflows

**Goal:** make sure the most important flows really work with the database.

**What I asked Code0:**

> "Write Jest + Supertest tests using mongodb-memory-server for my job portal API. Cover: register/login, role checks, recruiter posting a job, seeker uploading a resume and applying, applying twice, recruiter changing the status, and the seeker seeing the new status. Also list any important test cases I might be missing."

**Code0's answer (screenshots):**

![Screenshot 10: Code0's test file](screenshots/code0-10.jpg)
*Screenshot 10: Code0's test file (it assumed routes without the `/api` prefix)*

![Screenshot 11: Code0's list of important test cases](screenshots/code0-11.jpg)
*Screenshot 11: Code0's list of important test cases to add*

**How Code0 helped:**

- Code0 generated a Jest + Supertest test file with mongodb-memory-server, covering register/login, role checks, posting a job, applying with a PDF, applying twice, a recruiter changing the status, and the seeker seeing the new status. I used its overall setup (in-memory MongoDB in `beforeAll`, clearing collections after each test, running with `--runInBand`) and its list of flows, but I did not use its code directly because it did not fit my project: it guessed wrong API paths (no `/api` prefix and a different status-update route), used a TypeScript `as string` in a JavaScript file, imported the app incorrectly, registered an admin through the API (which my app blocks on purpose), and created users in `beforeAll` while deleting all data after each test, so later tests would fail. I wrote the tests to match my real routes and rules.
- Code0's list of missing test cases was useful as a checklist. My tests already cover password hashing, blocked users, non-PDF files, closed jobs, another recruiter changing a status, and the report and admin flow. Tests for an expired token, a file over 2 MB, an invalid status value, and checking that a seeker sees only their own applications are left as future improvements.

**What I checked myself:**

- Ran `npm test`: all 29 tests passed (13 validation tests without a database, 16 workflow tests with MongoDB).
- Read each test to make sure it checks the database result and not only the status code. For example, the flow test reads the application back and checks the job title and company name.

**Final outcome:** `tests/validation.test.js` (13 tests, no database needed) and `tests/api.test.js` (16 full-workflow tests).

---

## What I learned

- **Where Code0 helped most:** giving a good first design quickly (database collections, the auth middleware, the Multer setup), and explaining things I didn't know, like why `normalizeEmail()` removes Gmail dots and why uploaded files can be left behind when a request fails.
- **Where I had to correct it or think for myself:** Code0 didn't know my real routes or rules, so its test file wouldn't run without changes. It missed some important cases (a fake token causing a 500 error, blocked users still able to log in), and it made a few small mistakes (step order in validation, a wrong claim about mongodb-memory-server). I also chose simpler options than some of its suggestions to keep the project easy to maintain.
- AI suggestions save a lot of time, but they are not always right for my project. I only kept a change after a test, an API call or the browser showed that it works.
