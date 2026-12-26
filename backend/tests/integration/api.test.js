const request = require('supertest');
const app = require('../../src/app');

describe('Backend API routing, validation, and security checks', () => {
  test('GET /api/health returns structured health response', async () => {
    const res = await request(app).get('/api/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('data.service', 'BCBUZZ Connect API');
    expect(res.body).toHaveProperty('data.database');
    expect(res.body).toHaveProperty('data.valkey');
  });

  test('GET /api/meetings/providers lists available adapters', async () => {
    const res = await request(app).get('/api/meetings/providers');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(4);
  });

  test('POST /api/auth/register rejects invalid email and short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'A', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  test('Protected endpoints reject unauthenticated requests with 401', async () => {
    const bookingsRes = await request(app).get('/api/bookings');
    expect(bookingsRes.status).toBe(401);

    const adminRes = await request(app).get('/api/admin/stats');
    expect(adminRes.status).toBe(401);

    const extendRes = await request(app)
      .post('/api/meetings/00000000-0000-0000-0000-000000000000/extend')
      .send({ additional_minutes: 15 });
    expect(extendRes.status).toBe(401);
  });

  test('Unknown route returns consistent 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
