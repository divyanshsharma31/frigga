const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const { requireAuth } = require('../middleware/authMiddleware');
const {
  getIssues,
  getIssueStats,
  getIssueById,
  createIssue,
  updateIssue,
  deleteIssue,
  addComment,
  deleteComment,
} = require('../controllers/issueController');

const router = express.Router();

router.use(requireAuth);

router.get('/stats', asyncHandler(getIssueStats));
router.get('/', asyncHandler(getIssues));
router.get('/:id', asyncHandler(getIssueById));
router.post('/', asyncHandler(createIssue));
router.patch('/:id', asyncHandler(updateIssue));
router.delete('/:id', asyncHandler(deleteIssue));
router.post('/:id/comments', asyncHandler(addComment));
router.delete('/:id/comments/:commentId', asyncHandler(deleteComment));

module.exports = router;
