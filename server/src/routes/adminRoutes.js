const express = require('express');
const {
  getStats,
  getAllUsers,
  toggleUserLock,
  updateUserRole,
  getAllCoursesAdmin,
  updateCourseStatusAdmin,
  deleteCourseAdmin,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/lock', toggleUserLock);
router.patch('/users/:id/role', updateUserRole);

router.get('/courses', getAllCoursesAdmin);
router.patch('/courses/:id/status', updateCourseStatusAdmin);
router.delete('/courses/:id', deleteCourseAdmin);

module.exports = router;
