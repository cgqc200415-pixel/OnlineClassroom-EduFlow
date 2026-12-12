import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  FolderKanban,
  ClipboardList,
  Users,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Badge } from './UI';

const roleLabels = {
  admin: { label: 'Quản trị viên', color: 'rose' },
  teacher: { label: 'Giảng viên', color: 'indigo' },
  student: { label: 'Sinh viên', color: 'emerald' },
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student'] },
    { to: '/courses', label: 'Danh mục khóa học', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
    {
      to: '/my-courses',
      label: user?.role === 'teacher' ? 'Khóa học giảng dạy' : 'Khóa học của tôi',
      icon: FolderKanban,
      roles: ['teacher', 'student'],
    },
    {
      to: '/assignments',
      label: user?.role === 'teacher' ? 'Bài tập & Chấm điểm' : 'Bài tập & Điểm số',
      icon: ClipboardList,
      roles: ['teacher', 'student'],
    },
    { to: '/admin/users', label: 'Quản lý người dùng', icon: Users, roles: ['admin'] },
    { to: '/admin/courses', label: 'Quản trị khóa học', icon: ShieldCheck, roles: ['admin'] },
    { to: '/profile', label: 'Hồ sơ cá nhân', icon: UserCircle, roles: ['admin', 'teacher', 'student'] },
  ].filter((item) => item.roles.includes(user?.role));

  const roleInfo = roleLabels[user?.role] || roleLabels.student;

  const initials = (user?.name || 'U')
    .split(' ')
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-slate-900 tracking-tight text-lg block leading-none">
            EduFlow
          </span>
          <span className="text-[11px] text-slate-500 font-medium">Online Classroom</span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 mb-2">
          <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
            <Badge color={roleInfo.color} className="mt-0.5">
              {roleInfo.label}
            </Badge>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 max-w-full h-full z-50">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-900">EduFlow Classroom</span>
          </div>
          <Badge color={roleInfo.color}>{roleInfo.label}</Badge>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
