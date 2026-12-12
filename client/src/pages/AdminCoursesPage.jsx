import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2, ToggleLeft, ToggleRight, BookOpen, ExternalLink } from 'lucide-react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { Badge, EmptyState, getApiErrorMessage } from '../components/UI';

export default function AdminCoursesPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      const { data } = await api.get('/admin/courses', { params });
      setCourses(data.courses);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(fetchCourses, 200);
    return () => clearTimeout(timer);
  }, [fetchCourses]);

  const handleToggleStatus = async (course) => {
    try {
      const { data } = await api.patch(`/admin/courses/${course._id}/status`);
      showToast(data.message);
      setCourses((prev) =>
        prev.map((c) => (c._id === course._id ? { ...c, status: data.course.status } : c))
      );
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Xóa vĩnh viễn khóa học "${course.title}"?`)) return;
    try {
      const { data } = await api.delete(`/admin/courses/${course._id}`);
      showToast(data.message);
      setCourses((prev) => prev.filter((c) => c._id !== course._id));
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quản trị Danh mục Khóa học</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Giám sát, đóng/mở ghi danh hoặc xóa các khóa học trên toàn hệ thống
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc mã khóa học..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="open">Đang mở</option>
          <option value="closed">Đã đóng</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 bg-slate-200 rounded-2xl animate-pulse" />
      ) : courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="Không có khóa học nào" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3.5 px-5">Khóa học</th>
                  <th className="py-3.5 px-5">Giảng viên</th>
                  <th className="py-3.5 px-5">Quy mô</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {courses.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2">
                        <Badge color="indigo">{c.code}</Badge>
                        <Link
                          to={`/courses/${c._id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600 inline-flex items-center gap-1"
                        >
                          <span>{c.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {c.category} · {c.level}
                      </p>
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-medium text-slate-800">{c.teacher?.name}</p>
                      <p className="text-xs text-slate-500">{c.teacher?.email}</p>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {c.enrollmentCount} sinh viên · {c.materialCount} tài liệu
                    </td>
                    <td className="py-3.5 px-5">
                      <Badge color={c.status === 'open' ? 'emerald' : 'slate'}>
                        {c.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2">
                      <button
                        onClick={() => handleToggleStatus(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-semibold cursor-pointer"
                      >
                        {c.status === 'open' ? (
                          <>
                            <ToggleRight className="w-4 h-4 text-emerald-600" />
                            <span>Đóng lớp</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-4 h-4 text-slate-500" />
                            <span>Mở lớp</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
