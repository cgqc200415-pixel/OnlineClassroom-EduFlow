import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ClipboardList,
  CheckCircle2,
  Users,
  Award,
  ArrowRight,
  Lock,
  Layers,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { StatCard, ProgressBar, Badge } from '../components/UI';

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    courses: [],
    enrollments: [],
    assignments: [],
    adminStats: null,
  });

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        if (user.role === 'admin') {
          const [statsRes, coursesRes] = await Promise.all([
            api.get('/admin/stats'),
            api.get('/admin/courses'),
          ]);
          setData({
            adminStats: statsRes.data.stats,
            courses: coursesRes.data.courses.slice(0, 5),
            enrollments: [],
            assignments: [],
          });
        } else if (user.role === 'teacher') {
          const [coursesRes, assignRes] = await Promise.all([
            api.get('/courses?mine=true'),
            api.get('/assignments/my'),
          ]);
          setData({
            courses: coursesRes.data.courses,
            assignments: assignRes.data.assignments,
            enrollments: [],
            adminStats: null,
          });
        } else {
          const [enrollRes, assignRes, coursesRes] = await Promise.all([
            api.get('/enrollments/my'),
            api.get('/assignments/my'),
            api.get('/courses'),
          ]);
          setData({
            enrollments: enrollRes.data.enrollments,
            assignments: assignRes.data.assignments,
            courses: coursesRes.data.courses,
            adminStats: null,
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [user.role]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-slate-200 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wider">
            Bảng điều khiển
          </p>
          <h1 className="text-2xl font-bold mt-1">Xin chào, {user.name}!</h1>
          <p className="text-indigo-100 text-sm mt-1">
            {user.role === 'admin' && 'Quản lý toàn bộ người dùng và danh mục khóa học trên hệ thống.'}
            {user.role === 'teacher' &&
              'Quản lý lớp học, đăng tải bài giảng và chấm điểm bài tập cho sinh viên.'}
            {user.role === 'student' &&
              'Theo dõi tiến trình học tập, tải tài liệu và hoàn thành bài tập đúng hạn.'}
          </p>
        </div>
        <Link
          to={user.role === 'admin' ? '/admin/users' : '/courses'}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm hover:bg-indigo-50 transition-colors shrink-0 self-start sm:self-center"
        >
          <span>{user.role === 'admin' ? 'Quản lý người dùng' : 'Xem khóa học'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* ADMIN OVERVIEW */}
      {user.role === 'admin' && data.adminStats && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Tổng người dùng"
              value={data.adminStats.totalUsers}
              subtitle={`${data.adminStats.studentsCount} SV · ${data.adminStats.teachersCount} GV`}
              icon={Users}
              color="indigo"
            />
            <StatCard
              title="Tài khoản bị khóa"
              value={data.adminStats.lockedUsersCount}
              subtitle="Quản lý khóa/mở khóa"
              icon={Lock}
              color="rose"
            />
            <StatCard
              title="Tổng khóa học"
              value={data.adminStats.totalCourses}
              subtitle={`${data.adminStats.openCoursesCount} khóa đang mở`}
              icon={BookOpen}
              color="emerald"
            />
            <StatCard
              title="Lượt ghi danh & Bài nộp"
              value={data.adminStats.totalEnrollments}
              subtitle={`${data.adminStats.totalAssignments} bài tập · ${data.adminStats.totalSubmissions} bài nộp`}
              icon={Layers}
              color="amber"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Khóa học mới nhất</h2>
              <Link
                to="/admin/courses"
                className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Xem tất cả
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.courses.map((c) => (
                <div key={c._id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge color="indigo">{c.code}</Badge>
                      <Link
                        to={`/courses/${c._id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {c.title}
                      </Link>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      GV: {c.teacher?.name} · {c.enrollmentCount} sinh viên · {c.materialCount} tài liệu
                    </p>
                  </div>
                  <Badge color={c.status === 'open' ? 'emerald' : 'slate'}>
                    {c.status === 'open' ? 'Đang mở' : 'Đã đóng'}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* TEACHER OVERVIEW */}
      {user.role === 'teacher' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Khóa học đang dạy"
              value={data.courses.length}
              subtitle="Lớp học của tôi"
              icon={BookOpen}
              color="indigo"
            />
            <StatCard
              title="Tổng sinh viên ghi danh"
              value={data.courses.reduce((acc, c) => acc + (c.enrollmentCount || 0), 0)}
              subtitle="Trên tất cả khóa học"
              icon={Users}
              color="emerald"
            />
            <StatCard
              title="Bài tập đã giao"
              value={data.assignments.length}
              subtitle="Trong các lớp học"
              icon={ClipboardList}
              color="sky"
            />
            <StatCard
              title="Bài nộp chờ chấm"
              value={data.assignments.reduce(
                (acc, a) => acc + ((a.submissionCount || 0) - (a.gradedCount || 0)),
                0
              )}
              subtitle="Cần phản hồi điểm"
              icon={Award}
              color="amber"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Lớp học phụ trách</h2>
                <Link to="/my-courses" className="text-sm font-semibold text-indigo-600">
                  Quản lý lớp
                </Link>
              </div>
              <div className="space-y-3">
                {data.courses.slice(0, 4).map((c) => (
                  <Link
                    key={c._id}
                    to={`/courses/${c._id}`}
                    className="block p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <Badge color="indigo">{c.code}</Badge>
                      <span className="text-xs text-slate-500">
                        {c.enrollmentCount} sinh viên · {c.materialCount} tài liệu
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900 mt-1.5">{c.title}</h3>
                  </Link>
                ))}
                {data.courses.length === 0 && (
                  <p className="text-sm text-slate-500">Bạn chưa tạo khóa học nào.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Bài tập gần đây</h2>
                <Link to="/assignments" className="text-sm font-semibold text-indigo-600">
                  Chấm bài
                </Link>
              </div>
              <div className="space-y-3">
                {data.assignments.slice(0, 4).map((a) => (
                  <Link
                    key={a._id}
                    to={`/courses/${a.course?._id || a.course}`}
                    className="block p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-indigo-600">
                        {a.course?.code || 'Lớp học'}
                      </span>
                      <Badge color={a.submissionCount > a.gradedCount ? 'amber' : 'emerald'}>
                        {a.gradedCount}/{a.submissionCount} đã chấm
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-slate-900 mt-1">{a.title}</h3>
                  </Link>
                ))}
                {data.assignments.length === 0 && (
                  <p className="text-sm text-slate-500">Chưa có bài tập nào được tạo.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* STUDENT OVERVIEW */}
      {user.role === 'student' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Khóa học đã ghi danh"
              value={data.enrollments.length}
              subtitle="Đang theo học"
              icon={BookOpen}
              color="indigo"
            />
            <StatCard
              title="Khóa học hoàn thành"
              value={data.enrollments.filter((e) => e.progress === 100).length}
              subtitle="Đạt 100% bài học"
              icon={CheckCircle2}
              color="emerald"
            />
            <StatCard
              title="Bài tập cần làm"
              value={data.assignments.filter((a) => !a.mySubmission).length}
              subtitle="Chưa nộp bài"
              icon={ClipboardList}
              color="amber"
            />
            <StatCard
              title="Điểm trung bình"
              value={(() => {
                const graded = data.assignments.filter(
                  (a) => a.mySubmission && a.mySubmission.status === 'graded'
                );
                if (!graded.length) return '—';
                const avg =
                  graded.reduce((sum, a) => sum + a.mySubmission.score, 0) / graded.length;
                return avg.toFixed(1);
              })()}
              subtitle="Trên các bài đã chấm"
              icon={Award}
              color="sky"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Tiến trình khóa học của tôi</h2>
                <Link to="/my-courses" className="text-sm font-semibold text-indigo-600">
                  Xem tất cả
                </Link>
              </div>
              <div className="space-y-4">
                {data.enrollments.slice(0, 4).map((enr) => (
                  <Link
                    key={enr._id}
                    to={`/courses/${enr.course._id}`}
                    className="block p-4 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <Badge color="indigo">{enr.course.code}</Badge>
                      <span className="text-xs text-slate-500">
                        GV: {enr.course.teacher?.name}
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-900">{enr.course.title}</h3>
                    <ProgressBar value={enr.progress} />
                  </Link>
                ))}
                {data.enrollments.length === 0 && (
                  <p className="text-sm text-slate-500">
                    Bạn chưa ghi danh khóa học nào. Hãy khám phá{' '}
                    <Link to="/courses" className="text-indigo-600 font-semibold">
                      danh mục khóa học
                    </Link>
                    !
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">Bài tập & Kết quả gần đây</h2>
                <Link to="/assignments" className="text-sm font-semibold text-indigo-600">
                  Chi tiết
                </Link>
              </div>
              <div className="space-y-3">
                {data.assignments.slice(0, 4).map((a) => {
                  const sub = a.mySubmission;
                  return (
                    <Link
                      key={a._id}
                      to={`/courses/${a.course?._id || a.course}`}
                      className="block p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-indigo-600">
                          {a.course?.code}
                        </span>
                        {sub ? (
                          sub.status === 'graded' ? (
                            <Badge color="emerald">
                              Điểm: {sub.score}/{a.maxScore}
                            </Badge>
                          ) : (
                            <Badge color="sky">Đã nộp · Chờ chấm</Badge>
                          )
                        ) : (
                          <Badge color="amber">Chưa nộp</Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-slate-900 mt-1">{a.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Hạn nộp: {new Date(a.dueDate).toLocaleDateString('vi-VN')}
                      </p>
                    </Link>
                  );
                })}
                {data.assignments.length === 0 && (
                  <p className="text-sm text-slate-500">Chưa có bài tập nào.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
