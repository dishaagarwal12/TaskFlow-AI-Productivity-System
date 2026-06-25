const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getTaskSummary,
  getAiSummary,
} = require('../controllers/taskController');

// These two routes must come before /:id to avoid route conflicts
router.get('/summary', protect, getTaskSummary);
router.post('/ai-summary', protect, getAiSummary);

router.route('/').get(protect, getTasks).post(protect, createTask);
router.route('/:id').get(protect, getTaskById).put(protect, updateTask).delete(protect, deleteTask);

module.exports = router;
