const express = require('express');
const {
  enrollCourse,
  getMyEnrollments,
  toggleMaterialComplete,
  getCourseStudents,
  unenrollCourse,
} = require('../controllers/enrollmentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', authorize('student'), enrollCourse);
router.get('/my', authorize('student'), getMyEnrollments);
router.patch('/:courseId/progress', authorize('student'), toggleMaterialComplete);
router.delete('/:courseId', authorize('student'), unenrollCourse);

router.get('/course/:courseId', authorize('teacher', 'admin'), getCourseStudents);

module.exports = router;
