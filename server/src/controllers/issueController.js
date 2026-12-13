const mongoose = require('mongoose');
const {
  Issue,
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
  ISSUE_CATEGORIES,
} = require('../models/Issue');
const { User } = require('../models/User');
const {
  ApiError,
  validateCreateIssue,
  validateUpdateIssue,
  validateComment,
  escapeRegex,
} = require('../validators/issueValidator');

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  updated: { updatedAt: -1 },
  title: { title: 1, createdAt: -1 },
};

const RESOLVED_STATUSES = new Set(['resolved', 'closed']);

function assertValidObjectId(id, label = 'issue ID') {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} format.`);
  }
}

function isIssueOwner(user, issue) {
  return String(issue.reporterId) === String(user._id);
}

function canEditIssueFields(user, issue) {
  if (user.role === 'admin' || user.role === 'engineer') {
    return true;
  }
  return user.role === 'reporter' && isIssueOwner(user, issue) && issue.status === 'open';
}

function canDeleteIssue(user, issue) {
  if (user.role === 'admin') {
    return true;
  }
  return user.role === 'reporter' && isIssueOwner(user, issue) && issue.status === 'open';
}

function canDeleteComment(user, comment) {
  if (user.role === 'admin') {
    return true;
  }
  return String(comment.authorId) === String(user._id);
}

async function resolveAssignee(assigneeId) {
  if (assigneeId === null || assigneeId === '') {
    return { assigneeId: null, assignee: '' };
  }

  assertValidObjectId(assigneeId, 'assignee ID');
  const assigneeUser = await User.findById(assigneeId).select('_id name role').lean();
  if (!assigneeUser) {
    throw new ApiError(404, 'Selected assignee does not exist.');
  }
  if (!['engineer', 'admin'].includes(assigneeUser.role)) {
    throw new ApiError(400, 'Issues can only be assigned to engineers or admins.');
  }

  return {
    assigneeId: assigneeUser._id,
    assignee: assigneeUser.name,
  };
}

function buildIssueFilter(query, user) {
  const filter = {};

  if (query.status && query.status !== 'all') {
    if (!ISSUE_STATUSES.includes(query.status)) {
      throw new ApiError(400, `Invalid status filter. Allowed: ${ISSUE_STATUSES.join(', ')}.`);
    }
    filter.status = query.status;
  }

  if (query.priority && query.priority !== 'all') {
    if (!ISSUE_PRIORITIES.includes(query.priority)) {
      throw new ApiError(400, `Invalid priority filter. Allowed: ${ISSUE_PRIORITIES.join(', ')}.`);
    }
    filter.priority = query.priority;
  }

  if (query.category && query.category !== 'all') {
    if (!ISSUE_CATEGORIES.includes(query.category)) {
      throw new ApiError(400, `Invalid category filter. Allowed: ${ISSUE_CATEGORIES.join(', ')}.`);
    }
    filter.category = query.category;
  }

  if (query.scope === 'reported' && user) {
    filter.reporterId = user._id;
  } else if (query.scope === 'assigned' && user) {
    filter.assigneeId = user._id;
  }

  if (typeof query.search === 'string' && query.search.trim()) {
    const pattern = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { title: pattern },
      { description: pattern },
      { reporter: pattern },
      { assignee: pattern },
      { tags: pattern },
    ];
  }

  return filter;
}

function buildZeroedCounts(keys) {
  return keys.reduce((acc, key) => {
    acc[key] = 0;
    return acc;
  }, {});
}

/**
 * GET /api/issues
 */
async function getIssues(req, res) {
  const filter = buildIssueFilter(req.query, req.user);
  const sortKey = SORT_MAP[req.query.sortBy] ? req.query.sortBy : 'newest';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const rawLimit = Number.parseInt(req.query.limit, 10) || 10;
  const limit = Math.min(50, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  const [issues, total] = await Promise.all([
    Issue.find(filter).sort(SORT_MAP[sortKey]).skip(skip).limit(limit).lean(),
    Issue.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    data: issues,
    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  });
}

/**
 * GET /api/issues/stats
 */
async function getIssueStats(_req, res) {
  const [aggregated] = await Issue.aggregate([
    {
      $facet: {
        total: [{ $count: 'count' }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        openCritical: [
          {
            $match: {
              status: { $in: ['open', 'in_progress'] },
              priority: 'critical',
            },
          },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const byStatus = buildZeroedCounts(ISSUE_STATUSES);
  const byPriority = buildZeroedCounts(ISSUE_PRIORITIES);

  for (const entry of aggregated?.byStatus || []) {
    if (Object.prototype.hasOwnProperty.call(byStatus, entry._id)) {
      byStatus[entry._id] = entry.count;
    }
  }

  for (const entry of aggregated?.byPriority || []) {
    if (Object.prototype.hasOwnProperty.call(byPriority, entry._id)) {
      byPriority[entry._id] = entry.count;
    }
  }

  const total = aggregated?.total?.[0]?.count || 0;
  const openCritical = aggregated?.openCritical?.[0]?.count || 0;

  res.status(200).json({
    data: {
      total,
      openCritical,
      byStatus,
      byPriority,
    },
  });
}

/**
 * GET /api/issues/:id
 */
async function getIssueById(req, res) {
  assertValidObjectId(req.params.id);
  const issue = await Issue.findById(req.params.id).lean();
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }
  res.status(200).json({ data: issue });
}

/**
 * POST /api/issues
 */
async function createIssue(req, res) {
  const { valid, errors, data } = validateCreateIssue(req.body);
  if (!valid) {
    throw new ApiError(400, 'Issue validation failed.', errors);
  }

  if (req.user.role === 'reporter') {
    if (data.status !== undefined && data.status !== 'open') {
      throw new ApiError(403, 'Reporters can only create issues with status "open".');
    }
    if (data.assigneeId) {
      throw new ApiError(403, 'Only engineers and admins can assign issues.');
    }
  }

  const payload = {
    ...data,
    reporterId: req.user._id,
    reporter: req.user.name,
  };

  if (data.assigneeId !== undefined) {
    const resolvedAssignee = await resolveAssignee(data.assigneeId);
    payload.assigneeId = resolvedAssignee.assigneeId;
    payload.assignee = resolvedAssignee.assignee;
  }

  if (RESOLVED_STATUSES.has(payload.status)) {
    payload.resolvedAt = new Date();
  }

  const created = await Issue.create(payload);
  res.status(201).json({ data: created });
}

/**
 * PATCH /api/issues/:id
 */
async function updateIssue(req, res) {
  assertValidObjectId(req.params.id);
  const { valid, errors, data } = validateUpdateIssue(req.body);
  if (!valid) {
    throw new ApiError(400, 'Issue update validation failed.', errors);
  }

  const existing = await Issue.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Issue not found.');
  }

  if (req.user.role === 'reporter') {
    if (data.status !== undefined) {
      throw new ApiError(403, 'Only engineers and admins can change issue status.');
    }
    if (data.assigneeId !== undefined) {
      throw new ApiError(403, 'Only engineers and admins can assign issues.');
    }
  }

  if (!canEditIssueFields(req.user, existing)) {
    throw new ApiError(
      403,
      'You can only edit your own issues while they are still open.'
    );
  }

  if (data.assigneeId !== undefined) {
    const resolvedAssignee = await resolveAssignee(data.assigneeId);
    existing.assigneeId = resolvedAssignee.assigneeId;
    existing.assignee = resolvedAssignee.assignee;
  }

  const { assigneeId: _ignoredAssigneeId, ...otherFields } = data;
  Object.assign(existing, otherFields);

  if (data.status !== undefined) {
    if (RESOLVED_STATUSES.has(data.status)) {
      existing.resolvedAt = existing.resolvedAt || new Date();
    } else {
      existing.resolvedAt = null;
    }
  }

  const saved = await existing.save();
  res.status(200).json({ data: saved });
}

/**
 * DELETE /api/issues/:id
 */
async function deleteIssue(req, res) {
  assertValidObjectId(req.params.id);
  const existing = await Issue.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Issue not found.');
  }

  if (!canDeleteIssue(req.user, existing)) {
    throw new ApiError(
      403,
      'Only admins (or the reporter while the issue is still open) can delete this issue.'
    );
  }

  await existing.deleteOne();
  res.status(200).json({
    message: 'Issue deleted successfully.',
    data: { id: req.params.id },
  });
}

/**
 * POST /api/issues/:id/comments
 */
async function addComment(req, res) {
  assertValidObjectId(req.params.id);
  const { valid, errors, data } = validateComment(req.body);
  if (!valid) {
    throw new ApiError(400, 'Comment validation failed.', errors);
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  issue.comments.push({
    authorId: req.user._id,
    author: req.user.name,
    authorRole: req.user.role,
    message: data.message,
  });

  const saved = await issue.save();
  res.status(201).json({ data: saved });
}

/**
 * DELETE /api/issues/:id/comments/:commentId
 */
async function deleteComment(req, res) {
  assertValidObjectId(req.params.id);
  assertValidObjectId(req.params.commentId, 'comment ID');

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const comment = issue.comments.id(req.params.commentId);
  if (!comment) {
    throw new ApiError(404, 'Comment not found.');
  }

  if (!canDeleteComment(req.user, comment)) {
    throw new ApiError(403, 'You can only delete your own triage notes.');
  }

  comment.deleteOne();
  const saved = await issue.save();
  res.status(200).json({ data: saved });
}

module.exports = {
  getIssues,
  getIssueStats,
  getIssueById,
  createIssue,
  updateIssue,
  deleteIssue,
  addComment,
  deleteComment,
};
