import { useEffect, useState, useCallback } from 'react';
import { Search, Lock, Unlock, Users } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, EmptyState, getApiErrorMessage } from '../components/UI';

const roleBadge = {
  admin: { label: 'Quản trị viên', color: 'rose' },
  teacher: { label: 'Giảng viên', color: 'indigo' },
  student: { label: 'Sinh viên', color: 'emerald' },
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [lockFilter, setLockFilter] = useState('all');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter !== 'all') params.role = roleFilter;
      if (lockFilter !== 'all') params.isLocked = lockFilter;
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, lockFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(fetchUsers, 200);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleToggleLock = async (targetUser) => {
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}/lock`);
      showToast(data.message);
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? data.user : u)));
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleRoleChange = async (targetUser, newRole) => {
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}/role`, { role: newRole });
      showToast(data.message);
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? data.user : u)));
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quản lý Người dùng</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Xem danh sách tài khoản toàn hệ thống, khóa/mở khóa và phân quyền vai trò
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên, email, khoa..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="all">Tất cả vai trò</option>
          <option value="student">Sinh viên</option>
          <option value="teacher">Giảng viên</option>
          <option value="admin">Quản trị viên</option>
        </select>
        <select
          value={lockFilter}
          onChange={(e) => setLockFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="false">Đang hoạt động</option>
          <option value="true">Đã khóa</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 bg-slate-200 rounded-2xl animate-pulse" />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Không có người dùng nào"
          description="Thử thay đổi bộ lọc tìm kiếm."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="py-3.5 px-5">Người dùng</th>
                  <th className="py-3.5 px-5">Khoa / Đơn vị</th>
                  <th className="py-3.5 px-5">Vai trò</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const isSelf = u._id === currentUser._id;
                  const r = roleBadge[u.role] || roleBadge.student;
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">{u.department || '—'}</td>
                      <td className="py-3.5 px-5">
                        {isSelf ? (
                          <Badge color={r.color}>{r.label}</Badge>
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium bg-white"
                          >
                            <option value="student">Sinh viên</option>
                            <option value="teacher">Giảng viên</option>
                            <option value="admin">Quản trị viên</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge color={u.isLocked ? 'rose' : 'emerald'}>
                          {u.isLocked ? 'Đã khóa' : 'Hoạt động'}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {!isSelf && (
                          <button
                            onClick={() => handleToggleLock(u)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                              u.isLocked
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {u.isLocked ? (
                              <>
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Mở khóa</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Khóa tài khoản</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
