import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://host.docker.internal:3000';

export const options = {
  stages: [
    { duration: '10s', target: 10 }, // ramp-up la 10 utilizatori concurenți
    { duration: '20s', target: 25 }, // ramp-up la 25 utilizatori concurenți
    { duration: '20s', target: 25 }, // menținere la 25 utilizatori
    { duration: '10s', target: 0 },  // ramp-down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],   // sub 1% cereri eșuate
    http_req_duration: ['p(95)<500'], // 95% din cereri sub 500 ms
  },
};

export function setup() {
  const email = 'loadtest@gameshelf.test';
  const password = 'Password123!';
  const headers = { 'Content-Type': 'application/json' };

  // Încearcă login; dacă user-ul nu există încă, îl înregistrează
  let res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password }),
    { headers }
  );

  if (res.status !== 200) {
    res = http.post(
      `${BASE_URL}/api/auth/register`,
      JSON.stringify({ email, password, username: 'LoadTestUser' }),
      { headers }
    );
  }

  const body = res.json();
  if (!body || !body.token) {
    throw new Error(`Autentificarea în setup() a eșuat: status=${res.status}`);
  }

  return { token: body.token };
}

export default function (data) {
  const authHeaders = {
    Authorization: `Bearer ${data.token}`,
  };

  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    'health status 200': (r) => r.status === 200,
  });

  const meRes = http.get(`${BASE_URL}/api/me`, { headers: authHeaders });
  check(meRes, {
    'me status 200': (r) => r.status === 200,
  });

  const statsRes = http.get(`${BASE_URL}/api/me/stats`, {
    headers: authHeaders,
  });
  check(statsRes, {
    'stats status 200': (r) => r.status === 200,
  });

  const libraryRes = http.get(`${BASE_URL}/api/library?page=1&limit=10`, {
    headers: authHeaders,
  });
  check(libraryRes, {
    'library status 200': (r) => r.status === 200,
  });

  sleep(1);
}