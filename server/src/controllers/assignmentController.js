const Assignment = require('../models/Assignment');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Create assignment for a course
// @route   POST /api/assignments
// @access  Private (Owner Teacher, Admin)
const createAssignment = asyncHandler(async (req, res, next) => {
  const { courseId, title, description, dueDate, maxScore } = req.body;

  if (!courseId || !title || !description || !dueDate) {
    return next(new AppError('Vui lòng nhập đầy đủ thông tin bài tập và hạn nộp.', 400));
  }

  const course = await Course.findById(courseId);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role !== 'admin' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền tạo bài tập cho khóa học này.', 403));
  }

  const assignment = await Assignment.create({
    course: course._id,
    teacher: req.user._id,
    title,
    description,
    dueDate,
    maxScore: maxScore ? Number(maxScore) : 10,
    attachmentUrl: req.file ? `/uploads/${req.file.filename}` : '',
    attachmentName: req.file ? req.file.originalname : '',
  });

  res.status(201).json({
    success: true,
    message: 'Tạo bài tập thành công.',
    assignment,
  });
});

// @desc    Get assignments for a course
// @route   GET /api/assignments/course/:courseId
// @access  Private (Enrolled Student, Course Teacher, Admin)
const getCourseAssignments = asyncHandler(async (req, res, next) => {
  const { courseId } = req.params;
  const course = await Course.findById(courseId);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role === 'student') {
    const enrolled = await Enrollment.findOne({ student: req.user._id, course: courseId });
    if (!enrolled) {
      return next(new AppError('Bạn cần ghi danh khóa học để xem bài tập.', 403));
    }
  } else if (req.user.role === 'teacher' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền xem bài tập của khóa học này.', 403));
  }

  const assignments = await Assignment.find({ course: courseId })
    .sort({ dueDate: 1 })
    .lean();

  const assignmentIds = assignments.map((a) => a._id);

  if (req.user.role === 'student') {
    const mySubs = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignmentIds },
    }).lean();
    const subMap = new Map(mySubs.map((s) => [s.assignment.toString(), s]));

    const result = assignments.map((a) => ({
      ...a,
      mySubmission: subMap.get(a._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      count: result.length,
      assignments: result,
    });
  }

  // Teacher / Admin: attach submission counts
  const subStats = await Submission.aggregate([
    { $match: { assignment: { $in: assignmentIds } } },
    {
      $group: {
        _id: '$assignment',
        totalSubmissions: { $sum: 1 },
        gradedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] },
        },
      },
    },
  ]);

  const statsMap = new Map(subStats.map((s) => [s._id.toString(), s]));
  const result = assignments.map((a) => {
    const stat = statsMap.get(a._id.toString());
    return {
      ...a,
      submissionCount: stat ? stat.totalSubmissions : 0,
      gradedCount: stat ? stat.gradedCount : 0,
    };
  });

  res.status(200).json({
    success: true,
    count: result.length,
    assignments: result,
  });
});

// @desc    Get unified assignments for current user (Student enrolled courses / Teacher courses)
// @route   GET /api/assignments/my
// @access  Private
const getMyAssignments = asyncHandler(async (req, res) => {
  if (req.user.role === 'student') {
    const enrollments = await Enrollment.find({ student: req.user._id }).select('course').lean();
    const courseIds = enrollments.map((e) => e.course);

    const assignments = await Assignment.find({ course: { $in: courseIds } })
      .populate('course', 'title code')
      .sort({ dueDate: 1 })
      .lean();

    const mySubs = await Submission.find({
      student: req.user._id,
      assignment: { $in: assignments.map((a) => a._id) },
    }).lean();
    const subMap = new Map(mySubs.map((s) => [s.assignment.toString(), s]));

    const result = assignments.map((a) => ({
      ...a,
      mySubmission: subMap.get(a._id.toString()) || null,
    }));

    return res.status(200).json({
      success: true,
      count: result.length,
      assignments: result,
    });
  }

  // Teacher or Admin
  const filter = req.user.role === 'teacher' ? { teacher: req.user._id } : {};
  const assignments = await Assignment.find(filter)
    .populate('course', 'title code')
    .sort({ createdAt: -1 })
    .lean();

  const assignmentIds = assignments.map((a) => a._id);
  const subStats = await Submission.aggregate([
    { $match: { assignment: { $in: assignmentIds } } },
    {
      $group: {
        _id: '$assignment',
        totalSubmissions: { $sum: 1 },
        gradedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'graded'] }, 1, 0] },
        },
      },
    },
  ]);
  const statsMap = new Map(subStats.map((s) => [s._id.toString(), s]));

  const result = assignments.map((a) => {
    const stat = statsMap.get(a._id.toString());
    return {
      ...a,
      submissionCount: stat ? stat.totalSubmissions : 0,
      gradedCount: stat ? stat.gradedCount : 0,
    };
  });

  res.status(200).json({
    success: true,
    count: result.length,
    assignments: result,
  });
});

// @desc    Update assignment
// @route   PUT /api/assignments/:id
// @access  Private (Owner Teacher, Admin)
const updateAssignment = asyncHandler(async (req, res, next) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    return next(new AppError('Không tìm thấy bài tập.', 404));
  }

  if (req.user.role !== 'admin' && assignment.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền chỉnh sửa bài tập này.', 403));
  }

  const { title, description, dueDate, maxScore } = req.body;
  if (title) assignment.title = title;
  if (description) assignment.description = description;
  if (dueDate) assignment.dueDate = dueDate;
  if (maxScore) assignment.maxScore = Number(maxScore);

  await assignment.save();

  res.status(200).json({
    success: true,
    message: 'Cập nhật bài tập thành công.',
    assignment,
  });
});

// @desc    Delete assignment
// @route   DELETE /api/assignments/:id
// @access  Private (Owner Teacher, Admin)
const deleteAssignment = asyncHandler(async (req, res, next) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    return next(new AppError('Không tìm thấy bài tập.', 404));
  }

  if (req.user.role !== 'admin' && assignment.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền xóa bài tập này.', 403));
  }

  await Promise.all([
    Submission.deleteMany({ assignment: assignment._id }),
    assignment.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Đã xóa bài tập.',
  });
});

// @desc    Submit assignment (file and/or text)
// @route   POST /api/assignments/:id/submit
// @access  Private (Enrolled Student)
const submitAssignment = asyncHandler(async (req, res, next) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    return next(new AppError('Không tìm thấy bài tập.', 404));
  }

  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: assignment.course,
  });
  if (!enrollment) {
    return next(new AppError('Bạn phải ghi danh khóa học mới có thể nộp bài.', 403));
  }

  const { contentText } = req.body;
  const hasFile = Boolean(req.file);
  const hasText = Boolean(contentText && contentText.trim());

  if (!hasFile && !hasText) {
    return next(new AppError('Vui lòng nhập nội dung bài làm hoặc tải lên tệp đính kèm.', 400));
  }

  let submission = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id,
  });

  if (submission && submission.status === 'graded') {
    return next(new AppError('Bài tập này đã được giảng viên chấm điểm, không thể nộp lại.', 400));
  }

  if (submission) {
    if (hasText) submission.contentText = contentText.trim();
    if (hasFile) {
      submission.fileUrl = `/uploads/${req.file.filename}`;
      submission.fileName = req.file.originalname;
    }
    submission.submittedAt = new Date();
    await submission.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      course: assignment.course,
      student: req.user._id,
      contentText: hasText ? contentText.trim() : '',
      fileUrl: hasFile ? `/uploads/${req.file.filename}` : '',
      fileName: hasFile ? req.file.originalname : '',
    });
  }

  res.status(201).json({
    success: true,
    message: 'Nộp bài tập thành công.',
    submission,
  });
});

// @desc    Get all submissions for an assignment
// @route   GET /api/assignments/:id/submissions
// @access  Private (Owner Teacher, Admin)
const getAssignmentSubmissions = asyncHandler(async (req, res, next) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    return next(new AppError('Không tìm thấy bài tập.', 404));
  }

  const course = await Course.findById(assignment.course);
  if (
    req.user.role !== 'admin' &&
    course &&
    course.teacher.toString() !== req.user._id.toString()
  ) {
    return next(new AppError('Bạn không có quyền xem bài nộp của bài tập này.', 403));
  }

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('student', 'name email department')
    .sort({ submittedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    assignment,
    count: submissions.length,
    submissions,
  });
});

// @desc    Grade a student submission
// @route   PUT /api/assignments/submissions/:submissionId/grade
// @access  Private (Owner Teacher, Admin)
const gradeSubmission = asyncHandler(async (req, res, next) => {
  const { score, feedback } = req.body;

  if (score === undefined || score === null || score === '') {
    return next(new AppError('Vui lòng nhập điểm số.', 400));
  }

  const submission = await Submission.findById(req.params.submissionId).populate('assignment');
  if (!submission) {
    return next(new AppError('Không tìm thấy bài nộp.', 404));
  }

  const course = await Course.findById(submission.course);
  if (
    req.user.role !== 'admin' &&
    course &&
    course.teacher.toString() !== req.user._id.toString()
  ) {
    return next(new AppError('Bạn không có quyền chấm điểm bài nộp này.', 403));
  }

  const numericScore = Number(score);
  const maxScore = submission.assignment ? submission.assignment.maxScore : 10;
  if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > maxScore) {
    return next(new AppError(`Điểm số phải nằm trong khoảng từ 0 đến ${maxScore}.`, 400));
  }

  submission.score = numericScore;
  submission.feedback = feedback || '';
  submission.status = 'graded';
  submission.gradedAt = new Date();
  submission.gradedBy = req.user._id;

  await submission.save();
  await submission.populate('student', 'name email department');

  res.status(200).json({
    success: true,
    message: 'Chấm điểm bài tập thành công.',
    submission,
  });
});

module.exports = {
  createAssignment,
  getCourseAssignments,
  getMyAssignments,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
};
