const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(r))
      });
    });
  });
}

test('Task 1: Express + EJS SSR form rendering and submission', async () => {
  const app = require('../Level-1-Beginner/Task-1-HTML-SSR-Express/server');
  const srv = await startServer(app);
  try {
    const home = await fetch(`${srv.baseUrl}/`);
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.match(homeHtml, /Intern Profile Submission Form/);

    const post = await fetch(`${srv.baseUrl}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        fullName: 'Rohan Mehta',
        email: 'rohan@example.com',
        track: 'Full Stack Development',
        experience: 'Intermediate',
        message: 'Master Express and EJS'
      })
    });
    assert.equal(post.status, 200);
    const resultHtml = await post.text();
    assert.match(resultHtml, /Rohan Mehta/);
    assert.match(resultHtml, /Master Express and EJS/);
  } finally {
    await srv.close();
  }
});

test('Task 2: Server-side validation and temporary server storage', async () => {
  const { app, validatedStore } = require('../Level-1-Beginner/Task-2-Inline-Styles-Validation/server');
  validatedStore.length = 0;
  const srv = await startServer(app);
  try {
    const invalidRes = await fetch(`${srv.baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        fullName: 'Al',
        email: 'bad-email',
        age: '10',
        phone: '123',
        track: 'Full Stack',
        hoursPerWeek: '15'
      })
    });
    assert.equal(invalidRes.status, 400);
    const errHtml = await invalidRes.text();
    assert.match(errHtml, /Server-Side Validation Failed/);

    const validRes = await fetch(`${srv.baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        fullName: 'Priya Sharma',
        email: 'priya@example.com',
        age: '22',
        phone: '+91 9876543210',
        track: 'Full Stack',
        mode: 'Remote',
        hoursPerWeek: '20',
        terms: 'on'
      })
    });
    assert.equal(validRes.status, 201);
    const okHtml = await validRes.text();
    assert.match(okHtml, /Priya Sharma/);
    assert.equal(validatedStore.length, 1);
  } finally {
    await srv.close();
  }
});

test('Task 3 & Task 4: Static responsive site and SPA shell serve cleanly', async () => {
  const task3App = require('../Level-2-Intermediate/Task-3-Advanced-CSS-Responsive/server');
  const task4App = require('../Level-2-Intermediate/Task-4-Complex-Validation-DOM-Routing/server');
  const s3 = await startServer(task3App);
  const s4 = await startServer(task4App);
  try {
    const r3 = await fetch(`${s3.baseUrl}/`);
    assert.equal(r3.status, 200);
    assert.match(await r3.text(), /bootstrap@5\.3\.3/);

    const r4 = await fetch(`${s4.baseUrl}/`);
    assert.equal(r4.status, 200);
    const html4 = await r4.text();
    assert.match(html4, /passwordChecklist/);
    assert.match(html4, /#\/register/);
  } finally {
    await s3.close();
    await s4.close();
  }
});

test('Task 5: RESTful API CRUD operations', async () => {
  const app = require('../Level-3-Advanced/Task-5-REST-API-Frontend/server');
  const srv = await startServer(app);
  try {
    const list1 = await (await fetch(`${srv.baseUrl}/api/projects`)).json();
    assert.ok(list1.count >= 2);

    const createRes = await fetch(`${srv.baseUrl}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'API Gateway',
        category: 'Backend',
        priority: 'High',
        status: 'Planned',
        description: 'Handles routing'
      })
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;

    const patchRes = await fetch(`${srv.baseUrl}/api/projects/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Completed' })
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).data.status, 'Completed');

    const delRes = await fetch(`${srv.baseUrl}/api/projects/${created.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const notFound = await fetch(`${srv.baseUrl}/api/projects/${created.id}`);
    assert.equal(notFound.status, 404);
  } finally {
    await srv.close();
  }
});

test('Task 6: SQLite database persistence, authentication & authorization checks', async () => {
  const { createApp } = require('../Level-3-Advanced/Task-6-Database-Auth/server');
  const { app, db } = createApp({ dbPath: ':memory:' });
  const srv = await startServer(app);
  try {
    // Unauthenticated request rejected
    const unauth = await fetch(`${srv.baseUrl}/api/submissions`);
    assert.equal(unauth.status, 401);

    // Register User A
    const regA = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User A', email: 'a@example.com', password: 'password123' })
    });
    assert.equal(regA.status, 201);
    const { token: tokenA } = await regA.json();

    // Register User B
    const regB = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'User B', email: 'b@example.com', password: 'password123' })
    });
    const { token: tokenB } = await regB.json();

    // User A creates submission
    const createRes = await fetch(`${srv.baseUrl}/api/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        projectTitle: 'Secure SQLite App',
        track: 'Backend',
        summary: 'Implemented scrypt and JWT auth'
      })
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;

    // User B cannot delete User A's submission (403 Forbidden)
    const forbidRes = await fetch(`${srv.baseUrl}/api/submissions/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    assert.equal(forbidRes.status, 403);

    // User A can list and delete own submission
    const listA = await (
      await fetch(`${srv.baseUrl}/api/submissions`, { headers: { Authorization: `Bearer ${tokenA}` } })
    ).json();
    assert.equal(listA.count, 1);

    const delA = await fetch(`${srv.baseUrl}/api/submissions/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    assert.equal(delA.status, 200);
  } finally {
    db.close();
    await srv.close();
  }
});

test('Task 7: OAuth 2.0 PKCE, external API fallback, error handling & rate limiting', async () => {
  const { createApp } = require('../Level-4-Expert/Task-7-External-API-OAuth-RateLimit/server');
  const app = createApp({ windowMs: 10_000, maxRequests: 4 });
  const srv = await startServer(app);
  try {
    // OAuth 2.0 + PKCE flow
    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');

    const authRes = await fetch(
      `${srv.baseUrl}/oauth/authorize?client_id=test-client&code_challenge=${challenge}&scope=read:profile`
    );
    assert.equal(authRes.status, 200);
    const { code } = await authRes.json();

    const tokenRes = await fetch(`${srv.baseUrl}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, client_id: 'test-client', code_verifier: verifier })
    });
    assert.equal(tokenRes.status, 200);
    const { access_token } = await tokenRes.json();

    // Call 1: OAuth profile
    const profRes = await fetch(`${srv.baseUrl}/api/oauth/profile`, {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.headers.get('x-ratelimit-remaining'), '3');

    // Call 2: External weather API (live or resilient offline fallback)
    const weatherRes = await fetch(`${srv.baseUrl}/api/external/weather?city=Bengaluru`);
    assert.equal(weatherRes.status, 200);
    const weatherJson = await weatherRes.json();
    assert.equal(weatherJson.city, 'Bengaluru');

    // Call 3: Centralized error handler
    const errRes = await fetch(`${srv.baseUrl}/api/debug/error`);
    assert.equal(errRes.status, 400);
    const errJson = await errRes.json();
    assert.equal(errJson.error.code, 'VALIDATION_ERROR');

    // Call 4 (reaches limit of 4)
    const ok4 = await fetch(`${srv.baseUrl}/api/external/github/octocat`);
    assert.equal(ok4.status, 200);

    // Call 5 (exceeds maxRequests=4 -> 429)
    const limited = await fetch(`${srv.baseUrl}/api/external/github/octocat`);
    assert.equal(limited.status, 429);
    const limitedJson = await limited.json();
    assert.equal(limitedJson.error.code, 'RATE_LIMIT_EXCEEDED');
  } finally {
    await srv.close();
  }
});

test('Task 8: Middleware pipeline, server-side caching & background job queue', async () => {
  const { createApp } = require('../Level-4-Expert/Task-8-Middleware-JobQueue-Caching/server');
  const { app } = createApp({ computeDelayMs: 20, jobDelayMs: 15 });
  const srv = await startServer(app);
  try {
    // Cache MISS then HIT
    const missRes = await fetch(`${srv.baseUrl}/api/analytics?bucket=daily`);
    assert.equal(missRes.status, 200);
    assert.equal(missRes.headers.get('x-cache'), 'MISS');
    assert.ok(missRes.headers.get('x-request-id'));

    const hitRes = await fetch(`${srv.baseUrl}/api/analytics?bucket=daily`);
    assert.equal(hitRes.status, 200);
    assert.equal(hitRes.headers.get('x-cache'), 'HIT');

    // Background job queue
    const enqueueRes = await fetch(`${srv.baseUrl}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'report.generate', payload: { name: 'E2E Report' } })
    });
    assert.equal(enqueueRes.status, 202);
    const { job } = await enqueueRes.json();

    // Poll until background worker completes
    let finalJob = null;
    for (let i = 0; i < 20; i += 1) {
      await new Promise((r) => setTimeout(r, 25));
      const check = await (await fetch(`${srv.baseUrl}/api/jobs/${job.id}`)).json();
      if (check.job.status === 'completed') {
        finalJob = check.job;
        break;
      }
    }
    assert.ok(finalJob, 'Background job should reach completed status');
    assert.equal(finalJob.progress, 100);
    assert.equal(finalJob.result.reportName, 'E2E Report');

    const logsRes = await (await fetch(`${srv.baseUrl}/api/logs`)).json();
    assert.ok(logsRes.logs.length >= 3);
  } finally {
    await srv.close();
  }
});
