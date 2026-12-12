const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Chưa đăng nhập. Vui lòng cung cấp token xác thực.', 401));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Token không hợp lệ hoặc đã hết hạn.', 401));
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return next(new AppError('Người dùng không còn tồn tại.', 401));
  }

  if (user.isLocked) {
    return next(new AppError('Tài khoản của bạn đã bị khóa bởi quản trị viên.', 403));
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && !user.isLocked) {
        req.user = user;
      }
    } catch (_) {
      // Ignore invalid optional token
    }
  }
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new AppError(
        `Vai trò (${req.user ? req.user.role : 'guest'}) không có quyền thực hiện thao tác này.`,
        403
      )
    );
  }
  next();
};

module.exports = { protect, optionalAuth, authorize };
