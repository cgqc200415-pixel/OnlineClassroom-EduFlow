const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get system-wide dashboard stats
// @route   GET /api/admin/stats
// @access  Private (Admin)
const getStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    studentsCount,
    teachersCount,
    lockedUsersCount,
    totalCourses,
    openCoursesCount,
    totalEnrollments,
    totalAssignments,
    totalSubmissions,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ isLocked: true }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'open' }),
    Enrollment.countDocuments(),
    Assignment.countDocuments(),
    Submission.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      studentsCount,
      teachersCount,
      lockedUsersCount,
      totalCourses,
      openCoursesCount,
      totalEnrollments,
      totalAssignments,
      totalSubmissions,
    },
  });
});

// @desc    Get all users with optional filters
// @route   GET /api/admin/users
// @access  Private (Admin)
const getAllUsers = asyncHandler(async (req, res) => {
  const { search, role, isLocked } = req.query;
  const filter = {};

  if (role && role !== 'all') {
    filter.role = role;
  }
  if (isLocked === 'true') filter.isLocked = true;
  if (isLocked === 'false') filter.isLocked = false;

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { department: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();

  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

// @desc    Lock or unlock a user account
// @route   PATCH /api/admin/users/:id/lock
// @access  Private (Admin)
const toggleUserLock = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('Không tìm thấy người dùng.', 404));
  }

  if (user._id.toString() === req.user._id.toString()) {
    return next(new AppError('Không thể tự khóa tài khoản quản trị đang đăng nhập.', 400));
  }

  user.isLocked = !user.isLocked;
  await user.save();

  res.status(200).json({
    success: true,
    message: user.isLocked
      ? `Đã khóa tài khoản "${user.name}".`
      : `Đã mở khóa tài khoản "${user.name}".`,
    user,
  });
});

// @desc    Update user role
// @route   PATCH /api/admin/users/:id/role
// @access  Private (Admin)
const updateUserRole = asyncHandler(async (req, res, next) => {
  const { role } = req.body;
  if (!['admin', 'teacher', 'student'].includes(role)) {
    return next(new AppError('Vai trò không hợp lệ.', 400));
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('Không tìm thấy người dùng.', 404));
  }

  if (user._id.toString() === req.user._id.toString() && role !== 'admin') {
    return next(new AppError('Không thể tự hạ quyền tài khoản quản trị của chính mình.', 400));
  }

  user.role = role;
  await user.save();

  res.status(200).json({
    success: true,
    message: `Đã cập nhật vai trò của "${user.name}" thành ${role}.`,
    user,
  });
});

// @desc    Get all courses in system (Admin)
// @route   GET /api/admin/courses
// @access  Private (Admin)
const getAllCoursesAdmin = asyncHandler(async (req, res) => {
  const { search, status, category } = req.query;
  const filter = {};

  if (status && status !== 'all') filter.status = status;
  if (category && category !== 'all') filter.category = category;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }

  const courses = await Course.find(filter)
    .populate('teacher', 'name email isLocked')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const enrollmentCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);
  const enrollMap = new Map(enrollmentCounts.map((e) => [e._id.toString(), e.count]));

  const result = courses.map((c) => ({
    ...c,
    materialCount: c.materials ? c.materials.length : 0,
    enrollmentCount: enrollMap.get(c._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    count: result.length,
    courses: result,
  });
});

// @desc    Toggle course open/closed status (Admin)
// @route   PATCH /api/admin/courses/:id/status
// @access  Private (Admin)
const updateCourseStatusAdmin = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  const { status } = req.body;
  course.status = status && ['open', 'closed'].includes(status)
    ? status
    : course.status === 'open'
      ? 'closed'
      : 'open';

  await course.save();

  res.status(200).json({
    success: true,
    message: `Đã chuyển trạng thái khóa học "${course.title}" sang ${course.status === 'open' ? 'Đang mở' : 'Đã đóng'}.`,
    course,
  });
});

// @desc    Delete any course (Admin)
// @route   DELETE /api/admin/courses/:id
// @access  Private (Admin)
const deleteCourseAdmin = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  await Promise.all([
    Enrollment.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Submission.deleteMany({ course: course._id }),
    course.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: `Đã xóa khóa học "${course.title}".`,
  });
});

module.exports = {
  getStats,
  getAllUsers,
  toggleUserLock,
  updateUserRole,
  getAllCoursesAdmin,
  updateCourseStatusAdmin,
  deleteCourseAdmin,
};
