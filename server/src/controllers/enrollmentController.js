const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Enroll current student in a course
// @route   POST /api/enrollments
// @access  Private (Student)
const enrollCourse = asyncHandler(async (req, res, next) => {
  const { courseId } = req.body;
  if (!courseId) {
    return next(new AppError('Vui lòng cung cấp ID khóa học.', 400));
  }

  const course = await Course.findById(courseId);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (course.status !== 'open') {
    return next(new AppError('Khóa học này hiện đang đóng ghi danh.', 400));
  }

  const existing = await Enrollment.findOne({
    student: req.user._id,
    course: course._id,
  });

  if (existing) {
    return next(new AppError('Bạn đã ghi danh vào khóa học này rồi.', 409));
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    completedMaterials: [],
    progress: 0,
    status: 'active',
  });

  res.status(201).json({
    success: true,
    message: `Ghi danh thành công khóa học "${course.title}".`,
    enrollment,
  });
});

// @desc    Get current student's enrollments
// @route   GET /api/enrollments/my
// @access  Private (Student)
const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      populate: { path: 'teacher', select: 'name email department' },
    })
    .sort({ enrolledAt: -1 })
    .lean();

  // Filter out dangling courses if any
  const validEnrollments = enrollments.filter((e) => e.course !== null);

  res.status(200).json({
    success: true,
    count: validEnrollments.length,
    enrollments: validEnrollments,
  });
});

// @desc    Toggle material completion & recalculate course progress
// @route   PATCH /api/enrollments/:courseId/progress
// @access  Private (Student)
const toggleMaterialComplete = asyncHandler(async (req, res, next) => {
  const { materialId } = req.body;
  const { courseId } = req.params;

  if (!materialId) {
    return next(new AppError('Vui lòng cung cấp materialId.', 400));
  }

  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ student: req.user._id, course: courseId }),
  ]);

  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }
  if (!enrollment) {
    return next(new AppError('Bạn chưa ghi danh khóa học này.', 403));
  }

  const materialExists = course.materials.some((m) => m._id.toString() === materialId);
  if (!materialExists) {
    return next(new AppError('Tài liệu không thuộc khóa học này.', 404));
  }

  const idx = enrollment.completedMaterials.findIndex((id) => id.toString() === materialId);
  if (idx === -1) {
    enrollment.completedMaterials.push(materialId);
  } else {
    enrollment.completedMaterials.splice(idx, 1);
  }

  const totalMaterials = course.materials.length;
  enrollment.progress =
    totalMaterials === 0
      ? 0
      : Math.round((enrollment.completedMaterials.length / totalMaterials) * 100);
  enrollment.status = totalMaterials > 0 && enrollment.progress === 100 ? 'completed' : 'active';

  await enrollment.save();

  res.status(200).json({
    success: true,
    message: idx === -1 ? 'Đã đánh dấu hoàn thành bài học.' : 'Đã bỏ đánh dấu hoàn thành.',
    enrollment,
  });
});

// @desc    Get enrolled students for a course
// @route   GET /api/enrollments/course/:courseId
// @access  Private (Owner Teacher, Admin)
const getCourseStudents = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role !== 'admin' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền xem danh sách sinh viên của lớp này.', 403));
  }

  const enrollments = await Enrollment.find({ course: course._id })
    .populate('student', 'name email department isLocked')
    .sort({ enrolledAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: enrollments.length,
    enrollments,
  });
});

// @desc    Unenroll from a course
// @route   DELETE /api/enrollments/:courseId
// @access  Private (Student)
const unenrollCourse = asyncHandler(async (req, res, next) => {
  const enrollment = await Enrollment.findOneAndDelete({
    student: req.user._id,
    course: req.params.courseId,
  });

  if (!enrollment) {
    return next(new AppError('Bạn chưa ghi danh khóa học này.', 404));
  }

  res.status(200).json({
    success: true,
    message: 'Đã hủy ghi danh khóa học.',
  });
});

module.exports = {
  enrollCourse,
  getMyEnrollments,
  toggleMaterialComplete,
  getCourseStudents,
  unenrollCourse,
};
