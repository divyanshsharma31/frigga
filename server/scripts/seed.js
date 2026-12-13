const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../src/config/db');
const { User } = require('../src/models/User');
const { Issue } = require('../src/models/Issue');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/triagedesk';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Demo@1234';

async function runSeed() {
  try {
    await connectDB(MONGODB_URI);

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    await User.deleteMany({});
    await Issue.deleteMany({});

    const [maya, devon, priya] = await User.insertMany([
      {
        name: 'Maya Chen',
        email: 'maya@triagedesk.dev',
        passwordHash,
        role: 'reporter',
      },
      {
        name: 'Devon Brooks',
        email: 'devon@triagedesk.dev',
        passwordHash,
        role: 'engineer',
      },
      {
        name: 'Priya Nair',
        email: 'priya@triagedesk.dev',
        passwordHash,
        role: 'admin',
      },
    ]);

    const sampleIssues = [
      {
        title: 'Checkout webhook retries fail with HTTP 409 on duplicate payment events',
        description:
          'Stripe payment_intent.succeeded webhooks sent twice within 300ms trigger a duplicate key error instead of returning an idempotent 200 OK.',
        status: 'open',
        priority: 'critical',
        category: 'bug',
        reporterId: maya._id,
        reporter: maya.name,
        assigneeId: devon._id,
        assignee: devon.name,
        tags: ['payments', 'webhooks', 'idempotency'],
        comments: [
          {
            authorId: devon._id,
            author: devon.name,
            authorRole: devon.role,
            message:
              'Reproduced locally using Stripe CLI event replay. Adding an idempotency key lookup before order mutation.',
          },
        ],
      },
      {
        title: 'Dashboard analytics query exceeds 2.4s under 50k rows',
        description:
          'The monthly cohort endpoint runs an unindexed $lookup across invoice lines, causing p95 latency spikes during morning traffic.',
        status: 'in_progress',
        priority: 'high',
        category: 'performance',
        reporterId: maya._id,
        reporter: maya.name,
        assigneeId: devon._id,
        assignee: devon.name,
        tags: ['mongodb', 'indexing', 'latency'],
        comments: [
          {
            authorId: devon._id,
            author: devon.name,
            authorRole: devon.role,
            message:
              'Compound index on { organizationId: 1, createdAt: -1 } reduced explain() scan from 52k docs to 410 docs.',
          },
        ],
      },
      {
        title: 'Content-Security-Policy header blocks embedded SVG avatars on Safari',
        description:
          'img-src directive omits data: URIs for generated fallback initials, producing broken avatar icons in Safari 17.',
        status: 'open',
        priority: 'medium',
        category: 'ui',
        reporterId: maya._id,
        reporter: maya.name,
        assigneeId: null,
        assignee: '',
        tags: ['safari', 'csp', 'frontend'],
        comments: [],
      },
      {
        title: 'Rotate expired staging TLS certificate on API gateway',
        description:
          'Staging ingress certificate expired at 03:00 UTC, blocking automated integration pipelines from reaching the staging environment.',
        status: 'resolved',
        priority: 'high',
        category: 'infrastructure',
        reporterId: priya._id,
        reporter: priya.name,
        assigneeId: devon._id,
        assignee: devon.name,
        tags: ['tls', 'staging', 'devops'],
        resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 6),
        comments: [
          {
            authorId: devon._id,
            author: devon.name,
            authorRole: devon.role,
            message: 'Renewed cert via cert-manager and verified automated renewal cron job.',
          },
        ],
      },
      {
        title: 'Enforce strict rate limiting on password reset endpoint',
        description:
          'POST /api/auth/forgot-password currently lacks per-IP throttling and should cap bursts at 5 requests per 15 minutes.',
        status: 'in_progress',
        priority: 'critical',
        category: 'security',
        reporterId: priya._id,
        reporter: priya.name,
        assigneeId: priya._id,
        assignee: priya.name,
        tags: ['security', 'rate-limit', 'auth'],
        comments: [],
      },
      {
        title: 'Support CSV export of filtered triage issues',
        description:
          'Operations leads want a one-click export button to download the current filtered issue list for weekly incident retrospectives.',
        status: 'closed',
        priority: 'low',
        category: 'feature',
        reporterId: maya._id,
        reporter: maya.name,
        assigneeId: devon._id,
        assignee: devon.name,
        tags: ['export', 'reporting'],
        resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
        comments: [],
      },
    ];

    const inserted = await Issue.insertMany(sampleIssues);
    console.log('[Seed] Created 3 demo users (password:', DEMO_PASSWORD, ')');
    console.log('       - maya@triagedesk.dev (reporter)');
    console.log('       - devon@triagedesk.dev (engineer)');
    console.log('       - priya@triagedesk.dev (admin)');
    console.log(`[Seed] Inserted ${inserted.length} sample issues into MongoDB.`);
  } catch (error) {
    console.error('[Seed Error]', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

runSeed();
