import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  BookOpen,
  Users,
  FileText,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Modal, EmptyState, ProgressBar, getApiErrorMessage } from '../components/UI';

const CATEGORIES = ['Tất cả', 'Lập trình Web', 'Cơ sở dữ liệu', 'Frontend', 'DevOps & Hệ thống', 'Khoa học Máy tính'];
const LEVELS = ['Tất cả', 'Cơ bản', 'Trung cấp', 'Nâng cao'];

export default function CoursesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [level, setLevel] = useState('Tất cả');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: '',
    code: '',
    description: '',
    category: 'Lập trình Web',
    level: 'Cơ bản',
  });

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (category !== 'Tất cả') params.category = category;
      if (level !== 'Tất cả') params.level = level;
      const { data } = await api.get('/courses', { params });
      setCourses(data.courses);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, category, level, showToast]);

  useEffect(() => {
    const timer = setTimeout(fetchCourses, 200);
    return () => clearTimeout(timer);
  }, [fetchCourses]);

  const handleEnroll = async (courseId) => {
    try {
      const { data } = await api.post('/enrollments', { courseId });
      showToast(data.message);
      fetchCourses();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data } = await api.post('/courses', form);
      showToast(data.message);
      setCreateOpen(false);
      setForm({
        title: '',
        code: '',
        description: '',
        category: 'Lập trình Web',
        level: 'Cơ bản',
      });
      fetchCourses();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Danh mục Khóa học</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Khám phá các lớp học trực tuyến đang mở và tài liệu học tập
          </p>
        </div>
        {(user?.role === 'teacher' || user?.role === 'admin') && (
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs cursor-pointer self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo khóa học mới</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên khóa học, mã môn học..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              Danh mục: {c}
            </option>
          ))}
        </select>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              Cấp độ: {l}
            </option>
          ))}
        </select>
      </div>

      {/* Course Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Không tìm thấy khóa học phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc danh mục."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => {
            const enrolled = Boolean(course.myEnrollment);
            return (
              <div
                key={course._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <Badge color="indigo">{course.code}</Badge>
                    <div className="flex items-center gap-1.5">
                      <Badge color="slate">{course.level}</Badge>
                      <Badge color={course.status === 'open' ? 'emerald' : 'rose'}>
                        {course.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                      </Badge>
                    </div>
                  </div>

                  <Link
                    to={`/courses/${course._id}`}
                    className="text-lg font-bold text-slate-900 hover:text-indigo-600 line-clamp-2"
                  >
                    {course.title}
                  </Link>
                  <p className="text-xs font-medium text-indigo-600 mt-1">{course.category}</p>
                  <p className="text-sm text-slate-600 mt-2.5 line-clamp-3">{course.description}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate font-medium text-slate-700">
                      GV: {course.teacher?.name}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        {course.materialCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {course.enrollmentCount}
                      </span>
                    </div>
                  </div>

                  {enrolled && (
                    <ProgressBar value={course.myEnrollment.progress} showLabel={true} />
                  )}

                  <div className="flex items-center gap-2">
                    {user?.role === 'student' && !enrolled && course.status === 'open' ? (
                      <button
                        onClick={() => handleEnroll(course._id)}
                        className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                      >
                        Ghi danh ngay
                      </button>
                    ) : (
                      <Link
                        to={`/courses/${course._id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-800 hover:text-indigo-700 text-sm font-semibold transition-colors"
                      >
                        {enrolled && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                        <span>{enrolled ? 'Vào học ngay' : 'Xem chi tiết'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Course Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo khóa học mới"
      >
        <form onSubmit={handleCreateCourse} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Tên khóa học</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="VD: Phát triển Web MERN Stack"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mã lớp</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="WEB402"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Danh mục</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {CATEGORIES.filter((c) => c !== 'Tất cả').map((c) => (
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
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {LEVELS.filter((l) => l !== 'Tất cả').map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả khóa học</label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Mô tả nội dung, mục tiêu và kiến thức sinh viên sẽ đạt được..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {creating ? 'Đang tạo...' : 'Tạo khóa học'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
