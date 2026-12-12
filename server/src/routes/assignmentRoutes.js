const express = require('express');
const {
  createAssignment,
  getCourseAssignments,
  getMyAssignments,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
} = require('../controllers/assignmentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/my', getMyAssignments);
router.get('/course/:courseId', getCourseAssignments);

router.post('/', authorize('teacher', 'admin'), upload.single('attachment'), createAssignment);
router.put('/:id', authorize('teacher', 'admin'), updateAssignment);
router.delete('/:id', authorize('teacher', 'admin'), deleteAssignment);

router.post('/:id/submit', authorize('student'), upload.single('file'), submitAssignment);
router.get('/:id/submissions', authorize('teacher', 'admin'), getAssignmentSubmissions);
router.put('/submissions/:submissionId/grade', authorize('teacher', 'admin'), gradeSubmission);

module.exports = router;
