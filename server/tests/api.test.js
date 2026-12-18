// Full workflow tests with a real MongoDB.
// By default a temporary in-memory MongoDB is started (mongodb-memory-server).
// To use your own MongoDB instead, set MONGO_TEST_URI.
process.env.JWT_SECRET = 'test-secret';
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

let mongod;

beforeAll(async () => {
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri, { dbName: 'hirehub_test' });
  await mongoose.connection.syncIndexes(); // make sure unique indexes exist
});

afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

// ---------- helpers ----------
const PDF = Buffer.from('%PDF-1.4\n%%EOF\n');
let counter = 0;

async function registerUser(role, name = `User ${role}`) {
  counter += 1;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${role}${counter}@test.com`, password: 'secret123', role });
  return { token: res.body.token, user: res.body.user };
}

const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function createRecruiterWithJob(jobData = {}) {
  const recruiter = await registerUser('recruiter');
  await request(app).put('/api/companies/mine').set(auth(recruiter.token)).send({ name: 'TechNova' });
  const res = await request(app)
    .post('/api/jobs')
    .set(auth(recruiter.token))
    .send({
      title: 'React Developer',
      description: 'Build React user interfaces for our products.',
      location: 'Hyderabad',
      skills: ['React', 'JavaScript'],
      salaryMin: 400000,
      salaryMax: 600000,
      ...jobData,
    });
  return { recruiter, job: res.body.data };
}

async function seekerWithResume() {
  const seeker = await registerUser('seeker');
  await request(app)
    .post('/api/users/resume')
    .set(auth(seeker.token))
    .attach('resume', PDF, { filename: 'cv.pdf', contentType: 'application/pdf' });
  return seeker;
}

// ---------- tests ----------
describe('Authentication', () => {
  test('register, login and get my profile', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Amulya', email: 'Amulya@Test.com', password: 'secret123', role: 'seeker' });

    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeDefined();
    expect(reg.body.user.password).toBeUndefined(); // password never sent back
    expect(reg.body.user.email).toBe('amulya@test.com'); // saved in lower case

    const saved = await User.findOne({ email: 'amulya@test.com' }).select('+password');
    expect(saved.password).not.toBe('secret123'); // stored as a hash

    const login = await request(app).post('/api/auth/login').send({ email: 'amulya@test.com', password: 'secret123' });
    expect(login.status).toBe(200);

    const me = await request(app).get('/api/auth/me').set(auth(login.body.token));
    expect(me.body.user.name).toBe('Amulya');
  });

  test('duplicate email returns 409 and wrong password returns 401', async () => {
    const body = { name: 'Amulya', email: 'a@test.com', password: 'secret123', role: 'seeker' };
    await request(app).post('/api/auth/register').send(body);

    expect((await request(app).post('/api/auth/register').send(body)).status).toBe(409);
    expect((await request(app).post('/api/auth/login').send({ email: 'a@test.com', password: 'wrong123' })).status).toBe(401);
  });
});

describe('Role-based access', () => {
  test('a job seeker cannot post a job or open the admin dashboard', async () => {
    const seeker = await registerUser('seeker');

    const post = await request(app).post('/api/jobs').set(auth(seeker.token)).send({});
    expect(post.status).toBe(403);

    const admin = await request(app).get('/api/admin/stats').set(auth(seeker.token));
    expect(admin.status).toBe(403);
  });

  test('a recruiter cannot edit another recruiter\'s job', async () => {
    const { job } = await createRecruiterWithJob();
    const other = await registerUser('recruiter');

    const res = await request(app).put(`/api/jobs/${job._id}`).set(auth(other.token)).send({ title: 'Changed title' });
    expect(res.status).toBe(403);
  });
});

describe('Job posting and search', () => {
  test('recruiter must create a company profile before posting', async () => {
    const recruiter = await registerUser('recruiter');
    const res = await request(app)
      .post('/api/jobs')
      .set(auth(recruiter.token))
      .send({ title: 'React Developer', description: 'Build React user interfaces for us.', location: 'Hyderabad' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/company profile/);
  });

  test('recruiter creates, updates and deletes a job', async () => {
    const { recruiter, job } = await createRecruiterWithJob();
    expect(job.status).toBe('Open');

    const updated = await request(app).put(`/api/jobs/${job._id}`).set(auth(recruiter.token)).send({ status: 'Closed' });
    expect(updated.body.data.status).toBe('Closed');

    const mine = await request(app).get('/api/jobs/mine').set(auth(recruiter.token));
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0].applicantCount).toBe(0);

    const del = await request(app).delete(`/api/jobs/${job._id}`).set(auth(recruiter.token));
    expect(del.status).toBe(200);
    expect((await request(app).get(`/api/jobs/${job._id}`)).status).toBe(404);
  });

  test('minimum salary cannot be more than maximum salary', async () => {
    const { recruiter, job } = await createRecruiterWithJob();
    const res = await request(app).put(`/api/jobs/${job._id}`).set(auth(recruiter.token)).send({ salaryMin: 900000 });
    expect(res.status).toBe(400);
  });

  test('search filters by keyword, location, type, salary and experience', async () => {
    const { recruiter } = await createRecruiterWithJob({ experience: 0 });
    const post = (data) =>
      request(app)
        .post('/api/jobs')
        .set(auth(recruiter.token))
        .send({ description: 'A good job description here.', ...data });

    await post({ title: 'Python Intern', location: 'Remote', jobType: 'Internship', skills: ['Python'], salaryMax: 200000 });
    await post({ title: 'Senior Node Developer', location: 'Bengaluru', skills: ['Node.js'], salaryMax: 1500000, experience: 5 });
    await post({ title: 'Old React Job', location: 'Hyderabad', skills: ['React'], status: 'Closed' });

    const titles = async (query) => (await request(app).get(`/api/jobs?${query}`)).body.data.map((j) => j.title).sort();

    expect(await titles('')).toEqual(['Python Intern', 'React Developer', 'Senior Node Developer']); // closed job hidden
    expect(await titles('keyword=react')).toEqual(['React Developer']); // matches skill/title
    expect(await titles('location=remote')).toEqual(['Python Intern']);
    expect(await titles('jobType=Internship')).toEqual(['Python Intern']);
    expect(await titles('minSalary=1000000')).toEqual(['Senior Node Developer']);
    expect(await titles('experience=1')).toEqual(['Python Intern', 'React Developer']);
    expect(await titles('keyword=.*')).toEqual([]); // special characters are plain text
  });
});

describe('Applications', () => {
  test('full flow: upload resume, apply, recruiter shortlists, seeker sees status', async () => {
    const { recruiter, job } = await createRecruiterWithJob();
    const seeker = await registerUser('seeker');

    // Cannot apply without a resume
    const noResume = await request(app).post(`/api/jobs/${job._id}/apply`).set(auth(seeker.token)).send({});
    expect(noResume.status).toBe(400);

    // Only PDF files are accepted
    const notPdf = await request(app)
      .post('/api/users/resume')
      .set(auth(seeker.token))
      .attach('resume', Buffer.from('hello'), { filename: 'cv.txt', contentType: 'text/plain' });
    expect(notPdf.status).toBe(400);

    const upload = await request(app)
      .post('/api/users/resume')
      .set(auth(seeker.token))
      .attach('resume', PDF, { filename: 'cv.pdf', contentType: 'application/pdf' });
    expect(upload.status).toBe(200);
    expect(upload.body.user.resumeUrl).toMatch(/^\/uploads\/resumes\/.+\.pdf$/);

    // Apply, then try again
    const apply = await request(app)
      .post(`/api/jobs/${job._id}/apply`)
      .set(auth(seeker.token))
      .send({ coverLetter: 'I would like to join.' });
    expect(apply.status).toBe(201);
    expect(apply.body.data.status).toBe('Applied');

    const again = await request(app).post(`/api/jobs/${job._id}/apply`).set(auth(seeker.token)).send({});
    expect(again.status).toBe(409);

    // Recruiter sees the applicant and shortlists them
    const list = await request(app).get(`/api/jobs/${job._id}/applications`).set(auth(recruiter.token));
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].applicant.email).toBe(seeker.user.email);

    const status = await request(app)
      .patch(`/api/applications/${apply.body.data._id}/status`)
      .set(auth(recruiter.token))
      .send({ status: 'Shortlisted' });
    expect(status.body.data.status).toBe('Shortlisted');

    // Seeker sees the new status with job and company details
    const mine = await request(app).get('/api/applications/mine').set(auth(seeker.token));
    expect(mine.body.data[0].status).toBe('Shortlisted');
    expect(mine.body.data[0].job.title).toBe('React Developer');
    expect(mine.body.data[0].job.company.name).toBe('TechNova');
  });

  test('another recruiter cannot see applicants or change status', async () => {
    const { job } = await createRecruiterWithJob();
    const seeker = await seekerWithResume();
    const app1 = await request(app).post(`/api/jobs/${job._id}/apply`).set(auth(seeker.token)).send({});
    const other = await registerUser('recruiter');

    expect((await request(app).get(`/api/jobs/${job._id}/applications`).set(auth(other.token))).status).toBe(403);
    const res = await request(app)
      .patch(`/api/applications/${app1.body.data._id}/status`)
      .set(auth(other.token))
      .send({ status: 'Selected' });
    expect(res.status).toBe(403);
  });

  test('cannot apply to a closed job', async () => {
    const { job } = await createRecruiterWithJob({ status: 'Closed' });
    const seeker = await seekerWithResume();

    const res = await request(app).post(`/api/jobs/${job._id}/apply`).set(auth(seeker.token)).send({});
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/closed/);
  });
});

describe('Saved jobs and reports', () => {
  test('save a job twice keeps one copy, then remove it', async () => {
    const { job } = await createRecruiterWithJob();
    const seeker = await registerUser('seeker');

    await request(app).post(`/api/saved-jobs/${job._id}`).set(auth(seeker.token));
    await request(app).post(`/api/saved-jobs/${job._id}`).set(auth(seeker.token));
    const list = await request(app).get('/api/saved-jobs').set(auth(seeker.token));
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].job.title).toBe('React Developer');

    await request(app).delete(`/api/saved-jobs/${job._id}`).set(auth(seeker.token));
    expect((await request(app).get('/api/saved-jobs').set(auth(seeker.token))).body.data).toHaveLength(0);
  });

  test('a job can be reported once, and admin resolves the report', async () => {
    const { job } = await createRecruiterWithJob();
    const seeker = await registerUser('seeker');
    const report = () =>
      request(app).post(`/api/jobs/${job._id}/report`).set(auth(seeker.token)).send({ reason: 'Asks for a joining fee' });

    expect((await report()).status).toBe(201);
    expect((await report()).status).toBe(409);

    await User.create({ name: 'Admin', email: 'admin@test.com', password: 'admin123', role: 'admin' });
    const admin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'admin123' });

    const reports = await request(app).get('/api/admin/reports').set(auth(admin.body.token));
    expect(reports.body.data[0].job.title).toBe('React Developer');

    const resolved = await request(app)
      .patch(`/api/admin/reports/${reports.body.data[0]._id}`)
      .set(auth(admin.body.token))
      .send({ status: 'Resolved' });
    expect(resolved.body.data.status).toBe('Resolved');
  });
});

describe('Admin', () => {
  async function loginAdmin() {
    await User.create({ name: 'Admin', email: 'admin@test.com', password: 'admin123', role: 'admin' });
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'admin123' });
    return res.body.token;
  }

  test('stats show correct counts', async () => {
    const { job } = await createRecruiterWithJob();
    const seeker = await seekerWithResume();
    await request(app).post(`/api/jobs/${job._id}/apply`).set(auth(seeker.token)).send({});
    const token = await loginAdmin();

    const res = await request(app).get('/api/admin/stats').set(auth(token));
    expect(res.body.data).toMatchObject({ seekers: 1, recruiters: 1, totalJobs: 1, openJobs: 1, totalApplications: 1 });
    expect(res.body.data.applicationsByStatus.Applied).toBe(1);
  });

  test('a blocked user cannot log in or use their old token', async () => {
    const seeker = await registerUser('seeker');
    const token = await loginAdmin();

    const block = await request(app).patch(`/api/admin/users/${seeker.user._id}/block`).set(auth(token));
    expect(block.body.data.isActive).toBe(false);

    const login = await request(app).post('/api/auth/login').send({ email: seeker.user.email, password: 'secret123' });
    expect(login.status).toBe(403);
    expect((await request(app).get('/api/auth/me').set(auth(seeker.token))).status).toBe(403);

    // Unblock again
    const unblock = await request(app).patch(`/api/admin/users/${seeker.user._id}/block`).set(auth(token));
    expect(unblock.body.data.isActive).toBe(true);
  });

  test('admin cannot be blocked, and admin can delete any job with its applications', async () => {
    const token = await loginAdmin();
    const adminUser = await User.findOne({ role: 'admin' });
    expect((await request(app).patch(`/api/admin/users/${adminUser._id}/block`).set(auth(token))).status).toBe(400);

    const { job } = await createRecruiterWithJob();
    const seeker = await seekerWithResume();
    await request(app).post(`/api/jobs/${job._id}/apply`).set(auth(seeker.token)).send({});

    expect((await request(app).delete(`/api/jobs/${job._id}`).set(auth(token))).status).toBe(200);
    const mine = await request(app).get('/api/applications/mine').set(auth(seeker.token));
    expect(mine.body.data).toHaveLength(0); // the application was deleted with the job
  });
});
