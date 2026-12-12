const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Helper: recalculate progress for all enrollments in a course when materials change
const syncCourseEnrollmentsProgress = async (course) => {
  const total = course.materials.length;
  const materialIds = new Set(course.materials.map((m) => m._id.toString()));
  const enrollments = await Enrollment.find({ course: course._id });

  await Promise.all(
    enrollments.map(async (enr) => {
      enr.completedMaterials = enr.completedMaterials.filter((id) =>
        materialIds.has(id.toString())
      );
      enr.progress = total === 0 ? 0 : Math.round((enr.completedMaterials.length / total) * 100);
      enr.status = total > 0 && enr.progress === 100 ? 'completed' : 'active';
      await enr.save();
    })
  );
};

// @desc    Get all courses (with search, category, level, mine filter)
// @route   GET /api/courses
// @access  Public / Optional Auth
const getCourses = asyncHandler(async (req, res) => {
  const { search, category, level, status, mine } = req.query;
  const filter = {};

  if (mine === 'true' && req.user) {
    filter.teacher = req.user._id;
  } else if (!req.user || req.user.role === 'student') {
    filter.status = status || 'open';
  } else if (status) {
    filter.status = status;
  }

  if (category && category !== 'all') {
    filter.category = category;
  }
  if (level && level !== 'all') {
    filter.level = level;
  }
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const courses = await Course.find(filter)
    .populate('teacher', 'name email department')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);

  const [enrollmentCounts, assignmentCounts, myEnrollments] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    Assignment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    req.user && req.user.role === 'student'
      ? Enrollment.find({ student: req.user._id, course: { $in: courseIds } }).lean()
      : Promise.resolve([]),
  ]);

  const enrollMap = new Map(enrollmentCounts.map((e) => [e._id.toString(), e.count]));
  const assignMap = new Map(assignmentCounts.map((a) => [a._id.toString(), a.count]));
  const myEnrollMap = new Map(myEnrollments.map((e) => [e.course.toString(), e]));

  const enrichedCourses = courses.map((course) => {
    const idStr = course._id.toString();
    return {
      ...course,
      materialCount: course.materials ? course.materials.length : 0,
      enrollmentCount: enrollMap.get(idStr) || 0,
      assignmentCount: assignMap.get(idStr) || 0,
      myEnrollment: myEnrollMap.get(idStr) || null,
    };
  });

  res.status(200).json({
    success: true,
    count: enrichedCourses.length,
    courses: enrichedCourses,
  });
});

// @desc    Get single course details
// @route   GET /api/courses/:id
// @access  Public / Optional Auth
const getCourseById = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id)
    .populate('teacher', 'name email department bio')
    .lean();

  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  const [enrollmentCount, assignmentCount, myEnrollment] = await Promise.all([
    Enrollment.countDocuments({ course: course._id }),
    Assignment.countDocuments({ course: course._id }),
    req.user && req.user.role === 'student'
      ? Enrollment.findOne({ student: req.user._id, course: course._id }).lean()
      : Promise.resolve(null),
  ]);

  // Sort materials by order then createdAt
  if (course.materials) {
    course.materials.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  res.status(200).json({
    success: true,
    course: {
      ...course,
      enrollmentCount,
      assignmentCount,
      myEnrollment,
    },
  });
});

// @desc    Create a new course
// @route   POST /api/courses
// @access  Private (Teacher, Admin)
const createCourse = asyncHandler(async (req, res, next) => {
  const { title, code, description, category, level, status } = req.body;

  if (!title || !code || !description) {
    return next(new AppError('Vui lòng nhập đầy đủ tên khóa học, mã môn và mô tả.', 400));
  }

  const existingCode = await Course.findOne({ code: code.toUpperCase().trim() });
  if (existingCode) {
    return next(new AppError(`Mã khóa học "${code.toUpperCase()}" đã tồn tại.`, 409));
  }

  const course = await Course.create({
    title,
    code: code.toUpperCase().trim(),
    description,
    category: category || 'Lập trình Web',
    level: level || 'Cơ bản',
    status: status || 'open',
    teacher: req.user._id,
  });

  await course.populate('teacher', 'name email department');

  res.status(201).json({
    success: true,
    message: 'Tạo khóa học thành công.',
    course,
  });
});

// @desc    Update course
// @route   PUT /api/courses/:id
// @access  Private (Owner Teacher, Admin)
const updateCourse = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role !== 'admin' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền chỉnh sửa khóa học này.', 403));
  }

  const { title, code, description, category, level, status } = req.body;

  if (code && code.toUpperCase().trim() !== course.code) {
    const duplicate = await Course.findOne({
      code: code.toUpperCase().trim(),
      _id: { $ne: course._id },
    });
    if (duplicate) {
      return next(new AppError(`Mã khóa học "${code.toUpperCase()}" đã tồn tại.`, 409));
    }
    course.code = code.toUpperCase().trim();
  }

  if (title) course.title = title;
  if (description) course.description = description;
  if (category) course.category = category;
  if (level) course.level = level;
  if (status) course.status = status;

  await course.save();
  await course.populate('teacher', 'name email department');

  res.status(200).json({
    success: true,
    message: 'Cập nhật khóa học thành công.',
    course,
  });
});

// @desc    Delete course and associated records
// @route   DELETE /api/courses/:id
// @access  Private (Owner Teacher, Admin)
const deleteCourse = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role !== 'admin' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền xóa khóa học này.', 403));
  }

  await Promise.all([
    Enrollment.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Submission.deleteMany({ course: course._id }),
    course.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Đã xóa khóa học và dữ liệu liên quan.',
  });
});

// @desc    Add material (PDF, Video link, Reading) to course
// @route   POST /api/courses/:id/materials
// @access  Private (Owner Teacher, Admin)
const addMaterial = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role !== 'admin' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền thêm tài liệu cho khóa học này.', 403));
  }

  const { title, type, description, videoUrl, fileUrl, content, duration, order } = req.body;

  if (!title || !type) {
    return next(new AppError('Vui lòng nhập tiêu đề và chọn loại tài liệu.', 400));
  }

  if (!['pdf', 'video', 'reading'].includes(type)) {
    return next(new AppError('Loại tài liệu phải là pdf, video hoặc reading.', 400));
  }

  let resolvedFileUrl = fileUrl || '';
  let resolvedFileName = '';
  if (req.file) {
    resolvedFileUrl = `/uploads/${req.file.filename}`;
    resolvedFileName = req.file.originalname;
  }

  if (type === 'pdf' && !resolvedFileUrl) {
    return next(new AppError('Vui lòng tải lên tệp PDF hoặc nhập đường dẫn PDF.', 400));
  }
  if (type === 'video' && !videoUrl) {
    return next(new AppError('Vui lòng nhập đường dẫn Video.', 400));
  }
  if (type === 'reading' && !content) {
    return next(new AppError('Vui lòng nhập nội dung bài đọc.', 400));
  }

  course.materials.push({
    title,
    type,
    description: description || '',
    fileUrl: resolvedFileUrl,
    fileName: resolvedFileName,
    videoUrl: videoUrl || '',
    content: content || '',
    duration: duration || '',
    order: order !== undefined ? Number(order) : course.materials.length + 1,
  });

  await course.save();
  await syncCourseEnrollmentsProgress(course);

  res.status(201).json({
    success: true,
    message: 'Đăng tải tài liệu thành công.',
    materials: course.materials,
  });
});

// @desc    Delete material from course
// @route   DELETE /api/courses/:id/materials/:materialId
// @access  Private (Owner Teacher, Admin)
const deleteMaterial = asyncHandler(async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return next(new AppError('Không tìm thấy khóa học.', 404));
  }

  if (req.user.role !== 'admin' && course.teacher.toString() !== req.user._id.toString()) {
    return next(new AppError('Bạn không có quyền xóa tài liệu trong khóa học này.', 403));
  }

  const material = course.materials.id(req.params.materialId);
  if (!material) {
    return next(new AppError('Không tìm thấy tài liệu.', 404));
  }

  material.deleteOne();
  await course.save();
  await syncCourseEnrollmentsProgress(course);

  res.status(200).json({
    success: true,
    message: 'Đã xóa tài liệu.',
    materials: course.materials,
  });
});

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
};
