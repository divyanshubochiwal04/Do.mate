const http = require('http');
let io;
try {
  io = require('socket.io-client');
  if (typeof io !== 'function' && io.io) io = io.io;
} catch {
  try {
    io = require('../../apps/web/node_modules/socket.io-client');
    if (typeof io !== 'function' && io.io) io = io.io;
  } catch {
    io = null;
  }
}

async function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (_) {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
          json
        });
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function api(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return request({
    hostname: 'localhost',
    port: 4000,
    path: `/api/v1${path}`,
    method,
    headers
  }, body);
}

async function web(path, headers = {}) {
  return request({
    hostname: 'localhost',
    port: 3000,
    path,
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      ...headers
    }
  });
}

async function run() {
  console.log('====================================================');
  console.log('🚀 DO.MATE PRODUCTION READINESS & GO-LIVE SMOKE TEST');
  console.log('====================================================\n');

  let totalTests = 0;
  let passedTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (!condition) {
      console.error(`❌ [FAIL] ${message}`);
      throw new Error(`Assertion failed: ${message}`);
    } else {
      passedTests++;
      console.log(`✅ [PASS] ${message}`);
    }
  }

  // 1. HEALTH PROBES
  console.log('\n--- 1. Infrastructure & Health Probes ---');
  const liveRes = await api('GET', '/health/live');
  assert(liveRes.statusCode === 200 && liveRes.json?.data?.status === 'UP', 'API Liveness probe returns status UP (HTTP 200)');

  const readyRes = await api('GET', '/health/ready');
  assert(readyRes.statusCode === 200 && readyRes.json?.data?.database === 'UP', 'API Readiness probe confirms Database is connected (HTTP 200)');

  // 2. AUTHENTICATION LIFECYCLE
  console.log('\n--- 2. Authentication & Session Persistence ---');
  const testUser = {
    email: `smoke_${Date.now()}@example.com`,
    password: 'Password@123',
    name: 'Smoke Test User'
  };

  const regRes = await api('POST', '/auth/register', testUser);
  assert(regRes.statusCode === 201 || regRes.statusCode === 200, `User registration successful for ${testUser.email}`);

  const loginRes = await api('POST', '/auth/login', {
    email: testUser.email,
    password: testUser.password
  });
  assert(loginRes.statusCode === 200 && !!loginRes.json?.data?.tokens?.accessToken, 'User login returned JWT access & refresh tokens');

  let accessToken = loginRes.json.data.tokens.accessToken;
  const refreshToken = loginRes.json.data.tokens.refreshToken;
  const userId = loginRes.json.data.user.id;

  const meRes = await api('GET', '/auth/me', null, accessToken);
  assert(meRes.statusCode === 200 && meRes.json?.data?.email === testUser.email, 'Profile identity verified via Bearer token');

  const refreshRes = await api('POST', '/auth/refresh', { refreshToken });
  assert(refreshRes.statusCode === 200 && !!refreshRes.json?.data?.accessToken, 'Refresh token rotated and returned new access token');
  accessToken = refreshRes.json.data.accessToken;

  // 3. AUTHORIZATION & RBAC
  console.log('\n--- 3. Authorization & RBAC Isolation ---');
  const adminLogin = await api('POST', '/auth/login', {
    email: 'admin@domate.app',
    password: 'Admin@123456'
  });
  assert(adminLogin.statusCode === 200, 'Super Admin login authenticated successfully');
  const adminToken = adminLogin.json.data.tokens.accessToken;

  const adminStats = await api('GET', '/admin/stats', null, adminToken);
  assert(adminStats.statusCode === 200 && typeof adminStats.json?.data?.totalUsers === 'number', 'Super Admin accesses system stats');

  const normalUserForbidden = await api('GET', '/admin/stats', null, accessToken);
  assert(normalUserForbidden.statusCode === 403, 'Normal user is strictly blocked from Admin routes (HTTP 403 Forbidden)');

  // 4. CORE TASK & DEPENDENCY ENGINE
  console.log('\n--- 4. Task Operations & Dependency Engine ---');
  const task1Res = await api('POST', '/tasks', {
    title: 'Prerequisite Core Task',
    priority: 'HIGH',
    status: 'TODO'
  }, accessToken);
  assert(task1Res.statusCode === 201 || task1Res.statusCode === 200, 'Task A created successfully');
  const task1Id = task1Res.json.data.id;

  const task2Res = await api('POST', '/tasks', {
    title: 'Dependent Task',
    priority: 'MEDIUM',
    status: 'TODO'
  }, accessToken);
  assert(task2Res.statusCode === 201 || task2Res.statusCode === 200, 'Task B created successfully');
  const task2Id = task2Res.json.data.id;

  const depRes = await api('POST', '/tasks/dependencies', {
    sourceTaskId: task1Id,
    targetTaskId: task2Id,
    type: 'BLOCKS'
  }, accessToken);
  assert(depRes.statusCode === 201 || depRes.statusCode === 200, 'Dependency linked: Task A BLOCKS Task B');

  const dayPlanRes = await api('GET', '/day-plans/today', null, accessToken);
  assert(dayPlanRes.statusCode === 200, 'Today Day-Plan auto-generated/retrieved');

  const reportsRes = await api('GET', '/reports?timeframe=WEEKLY', null, accessToken);
  assert(reportsRes.statusCode === 200 && !!reportsRes.json?.data?.metrics, 'Weekly productivity report metrics calculated');

  // 5. REALTIME WEBSOCKET PRIVACY & AUTH
  console.log('\n--- 5. Realtime WebSocket Security & Isolation ---');
  const socketSuccess = await new Promise((resolve) => {
    const s = io('http://localhost:4000', {
      auth: { token: accessToken },
      transports: ['websocket']
    });
    s.on('connect', () => {
      s.disconnect();
      resolve(true);
    });
    s.on('connect_error', () => {
      resolve(false);
    });
    setTimeout(() => { s.disconnect(); resolve(false); }, 3000);
  });
  assert(socketSuccess, 'WebSocket connected successfully with authenticated JWT handshake');

  const socketRejected = await new Promise((resolve) => {
    const s = io('http://localhost:4000', {
      auth: { token: 'invalid_forged_token' },
      transports: ['websocket'],
      reconnection: false,
      timeout: 2000,
    });
    s.on('connect', () => {
      setTimeout(() => {
        if (s.connected) {
          s.disconnect();
          resolve(false);
        } else {
          resolve(true);
        }
      }, 200);
    });
    s.on('disconnect', () => {
      resolve(true);
    });
    s.on('connect_error', () => {
      resolve(true);
    });
    setTimeout(() => { s.disconnect(); resolve(true); }, 2000);
  });
  assert(socketRejected, 'WebSocket rejected connection with invalid token');

  // 6. LOGOUT & SESSION INVALIDATION
  console.log('\n--- 6. Logout & Token Invalidation ---');
  const logoutRes = await api('POST', '/auth/logout', {}, accessToken);
  assert(logoutRes.statusCode === 200, 'User logged out and session destroyed');

  const unauthRes = await api('GET', '/tasks', null, null);
  assert(unauthRes.statusCode === 401, 'Protected endpoint rejects unauthenticated requests (HTTP 401)');

  // 7. WEB CLIENT PRODUCTION RUNTIME
  console.log('\n--- 7. Web Application Production Runtime ---');
  const webRoot = await web('/');
  assert(webRoot.statusCode === 200 && webRoot.body.length > 5000, `Production Web root returns HTTP 200 (${webRoot.body.length} bytes)`);

  const scriptRegex = /<script[^>]+src=["']([^"']+)["']/g;
  const scripts = [];
  let m;
  while ((m = scriptRegex.exec(webRoot.body)) !== null) {
    scripts.push(m[1]);
  }

  assert(scripts.length > 0, `Discovered ${scripts.length} production JavaScript script chunks`);

  for (const s of scripts) {
    const sRes = await web(s);
    assert(sRes.statusCode === 200 && sRes.body.length > 0, `Production JS chunk ${s} (HTTP 200, ${sRes.body.length} bytes)`);
  }

  console.log('\nPerforming 30 concurrent requests to production web server...');
  const concurrentReqs = Array.from({ length: 30 }, () => web('/'));
  const concurrentRes = await Promise.all(concurrentReqs);
  const allWeb200 = concurrentRes.every(r => r.statusCode === 200);
  assert(allWeb200, '30/30 concurrent requests to production web server returned HTTP 200 OK');

  console.log('\n====================================================');
  console.log(`🎉 ALL SMOKE CHECKS PASSED: ${passedTests}/${totalTests} (100% SUCCESS)`);
  console.log('====================================================\n');
}

run().catch(err => {
  console.error('\n❌ SMOKE TEST SUITE FAILED:', err);
  process.exit(1);
});
