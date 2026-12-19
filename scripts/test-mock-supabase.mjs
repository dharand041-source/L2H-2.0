import http from 'node:http';

const PORT = Number(process.env.MOCK_SUPABASE_PORT || 54321);

const TEST_USER = {
  id: '00000000-0000-0000-0000-00000000e2e1',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'student.e2e@learn2hire.test',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  phone: '',
  confirmed_at: '2026-01-01T00:00:00Z',
  last_sign_in_at: '2026-12-19T00:00:00Z',
  app_metadata: { provider: 'email', providers: ['email'], role: 'student' },
  user_metadata: { full_name: 'E2E Test Student', role: 'student' },
  identities: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-12-19T00:00:00Z',
};

const VALID_TOKEN = 'e2e-mock-access-token';

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const authHeader = req.headers.authorization || '';
  const hasValidToken = authHeader === `Bearer ${VALID_TOKEN}`;

  if (url.pathname === '/health' || url.pathname === '/auth/v1/health') {
    sendJson(res, 200, { status: 'ok' });
    return;
  }

  if (url.pathname === '/auth/v1/settings') {
    sendJson(res, 200, {
      external: { email: true, google: false },
      disable_signup: false,
      mailer_autoconfirm: true,
    });
    return;
  }

  if (url.pathname === '/auth/v1/token') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        if (
          parsed.email === 'student.e2e@learn2hire.test' &&
          parsed.password === 'TestPass123!'
        ) {
          sendJson(res, 200, {
            access_token: VALID_TOKEN,
            token_type: 'bearer',
            expires_in: 3600,
            refresh_token: 'e2e-mock-refresh-token',
            user: TEST_USER,
          });
          return;
        }
      } catch {}
      sendJson(res, 400, {
        error: 'invalid_grant',
        error_description: 'Invalid login credentials',
      });
    });
    return;
  }

  if (url.pathname === '/auth/v1/user') {
    if (hasValidToken) {
      sendJson(res, 200, TEST_USER);
    } else {
      sendJson(res, 401, { message: 'Invalid JWT' });
    }
    return;
  }

  if (url.pathname === '/auth/v1/logout') {
    sendJson(res, 204, {});
    return;
  }

  if (url.pathname.startsWith('/rest/v1/')) {
    sendJson(res, 200, []);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-supabase] listening on http://127.0.0.1:${PORT}`);
});
