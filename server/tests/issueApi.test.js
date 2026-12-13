const { describe, it, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';

const { createApp } = require('../src/app');
const { Issue } = require('../src/models/Issue');
const { User } = require('../src/models/User');
const { signAuthToken } = require('../src/middleware/authMiddleware');

const USERS = {
  reporter: {
    _id: '507f1f77bcf86cd799439001',
    name: 'Maya Chen',
    email: 'maya@triagedesk.dev',
    role: 'reporter',
  },
  engineer: {
    _id: '507f1f77bcf86cd799439002',
    name: 'Devon Brooks',
    email: 'devon@triagedesk.dev',
    role: 'engineer',
  },
  admin: {
    _id: '507f1f77bcf86cd799439003',
    name: 'Priya Nair',
    email: 'priya@triagedesk.dev',
    role: 'admin',
  },
};

const restores = [];

function stub(target, method, replacement) {
  const original = target[method];
  target[method] = replacement;
  restores.push(() => {
    target[method] = original;
  });
}

function stubAuthUser(user) {
  stub(User, 'findById', () => ({
    select: () => ({
      lean: async () => user,
    }),
  }));
  return signAuthToken(user);
}

describe('Auth & Issues REST API', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(() => {
    while (restores.length > 0) {
      const restore = restores.pop();
      restore();
    }
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/health returns service readiness payload without auth', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.status, 'ok');
    assert.ok(body.database);
  });

  it('rejects unauthenticated access to /api/issues with 401', async () => {
    const res = await fetch(`${baseUrl}/api/issues`);
    assert.equal(res.status, 401);
  });

  it('POST /api/auth/register returns 409 when email already exists', async () => {
    stub(User, 'findOne', () => ({
      lean: async () => USERS.reporter,
    }));

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Maya Chen',
        email: 'maya@triagedesk.dev',
        password: 'Password123',
        role: 'reporter',
      }),
    });

    assert.equal(res.status, 409);
  });

  it('GET /api/issues returns paginated issues for authenticated user', async () => {
    const token = stubAuthUser(USERS.reporter);
    const sampleDocs = [
      {
        _id: '507f1f77bcf86cd799439011',
        title: 'Database timeout',
        description: 'Connection pool exhausted during peak load.',
        status: 'open',
        priority: 'high',
        category: 'performance',
        reporterId: USERS.reporter._id,
        reporter: USERS.reporter.name,
        comments: [],
      },
    ];

    stub(Issue, 'find', () => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => sampleDocs,
          }),
        }),
      }),
    }));
    stub(Issue, 'countDocuments', async () => 1);

    const res = await fetch(`${baseUrl}/api/issues?status=open&page=1&limit=10`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.data.length, 1);
    assert.deepEqual(body.pagination, {
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });

  it('GET /api/issues/stats normalizes aggregation facet output', async () => {
    const token = stubAuthUser(USERS.engineer);

    stub(Issue, 'aggregate', async () => [
      {
        total: [{ count: 5 }],
        byStatus: [
          { _id: 'open', count: 3 },
          { _id: 'resolved', count: 2 },
        ],
        byPriority: [
          { _id: 'critical', count: 1 },
          { _id: 'medium', count: 4 },
        ],
        openCritical: [{ count: 1 }],
      },
    ]);

    const res = await fetch(`${baseUrl}/api/issues/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.deepEqual(body.data, {
      total: 5,
      openCritical: 1,
      byStatus: { open: 3, in_progress: 0, resolved: 2, closed: 0 },
      byPriority: { low: 0, medium: 4, high: 0, critical: 1 },
    });
  });

  it('POST /api/issues sets reporter from req.user and blocks reporter from setting resolved status', async () => {
    const token = stubAuthUser(USERS.reporter);

    const forbiddenRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Broken export button',
        description: 'Clicking CSV export returns an empty file in Chrome.',
        status: 'resolved',
      }),
    });
    assert.equal(forbiddenRes.status, 403);

    stub(Issue, 'create', async (payload) => ({
      _id: '507f1f77bcf86cd799439012',
      ...payload,
      comments: [],
    }));

    const okRes = await fetch(`${baseUrl}/api/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: 'Broken export button',
        description: 'Clicking CSV export returns an empty file in Chrome.',
        priority: 'medium',
        category: 'ui',
        tags: ['csv', 'ui'],
      }),
    });
    const okBody = await okRes.json();

    assert.equal(okRes.status, 201);
    assert.equal(okBody.data.reporter, 'Maya Chen');
    assert.equal(okBody.data.reporterId, USERS.reporter._id);
  });

  it('PATCH /api/issues/:id blocks reporter from changing issue status', async () => {
    const token = stubAuthUser(USERS.reporter);

    stub(Issue, 'findById', async () => ({
      _id: '507f1f77bcf86cd799439011',
      reporterId: USERS.reporter._id,
      status: 'open',
    }));

    const res = await fetch(`${baseUrl}/api/issues/507f1f77bcf86cd799439011`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status: 'resolved' }),
    });

    assert.equal(res.status, 403);
  });

  it('DELETE /api/issues/:id blocks engineers and allows admins', async () => {
    const engineerToken = stubAuthUser(USERS.engineer);
    stub(Issue, 'findById', async () => ({
      _id: '507f1f77bcf86cd799439011',
      reporterId: USERS.reporter._id,
      status: 'open',
      deleteOne: async () => {},
    }));

    const engineerRes = await fetch(`${baseUrl}/api/issues/507f1f77bcf86cd799439011`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${engineerToken}` },
    });
    assert.equal(engineerRes.status, 403);

    // Re-stub for admin request
    const adminToken = stubAuthUser(USERS.admin);
    stub(Issue, 'findById', async () => ({
      _id: '507f1f77bcf86cd799439011',
      reporterId: USERS.reporter._id,
      status: 'open',
      deleteOne: async () => {},
    }));

    const adminRes = await fetch(`${baseUrl}/api/issues/507f1f77bcf86cd799439011`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRes.status, 200);
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const res = await fetch(`${baseUrl}/api/unknown-route`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.match(body.error.message, /Route not found/);
  });
});
