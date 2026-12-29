import request from 'supertest';
import app from '../../src/app';
import {
  InMemoryUserRepository,
  userRepository,
} from '../../src/repositories';

describe('Auth, Docs & Routing Integration', () => {
  beforeEach(() => {
    if (userRepository instanceof InMemoryUserRepository) {
      userRepository.clear();
    }
  });

  it('registers a new user and prevents duplicate email with 409', async () => {
    const payload = {
      email: 'dup@example.com',
      password: 'Password123',
      username: 'DupUser',
    };

    const first = await request(app).post('/api/auth/register').send(payload);
    expect(first.status).toBe(201);
    expect(first.body).toHaveProperty('token');
    expect(first.body.user).toMatchObject({
      email: 'dup@example.com',
      username: 'DupUser',
    });
    expect(first.body.user.password).toBeUndefined();

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send(payload);
    expect(duplicate.status).toBe(409);
  });

  it('logs in with valid credentials and rejects wrong password or unknown email with 401', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'login@example.com',
      password: 'Password123',
      username: 'LoginUser',
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Password123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body).toHaveProperty('token');
    expect(okRes.body.user.email).toBe('login@example.com');

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword123',
    });
    expect(wrongPass.status).toBe(401);

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'Password123',
    });
    expect(unknownUser.status).toBe(401);
  });

  it('rejects protected routes without token or with malformed token (401)', async () => {
    const noToken = await request(app).get('/api/library');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);
  });

  it('exposes OpenAPI spec at GET /api/docs.json and returns 404 for unknown routes', async () => {
    const docsRes = await request(app).get('/api/docs.json');
    expect(docsRes.status).toBe(200);
    expect(docsRes.body.openapi).toBe('3.0.3');
    expect(docsRes.body.paths).toHaveProperty('/api/health');
    expect(docsRes.body.paths).toHaveProperty('/api/library');

    const notFound = await request(app).get('/api/does-not-exist');
    expect(notFound.status).toBe(404);
    expect(notFound.body).toHaveProperty('error', 'NOT_FOUND');
  });
});