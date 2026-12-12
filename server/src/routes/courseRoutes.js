const express = require('express');
const {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
} = require('../controllers/courseController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getCourses);
router.get('/:id', optionalAuth, getCourseById);

router.post('/', protect, authorize('teacher', 'admin'), createCourse);
router.put('/:id', protect, authorize('teacher', 'admin'), updateCourse);
router.delete('/:id', protect, authorize('teacher', 'admin'), deleteCourse);

router.post(
  '/:id/materials',
  protect,
  authorize('teacher', 'admin'),
  upload.single('file'),
  addMaterial
);
router.delete(
  '/:id/materials/:materialId',
  protect,
  authorize('teacher', 'admin'),
  deleteMaterial
);

module.exports = router;
