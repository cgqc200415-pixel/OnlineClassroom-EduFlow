const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isLocked: user.isLocked,
  department: user.department,
  bio: user.bio,
  createdAt: user.createdAt,
});

// @desc    Register new user (student or teacher)
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, department } = req.body;

  if (!name || !email || !password) {
    return next(new AppError('Vui lòng điền đầy đủ họ tên, email và mật khẩu.', 400));
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('Email này đã được đăng ký.', 409));
  }

  // Prevent self-registration as admin
  const allowedRole = role === 'teacher' ? 'teacher' : 'student';

  const user = await User.create({
    name,
    email,
    password,
    role: allowedRole,
    department: department || '',
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công.',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Login user & return JWT
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Vui lòng nhập email và mật khẩu.', 400));
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    return next(new AppError('Email hoặc mật khẩu không chính xác.', 401));
  }

  if (user.isLocked) {
    return next(new AppError('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.', 403));
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return next(new AppError('Email hoặc mật khẩu không chính xác.', 401));
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Đăng nhập thành công.',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

// @desc    Update current user profile / password
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, department, bio, currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    return next(new AppError('Không tìm thấy người dùng.', 404));
  }

  if (name) user.name = name;
  if (department !== undefined) user.department = department;
  if (bio !== undefined) user.bio = bio;

  if (newPassword) {
    if (!currentPassword) {
      return next(new AppError('Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu.', 400));
    }
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return next(new AppError('Mật khẩu hiện tại không đúng.', 400));
    }
    if (newPassword.length < 6) {
      return next(new AppError('Mật khẩu mới phải có ít nhất 6 ký tự.', 400));
    }
    user.password = newPassword;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Cập nhật hồ sơ thành công.',
    user: sanitizeUser(user),
  });
});

module.exports = { register, login, getMe, updateProfile };
