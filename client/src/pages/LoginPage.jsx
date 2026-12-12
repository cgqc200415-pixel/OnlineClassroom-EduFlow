import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../components/UI';

const DEMO_ACCOUNTS = [
  {
    label: 'Sinh viên',
    email: 'nam.student@classroom.edu.vn',
    password: 'Password123!',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    label: 'Giảng viên',
    email: 'tuan.teacher@classroom.edu.vn',
    password: 'Password123!',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    label: 'Quản trị viên',
    email: 'admin@classroom.edu.vn',
    password: 'Password123!',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Chào mừng ${user.name} quay trở lại!`);
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Đăng nhập thất bại.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">EduFlow</h1>
            <p className="text-xs text-indigo-200">Online Classroom Platform</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-medium text-indigo-100">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Nền tảng Lớp học Trực tuyến MERN Stack</span>
          </div>
          <h2 className="text-4xl font-extrabold leading-tight">
            Học tập chủ động, giảng dạy hiệu quả mọi lúc mọi nơi.
          </h2>
          <p className="text-indigo-100/90 text-base leading-relaxed">
            Hệ thống hỗ trợ quản lý khóa học, tài liệu PDF/Video/Bài đọc, nộp bài tập, chấm điểm trực tuyến và theo dõi tiến trình học tập theo thời gian thực.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
            <div>
              <p className="text-2xl font-bold">3 Vai trò</p>
              <p className="text-xs text-indigo-200">Admin · GV · SV</p>
            </div>
            <div>
              <p className="text-2xl font-bold">JWT</p>
              <p className="text-xs text-indigo-200">Bảo mật phân quyền</p>
            </div>
            <div>
              <p className="text-2xl font-bold">100%</p>
              <p className="text-xs text-indigo-200">Responsive UI</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-200/80">
          Đề tài Tiểu luận Cuối kỳ — Môn Phát triển Ứng dụng Web (MERN Stack)
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">EduFlow Classroom</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900">Đăng nhập hệ thống</h2>
            <p className="mt-1 text-sm text-slate-500">
              Nhập thông tin tài khoản để truy cập lớp học trực tuyến.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@classroom.edu.vn"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Mật khẩu</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tài khoản mẫu (Nhấn để điền nhanh)
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-semibold transition-transform active:scale-95 cursor-pointer ${acc.badge}`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-sm text-slate-600">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
