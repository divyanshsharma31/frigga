const mongoose = require('mongoose');
const { USER_ROLES } = require('./User');

const ISSUE_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'critical'];
const ISSUE_CATEGORIES = ['bug', 'performance', 'security', 'ui', 'infrastructure', 'feature'];

const commentSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Comment author ID is required'],
    },
    author: {
      type: String,
      required: [true, 'Comment author is required'],
      trim: true,
      minlength: [2, 'Author name must be at least 2 characters'],
      maxlength: [60, 'Author name cannot exceed 60 characters'],
    },
    authorRole: {
      type: String,
      enum: USER_ROLES,
      default: 'reporter',
    },
    message: {
      type: String,
      required: [true, 'Comment message is required'],
      trim: true,
      minlength: [2, 'Comment message must be at least 2 characters'],
      maxlength: [1000, 'Comment message cannot exceed 1000 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: 'Status must be one of: open, in_progress, resolved, closed',
      },
      default: 'open',
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: 'Priority must be one of: low, medium, high, critical',
      },
      default: 'medium',
    },
    category: {
      type: String,
      enum: {
        values: ISSUE_CATEGORIES,
        message: 'Category must be one of: bug, performance, security, ui, infrastructure, feature',
      },
      default: 'bug',
    },
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter ID is required'],
    },
    reporter: {
      type: String,
      required: [true, 'Reporter is required'],
      trim: true,
      minlength: [2, 'Reporter name must be at least 2 characters'],
      maxlength: [60, 'Reporter name cannot exceed 60 characters'],
    },
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [60, 'Assignee name cannot exceed 60 characters'],
      default: '',
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (tags) => Array.isArray(tags) && tags.length <= 8,
        message: 'An issue can have at most 8 tags',
      },
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

issueSchema.index({ status: 1, priority: 1, createdAt: -1 });
issueSchema.index({ category: 1, createdAt: -1 });
issueSchema.index({ reporterId: 1, createdAt: -1 });

const Issue = mongoose.model('Issue', issueSchema);

module.exports = {
  Issue,
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
  ISSUE_CATEGORIES,
};
