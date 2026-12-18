// Validation, login protection and error-handling tests.
// These requests are rejected before reaching the database, so no MongoDB is needed.
process.env.JWT_SECRET = 'test-secret';
const request = require('supertest');
const app = require('../src/app');

describe('Register and login validation', () => {
  test('register with empty body returns 400 with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password', 'role']));
  });

  test('cannot register as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Hacker', email: 'h@x.com', password: 'secret1', role: 'admin' });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe('Role must be seeker or recruiter');
  });

  test('rejects a short password and a bad email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Amulya', email: 'not-an-email', password: '123', role: 'seeker' });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(['email', 'password']);
  });

  test('login without password returns 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
  });
});

describe('Protected routes', () => {
  test('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Please log in to continue');
  });

  test('returns 401 with an invalid token', async () => {
    const res = await request(app).get('/api/applications/mine').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('admin routes also need a token', async () => {
    const res = await request(app).get('/api/admin/stats');
    expect(res.status).toBe(401);
  });
});

describe('Job search validation', () => {
  test('rejects an unknown job type', async () => {
    const res = await request(app).get('/api/jobs?jobType=Freelance');
    expect(res.status).toBe(400);
  });

  test('rejects a non-number salary filter', async () => {
    const res = await request(app).get('/api/jobs?minSalary=lots');
    expect(res.status).toBe(400);
  });

  test('rejects an invalid job id', async () => {
    const res = await request(app).get('/api/jobs/abc123');
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe('Invalid id');
  });
});

describe('General errors', () => {
  test('invalid JSON returns 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Invalid JSON in request body');
  });

  test('unknown route returns 404', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
  });

  test('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });
});
