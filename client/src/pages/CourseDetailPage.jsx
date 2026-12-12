import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Video,
  BookOpen,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Download,
  ExternalLink,
  ClipboardList,
  Users,
  Upload,
  Award,
  Calendar,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, Modal, ProgressBar, EmptyState, getApiErrorMessage } from '../components/UI';

const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

const materialIcons = {
  pdf: { icon: FileText, label: 'Tài liệu PDF', color: 'rose' },
  video: { icon: Video, label: 'Video bài giảng', color: 'sky' },
  reading: { icon: BookOpen, label: 'Bài đọc', color: 'emerald' },
};

export default function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('materials');
  const [selectedMaterial, setSelectedMaterial] = useState(null);

  // Teacher modals
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [matForm, setMatForm] = useState({
    title: '',
    type: 'pdf',
    description: '',
    videoUrl: '',
    fileUrl: '',
    content: '',
    duration: '',
  });
  const [matFile, setMatFile] = useState(null);
  const [submittingMat, setSubmittingMat] = useState(false);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: 10,
  });
  const [assignFile, setAssignFile] = useState(null);
  const [submittingAssign, setSubmittingAssign] = useState(false);

  // Student submit modal
  const [submitModalAssign, setSubmitModalAssign] = useState(null);
  const [submitText, setSubmitText] = useState('');
  const [submitFile, setSubmitFile] = useState(null);
  const [submittingWork, setSubmittingWork] = useState(false);

  // Teacher grade modal
  const [gradeModalAssign, setGradeModalAssign] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [gradeDrafts, setGradeDrafts] = useState({});

  const isOwnerOrAdmin =
    user?.role === 'admin' ||
    (user?.role === 'teacher' && course?.teacher?._id === user?._id);
  const isEnrolledStudent = user?.role === 'student' && Boolean(course?.myEnrollment);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/courses/${id}`);
      const c = data.course;
      setCourse(c);
      if (c.materials?.length > 0) {
        setSelectedMaterial((prev) =>
          prev && c.materials.some((m) => m._id === prev._id) ? prev : c.materials[0]
        );
      } else {
        setSelectedMaterial(null);
      }

      const canViewAssignments =
        user?.role === 'admin' ||
        (user?.role === 'teacher' && c.teacher?._id === user?._id) ||
        Boolean(c.myEnrollment);

      if (canViewAssignments) {
        const assignRes = await api.get(`/assignments/course/${id}`);
        setAssignments(assignRes.data.assignments);
      } else {
        setAssignments([]);
      }

      if (user?.role === 'admin' || (user?.role === 'teacher' && c.teacher?._id === user?._id)) {
        const stuRes = await api.get(`/enrollments/course/${id}`);
        setStudents(stuRes.data.enrollments);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, user?._id, user?.role, showToast]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    try {
      const { data } = await api.post('/enrollments', { courseId: id });
      showToast(data.message);
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleToggleMaterial = async (materialId) => {
    try {
      const { data } = await api.patch(`/enrollments/${id}/progress`, { materialId });
      showToast(data.message);
      setCourse((prev) => ({ ...prev, myEnrollment: data.enrollment }));
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    setSubmittingMat(true);
    try {
      const fd = new FormData();
      fd.append('title', matForm.title);
      fd.append('type', matForm.type);
      fd.append('description', matForm.description);
      fd.append('duration', matForm.duration);
      if (matForm.type === 'pdf') {
        if (matFile) fd.append('file', matFile);
        if (matForm.fileUrl) fd.append('fileUrl', matForm.fileUrl);
      } else if (matForm.type === 'video') {
        fd.append('videoUrl', matForm.videoUrl);
      } else {
        fd.append('content', matForm.content);
      }

      const { data } = await api.post(`/courses/${id}/materials`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(data.message);
      setMatModalOpen(false);
      setMatForm({
        title: '',
        type: 'pdf',
        description: '',
        videoUrl: '',
        fileUrl: '',
        content: '',
        duration: '',
      });
      setMatFile(null);
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmittingMat(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Xác nhận xóa tài liệu này?')) return;
    try {
      const { data } = await api.delete(`/courses/${id}/materials/${materialId}`);
      showToast(data.message);
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSubmittingAssign(true);
    try {
      const fd = new FormData();
      fd.append('courseId', id);
      fd.append('title', assignForm.title);
      fd.append('description', assignForm.description);
      fd.append('dueDate', assignForm.dueDate);
      fd.append('maxScore', assignForm.maxScore);
      if (assignFile) fd.append('attachment', assignFile);

      const { data } = await api.post('/assignments', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(data.message);
      setAssignModalOpen(false);
      setAssignForm({ title: '', description: '', dueDate: '', maxScore: 10 });
      setAssignFile(null);
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmittingAssign(false);
    }
  };

  const handleDeleteAssignment = async (assignId) => {
    if (!window.confirm('Xác nhận xóa bài tập này?')) return;
    try {
      const { data } = await api.delete(`/assignments/${assignId}`);
      showToast(data.message);
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setSubmittingWork(true);
    try {
      const fd = new FormData();
      fd.append('contentText', submitText);
      if (submitFile) fd.append('file', submitFile);

      const { data } = await api.post(`/assignments/${submitModalAssign._id}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(data.message);
      setSubmitModalAssign(null);
      setSubmitText('');
      setSubmitFile(null);
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmittingWork(false);
    }
  };

  const openGradingModal = async (assign) => {
    setGradeModalAssign(assign);
    try {
      const { data } = await api.get(`/assignments/${assign._id}/submissions`);
      setSubmissions(data.submissions);
      const drafts = {};
      data.submissions.forEach((s) => {
        drafts[s._id] = {
          score: s.score ?? '',
          feedback: s.feedback ?? '',
        };
      });
      setGradeDrafts(drafts);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSaveGrade = async (submissionId) => {
    const draft = gradeDrafts[submissionId];
    try {
      const { data } = await api.put(`/assignments/submissions/${submissionId}/grade`, {
        score: draft.score,
        feedback: draft.feedback,
      });
      showToast(data.message);
      setSubmissions((prev) =>
        prev.map((s) => (s._id === submissionId ? data.submission : s))
      );
      loadCourse();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 bg-slate-200 rounded-2xl" />
        <div className="h-96 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (!course) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Không tìm thấy khóa học"
        action={
          <Link to="/courses" className="text-indigo-600 font-semibold text-sm">
            Quay lại danh mục
          </Link>
        }
      />
    );
  }

  const completedSet = new Set(
    (course.myEnrollment?.completedMaterials || []).map((m) => m.toString())
  );

  return (
    <div className="space-y-6">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại danh mục khóa học</span>
      </Link>

      {/* Course Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="indigo">{course.code}</Badge>
              <Badge color="slate">{course.category}</Badge>
              <Badge color="slate">{course.level}</Badge>
              <Badge color={course.status === 'open' ? 'emerald' : 'rose'}>
                {course.status === 'open' ? 'Đang mở ghi danh' : 'Đã đóng'}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{course.title}</h1>
            <p className="text-sm text-slate-600 leading-relaxed">{course.description}</p>
            <p className="text-xs text-slate-500 font-medium pt-1">
              Giảng viên: <span className="text-slate-800">{course.teacher?.name}</span> (
              {course.teacher?.email}) · {course.enrollmentCount} sinh viên đã ghi danh
            </p>
          </div>

          <div className="w-full lg:w-72 shrink-0">
            {isEnrolledStudent ? (
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
                <ProgressBar value={course.myEnrollment.progress} />
                <p className="text-xs text-slate-500">
                  Đã hoàn thành {completedSet.size}/{course.materials?.length || 0} tài liệu
                </p>
              </div>
            ) : user?.role === 'student' && course.status === 'open' ? (
              <button
                onClick={handleEnroll}
                className="w-full py-3 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm cursor-pointer"
              >
                Ghi danh vào lớp học ngay
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('materials')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'materials'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Tài liệu & Bài học ({course.materials?.length || 0})</span>
        </button>

        {(isEnrolledStudent || isOwnerOrAdmin) && (
          <button
            onClick={() => setActiveTab('assignments')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'assignments'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Bài tập ({assignments.length})</span>
          </button>
        )}

        {isOwnerOrAdmin && (
          <button
            onClick={() => setActiveTab('students')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'students'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Sinh viên ghi danh ({students.length})</span>
          </button>
        )}
      </div>

      {/* TAB 1: MATERIALS */}
      {activeTab === 'materials' && (
        <div className="space-y-4">
          {isOwnerOrAdmin && (
            <div className="flex justify-end">
              <button
                onClick={() => setMatModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Đăng tải tài liệu</span>
              </button>
            </div>
          )}

          {!course.materials || course.materials.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Chưa có tài liệu nào"
              description="Giảng viên chưa đăng tải tài liệu cho khóa học này."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Materials List */}
              <div className="lg:col-span-5 space-y-2.5">
                {course.materials.map((mat, idx) => {
                  const meta = materialIcons[mat.type] || materialIcons.reading;
                  const Icon = meta.icon;
                  const isCompleted = completedSet.has(mat._id.toString());
                  const isSelected = selectedMaterial?._id === mat._id;

                  return (
                    <div
                      key={mat._id}
                      onClick={() => setSelectedMaterial(mat)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/70 border-indigo-400 shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <Badge color={meta.color}>{meta.label}</Badge>
                            {mat.duration && (
                              <span className="text-xs text-slate-400">{mat.duration}</span>
                            )}
                          </div>
                          <h4 className="font-semibold text-slate-900 text-sm mt-1.5">
                            {idx + 1}. {mat.title}
                          </h4>
                          {mat.description && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                              {mat.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                        {isEnrolledStudent ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleMaterial(mat._id);
                            }}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                              isCompleted ? 'text-emerald-600' : 'text-slate-500 hover:text-indigo-600'
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : (
                              <Circle className="w-4 h-4" />
                            )}
                            <span>{isCompleted ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Nhấn để xem nội dung</span>
                        )}

                        {isOwnerOrAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteMaterial(mat._id);
                            }}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Xóa tài liệu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Material Previewer */}
              <div className="lg:col-span-7">
                {selectedMaterial ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-6 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <Badge color={materialIcons[selectedMaterial.type]?.color || 'slate'}>
                          {materialIcons[selectedMaterial.type]?.label}
                        </Badge>
                        <h3 className="text-lg font-bold text-slate-900 mt-2">
                          {selectedMaterial.title}
                        </h3>
                      </div>
                      {isEnrolledStudent && (
                        <button
                          onClick={() => handleToggleMaterial(selectedMaterial._id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            completedSet.has(selectedMaterial._id.toString())
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {completedSet.has(selectedMaterial._id.toString())
                              ? 'Đã hoàn thành'
                              : 'Hoàn thành bài'}
                          </span>
                        </button>
                      )}
                    </div>

                    {selectedMaterial.description && (
                      <p className="text-sm text-slate-600">{selectedMaterial.description}</p>
                    )}

                    {/* PDF Material */}
                    {selectedMaterial.type === 'pdf' && (
                      <div className="space-y-4">
                        {!isEnrolledStudent && !isOwnerOrAdmin && user?.role === 'student' ? (
                          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
                            Vui lòng ghi danh khóa học để tải về tệp tài liệu PDF này.
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                              <FileText className="w-8 h-8 text-rose-500 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {selectedMaterial.fileName || 'Tai_lieu_bai_giang.pdf'}
                                </p>
                                <p className="text-xs text-slate-500">Tài liệu định dạng PDF</p>
                              </div>
                              <a
                                href={selectedMaterial.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                              >
                                <Download className="w-4 h-4" />
                                <span>Mở / Tải PDF</span>
                              </a>
                            </div>
                            {selectedMaterial.fileUrl?.endsWith('.pdf') && (
                              <iframe
                                src={selectedMaterial.fileUrl}
                                title={selectedMaterial.title}
                                className="w-full h-96 rounded-xl border border-slate-200"
                              />
                            )}
                          </>
                        )}
                      </div>
                    )}

                    {/* Video Material */}
                    {selectedMaterial.type === 'video' && (
                      <div className="space-y-3">
                        {getYoutubeEmbedUrl(selectedMaterial.videoUrl) ? (
                          <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900">
                            <iframe
                              src={getYoutubeEmbedUrl(selectedMaterial.videoUrl)}
                              title={selectedMaterial.title}
                              className="w-full h-full"
                              allowFullScreen
                            />
                          </div>
                        ) : null}
                        <a
                          href={selectedMaterial.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 text-sm font-semibold"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Mở liên kết Video trong tab mới</span>
                        </a>
                      </div>
                    )}

                    {/* Reading Material */}
                    {selectedMaterial.type === 'reading' && (
                      <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                        {selectedMaterial.content}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {isOwnerOrAdmin && (
            <div className="flex justify-end">
              <button
                onClick={() => setAssignModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo bài tập mới</span>
              </button>
            </div>
          )}

          {assignments.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Chưa có bài tập nào"
              description="Các bài tập do giảng viên giao sẽ hiển thị tại đây."
            />
          ) : (
            <div className="space-y-4">
              {assignments.map((assign) => {
                const sub = assign.mySubmission;
                return (
                  <div
                    key={assign._id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-900">{assign.title}</h3>
                          <Badge color="indigo">Thang điểm {assign.maxScore}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          Hạn nộp: {new Date(assign.dueDate).toLocaleString('vi-VN')}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isOwnerOrAdmin ? (
                          <>
                            <button
                              onClick={() => openGradingModal(assign)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              <Award className="w-4 h-4" />
                              <span>
                                Chấm bài ({assign.gradedCount || 0}/{assign.submissionCount || 0})
                              </span>
                            </button>
                            <button
                              onClick={() => handleDeleteAssignment(assign._id)}
                              className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Xóa bài tập"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            {sub ? (
                              sub.status === 'graded' ? (
                                <Badge color="emerald" className="text-sm px-3 py-1">
                                  Điểm: {sub.score}/{assign.maxScore}
                                </Badge>
                              ) : (
                                <Badge color="sky">Đã nộp · Chờ chấm</Badge>
                              )
                            ) : (
                              <Badge color="amber">Chưa nộp bài</Badge>
                            )}
                            {(!sub || sub.status !== 'graded') && (
                              <button
                                onClick={() => {
                                  setSubmitModalAssign(assign);
                                  setSubmitText(sub?.contentText || '');
                                  setSubmitFile(null);
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Upload className="w-4 h-4" />
                                <span>{sub ? 'Nộp lại' : 'Nộp bài'}</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 whitespace-pre-line">{assign.description}</p>

                    {assign.attachmentUrl && (
                      <a
                        href={assign.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải đề bài đính kèm ({assign.attachmentName || 'Tệp đính kèm'})</span>
                      </a>
                    )}

                    {sub && (
                      <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                        <p className="font-semibold text-slate-700">
                          Bài nộp của bạn (lúc {new Date(sub.submittedAt).toLocaleString('vi-VN')}):
                        </p>
                        {sub.contentText && <p className="text-slate-600">{sub.contentText}</p>}
                        {sub.fileUrl && (
                          <a
                            href={sub.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{sub.fileName || 'Tệp đã nộp'}</span>
                          </a>
                        )}
                        {sub.status === 'graded' && sub.feedback && (
                          <p className="pt-1.5 border-t border-slate-200 text-emerald-700 font-medium">
                            Nhận xét của giảng viên: {sub.feedback}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ENROLLED STUDENTS (TEACHER / ADMIN) */}
      {activeTab === 'students' && isOwnerOrAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          {students.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Chưa có sinh viên nào ghi danh vào lớp học này.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                    <th className="py-3.5 px-5">Sinh viên</th>
                    <th className="py-3.5 px-5">Khoa / Lớp</th>
                    <th className="py-3.5 px-5">Ngày ghi danh</th>
                    <th className="py-3.5 px-5 w-56">Tiến trình học tập</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {students.map((enr) => (
                    <tr key={enr._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{enr.student?.name}</p>
                        <p className="text-xs text-slate-500">{enr.student?.email}</p>
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">
                        {enr.student?.department || '—'}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">
                        {new Date(enr.enrolledAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="py-3.5 px-5">
                        <ProgressBar value={enr.progress} showLabel={true} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Add Material */}
      <Modal
        open={matModalOpen}
        onClose={() => setMatModalOpen(false)}
        title="Đăng tải tài liệu bài học"
      >
        <form onSubmit={handleAddMaterial} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Loại tài liệu</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'pdf', label: 'Tệp PDF' },
                { value: 'video', label: 'Video Link' },
                { value: 'reading', label: 'Bài đọc' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMatForm((f) => ({ ...f, type: opt.value }))}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    matForm.type === opt.value
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Tiêu đề</label>
              <input
                type="text"
                required
                value={matForm.title}
                onChange={(e) => setMatForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="VD: Slide Chương 3"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Thời lượng</label>
              <input
                type="text"
                value={matForm.duration}
                onChange={(e) => setMatForm((f) => ({ ...f, duration: e.target.value }))}
                placeholder="20 phút"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả ngắn</label>
            <input
              type="text"
              value={matForm.description}
              onChange={(e) => setMatForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          {matForm.type === 'pdf' && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tải tệp PDF lên
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.pptx"
                  onChange={(e) => setMatFile(e.target.files[0] || null)}
                  className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Hoặc nhập URL tệp PDF
                </label>
                <input
                  type="url"
                  value={matForm.fileUrl}
                  onChange={(e) => setMatForm((f) => ({ ...f, fileUrl: e.target.value }))}
                  placeholder="https://example.com/slide.pdf"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {matForm.type === 'video' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Đường dẫn Video (YouTube / Link trực tiếp)
              </label>
              <input
                type="url"
                required
                value={matForm.videoUrl}
                onChange={(e) => setMatForm((f) => ({ ...f, videoUrl: e.target.value }))}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          {matForm.type === 'reading' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nội dung bài đọc
              </label>
              <textarea
                required
                rows={6}
                value={matForm.content}
                onChange={(e) => setMatForm((f) => ({ ...f, content: e.target.value }))}
                placeholder="Nhập nội dung kiến thức cho sinh viên..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMatModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingMat}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              {submittingMat ? 'Đang tải...' : 'Đăng tài liệu'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Create Assignment */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Tạo bài tập mới"
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tiêu đề bài tập</label>
            <input
              type="text"
              required
              value={assignForm.title}
              onChange={(e) => setAssignForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="VD: Bài tập thực hành tuần 3"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hạn nộp</label>
              <input
                type="datetime-local"
                required
                value={assignForm.dueDate}
                onChange={(e) => setAssignForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Điểm tối đa</label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={assignForm.maxScore}
                onChange={(e) => setAssignForm((f) => ({ ...f, maxScore: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Yêu cầu bài tập</label>
            <textarea
              required
              rows={4}
              value={assignForm.description}
              onChange={(e) => setAssignForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tệp đề bài đính kèm (Tùy chọn)
            </label>
            <input
              type="file"
              onChange={(e) => setAssignFile(e.target.files[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingAssign}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              {submittingAssign ? 'Đang tạo...' : 'Giao bài tập'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Student Submit Assignment */}
      <Modal
        open={Boolean(submitModalAssign)}
        onClose={() => setSubmitModalAssign(null)}
        title={`Nộp bài: ${submitModalAssign?.title || ''}`}
      >
        <form onSubmit={handleStudentSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nội dung bài làm (Text / Link GitHub)
            </label>
            <textarea
              rows={5}
              value={submitText}
              onChange={(e) => setSubmitText(e.target.value)}
              placeholder="Nhập câu trả lời hoặc đường dẫn mã nguồn..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tải lên tệp bài làm (PDF, DOCX, ZIP, Ảnh...)
            </label>
            <input
              type="file"
              onChange={(e) => setSubmitFile(e.target.files[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSubmitModalAssign(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submittingWork}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              {submittingWork ? 'Đang nộp...' : 'Xác nhận nộp bài'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Teacher Grade Submissions */}
      <Modal
        open={Boolean(gradeModalAssign)}
        onClose={() => setGradeModalAssign(null)}
        title={`Chấm điểm: ${gradeModalAssign?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {submissions.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            Chưa có sinh viên nào nộp bài tập này.
          </p>
        ) : (
          <div className="space-y-4">
            {submissions.map((sub) => {
              const draft = gradeDrafts[sub._id] || { score: '', feedback: '' };
              return (
                <div
                  key={sub._id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{sub.student?.name}</p>
                      <p className="text-xs text-slate-500">
                        {sub.student?.email} · Nộp lúc{' '}
                        {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <Badge color={sub.status === 'graded' ? 'emerald' : 'amber'}>
                      {sub.status === 'graded'
                        ? `Đã chấm: ${sub.score}/${gradeModalAssign?.maxScore}`
                        : 'Chờ chấm'}
                    </Badge>
                  </div>

                  {sub.contentText && (
                    <div className="p-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 whitespace-pre-line">
                      {sub.contentText}
                    </div>
                  )}

                  {sub.fileUrl && (
                    <a
                      href={sub.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải bài làm: {sub.fileName || 'Tệp đính kèm'}</span>
                    </a>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-200">
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        step="0.25"
                        min={0}
                        max={gradeModalAssign?.maxScore || 10}
                        placeholder={`Điểm (0-${gradeModalAssign?.maxScore})`}
                        value={draft.score}
                        onChange={(e) =>
                          setGradeDrafts((prev) => ({
                            ...prev,
                            [sub._id]: { ...draft, score: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        placeholder="Nhận xét cho sinh viên..."
                        value={draft.feedback}
                        onChange={(e) =>
                          setGradeDrafts((prev) => ({
                            ...prev,
                            [sub._id]: { ...draft, feedback: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => handleSaveGrade(sub._id)}
                        className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Lưu điểm
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
