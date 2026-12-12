import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Calendar, ArrowRight, Award } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, EmptyState, getApiErrorMessage } from '../components/UI';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/assignments/my');
      setAssignments(data.assignments);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {user.role === 'teacher' ? 'Quản lý Bài tập & Chấm điểm' : 'Bài tập & Điểm số'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {user.role === 'teacher'
            ? 'Tổng hợp bài tập và tiến độ chấm điểm trên tất cả các lớp học của bạn'
            : 'Theo dõi hạn nộp bài tập, trạng thái nộp bài và điểm số từ giảng viên'}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Chưa có bài tập nào"
          description="Các bài tập từ những khóa học bạn tham gia sẽ hiển thị tại đây."
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const sub = a.mySubmission;
            return (
              <div
                key={a._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color="indigo">{a.course?.code}</Badge>
                    <span className="text-xs font-medium text-slate-500">{a.course?.title}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{a.description}</p>
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Hạn nộp: {new Date(a.dueDate).toLocaleString('vi-VN')} · Thang điểm {a.maxScore}
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  {user.role === 'student' ? (
                    sub ? (
                      sub.status === 'graded' ? (
                        <Badge color="emerald" className="text-sm px-3 py-1">
                          <Award className="w-3.5 h-3.5" />
                          Điểm: {sub.score}/{a.maxScore}
                        </Badge>
                      ) : (
                        <Badge color="sky">Đã nộp · Chờ chấm</Badge>
                      )
                    ) : (
                      <Badge color="amber">Chưa nộp bài</Badge>
                    )
                  ) : (
                    <Badge color={a.submissionCount > a.gradedCount ? 'amber' : 'emerald'}>
                      {a.gradedCount}/{a.submissionCount} bài đã chấm
                    </Badge>
                  )}

                  <Link
                    to={`/courses/${a.course?._id || a.course}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-800 hover:text-indigo-700 text-xs font-semibold"
                  >
                    <span>{user.role === 'teacher' ? 'Vào lớp chấm bài' : 'Chi tiết / Nộp bài'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
