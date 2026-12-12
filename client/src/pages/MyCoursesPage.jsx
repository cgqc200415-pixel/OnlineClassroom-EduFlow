import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Trash2,
  BookOpen,
  Users,
  FileText,
  ArrowRight,
  LogOut,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Modal, EmptyState, ProgressBar, getApiErrorMessage } from '../components/UI';

const CATEGORIES = ['Lập trình Web', 'Cơ sở dữ liệu', 'Frontend', 'DevOps & Hệ thống', 'Khoa học Máy tính'];
const LEVELS = ['Cơ bản', 'Trung cấp', 'Nâng cao'];

export default function MyCoursesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    code: '',
    description: '',
    category: 'Lập trình Web',
    level: 'Cơ bản',
    status: 'open',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (user.role === 'teacher') {
        const { data } = await api.get('/courses?mine=true');
        setItems(data.courses);
      } else {
        const { data } = await api.get('/enrollments/my');
        setItems(data.enrollments);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [user.role, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setForm({
      title: '',
      code: '',
      description: '',
      category: 'Lập trình Web',
      level: 'Cơ bản',
      status: 'open',
    });
    setModalOpen(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setForm({
      title: course.title,
      code: course.code,
      description: course.description,
      category: course.category,
      level: course.level,
      status: course.status,
    });
    setModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCourse) {
        const { data } = await api.put(`/courses/${editingCourse._id}`, form);
        showToast(data.message);
      } else {
        const { data } = await api.post('/courses', form);
        showToast(data.message);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (course) => {
    if (!window.confirm(`Xác nhận xóa khóa học "${course.title}" và toàn bộ bài tập liên quan?`)) {
      return;
    }
    try {
      const { data } = await api.delete(`/courses/${course._id}`);
      showToast(data.message);
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleUnenroll = async (courseId, title) => {
    if (!window.confirm(`Bạn muốn hủy ghi danh khỏi khóa học "${title}"?`)) return;
    try {
      const { data } = await api.delete(`/enrollments/${courseId}`);
      showToast(data.message);
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {user.role === 'teacher' ? 'Khóa học giảng dạy' : 'Khóa học của tôi'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {user.role === 'teacher'
              ? 'Tạo, chỉnh sửa khóa học, đăng tải tài liệu và quản lý bài tập'
              : 'Theo dõi tiến trình học tập các lớp học bạn đã ghi danh'}
          </p>
        </div>
        {user.role === 'teacher' ? (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo khóa học</span>
          </button>
        ) : (
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold self-start"
          >
            <BookOpen className="w-4 h-4" />
            <span>Tìm thêm khóa học</span>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={user.role === 'teacher' ? 'Chưa có khóa học nào' : 'Chưa ghi danh khóa học nào'}
          description={
            user.role === 'teacher'
              ? 'Bắt đầu tạo khóa học đầu tiên để chia sẻ tài liệu cho sinh viên.'
              : 'Hãy duyệt danh mục khóa học và nhấn Ghi danh để bắt đầu học.'
          }
          action={
            user.role === 'teacher' ? (
              <button
                onClick={openCreateModal}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                Tạo khóa học ngay
              </button>
            ) : (
              <Link
                to="/courses"
                className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                Khám phá khóa học
              </Link>
            )
          }
        />
      ) : user.role === 'teacher' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((course) => (
            <div
              key={course._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Badge color="indigo">{course.code}</Badge>
                    <Badge color="slate">{course.category}</Badge>
                  </div>
                  <Badge color={course.status === 'open' ? 'emerald' : 'rose'}>
                    {course.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                  </Badge>
                </div>
                <Link
                  to={`/courses/${course._id}`}
                  className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                >
                  {course.title}
                </Link>
                <p className="text-sm text-slate-600 mt-1.5 line-clamp-2">{course.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {course.enrollmentCount} sinh viên
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    {course.materialCount} tài liệu
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(course)}
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                    title="Chỉnh sửa"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteCourse(course)}
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Xóa khóa học"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link
                    to={`/courses/${course._id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                  >
                    <span>Vào lớp</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((enr) => (
            <div
              key={enr._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge color="indigo">{enr.course.code}</Badge>
                  <Badge color={enr.progress === 100 ? 'emerald' : 'sky'}>
                    {enr.progress === 100 ? 'Đã hoàn thành' : 'Đang học'}
                  </Badge>
                </div>
                <Link
                  to={`/courses/${enr.course._id}`}
                  className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                >
                  {enr.course.title}
                </Link>
                <p className="text-xs text-slate-500 mt-1">
                  Giảng viên: {enr.course.teacher?.name} · {enr.course.materials?.length || 0} tài liệu
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <ProgressBar value={enr.progress} />
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleUnenroll(enr.course._id, enr.course.title)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Hủy ghi danh</span>
                  </button>
                  <Link
                    to={`/courses/${enr.course._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    <span>Tiếp tục học</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Teacher Create/Edit Course Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCourse ? 'Cập nhật khóa học' : 'Tạo khóa học mới'}
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Tên khóa học</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mã lớp</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Danh mục</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cấp độ</label>
              <select
                value={form.level}
                onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Trạng thái</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="open">Đang mở</option>
                <option value="closed">Đã đóng</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu khóa học'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
