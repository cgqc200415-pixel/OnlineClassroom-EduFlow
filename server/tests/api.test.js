const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = require('../src/app');
const User = require('../src/models/User');
const Course = require('../src/models/Course');
const Enrollment = require('../src/models/Enrollment');
const Assignment = require('../src/models/Assignment');
const Submission = require('../src/models/Submission');

let server;
let baseUrl;

const TEST_DB_URI =
  process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/online_classroom_test';

const api = async (endpoint, { method = 'GET', body, token, isFormData = false } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
};

test.before(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_key';
  await mongoose.connect(TEST_DB_URI);
  await Promise.all([
    Submission.deleteMany({}),
    Assignment.deleteMany({}),
    Enrollment.deleteMany({}),
    Course.deleteMany({}),
    User.deleteMany({}),
  ]);

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Full MERN Online Classroom API integration flow', async () => {
  // 1. Register Teacher & Student (and prevent self-admin escalation)
  const regTeacher = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'GV Test',
      email: 'gv.test@edu.vn',
      password: 'Password123!',
      role: 'teacher',
    },
  });
  assert.equal(regTeacher.status, 201);
  assert.equal(regTeacher.data.user.role, 'teacher');
  const teacherToken = regTeacher.data.token;

  const regStudent = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'SV Test',
      email: 'sv.test@edu.vn',
      password: 'Password123!',
      role: 'admin', // should be coerced to student
    },
  });
  assert.equal(regStudent.status, 201);
  assert.equal(regStudent.data.user.role, 'student');
  const studentToken = regStudent.data.token;
  const studentId = regStudent.data.user._id;

  // Create Admin directly in DB & login
  await User.create({
    name: 'Admin Test',
    email: 'admin.test@edu.vn',
    password: 'Password123!',
    role: 'admin',
  });
  const loginAdmin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin.test@edu.vn', password: 'Password123!' },
  });
  assert.equal(loginAdmin.status, 200);
  const adminToken = loginAdmin.data.token;

  // 2. Teacher creates course, Student cannot create course
  const forbiddenCourse = await api('/courses', {
    method: 'POST',
    token: studentToken,
    body: { title: 'Hack', code: 'HACK1', description: 'Nope' },
  });
  assert.equal(forbiddenCourse.status, 403);

  const createCourse = await api('/courses', {
    method: 'POST',
    token: teacherToken,
    body: {
      title: 'Lap trinh NodeJS',
      code: 'NODE101',
      description: 'Khoa hoc backend NodeJS',
      category: 'Lập trình Web',
      level: 'Cơ bản',
    },
  });
  assert.equal(createCourse.status, 201);
  const courseId = createCourse.data.course._id;

  // 3. Teacher adds reading & video & PDF materials
  const addReading = await api(`/courses/${courseId}/materials`, {
    method: 'POST',
    token: teacherToken,
    body: {
      title: 'Bai doc 1',
      type: 'reading',
      content: 'Noi dung bai doc chi tiet',
    },
  });
  assert.equal(addReading.status, 201);
  const mat1Id = addReading.data.materials[0]._id;

  const formPdf = new FormData();
  formPdf.append('title', 'Slide PDF 1');
  formPdf.append('type', 'pdf');
  formPdf.append(
    'file',
    new Blob(['%PDF-1.4 sample'], { type: 'application/pdf' }),
    'slide1.pdf'
  );
  const addPdf = await api(`/courses/${courseId}/materials`, {
    method: 'POST',
    token: teacherToken,
    body: formPdf,
    isFormData: true,
  });
  assert.equal(addPdf.status, 201);
  assert.ok(addPdf.data.materials[1].fileUrl.startsWith('/uploads/'));

  // 4. Student enrolls & updates progress
  const enroll = await api('/enrollments', {
    method: 'POST',
    token: studentToken,
    body: { courseId },
  });
  assert.equal(enroll.status, 201);

  const progress1 = await api(`/enrollments/${courseId}/progress`, {
    method: 'PATCH',
    token: studentToken,
    body: { materialId: mat1Id },
  });
  assert.equal(progress1.status, 200);
  assert.equal(progress1.data.enrollment.progress, 50);

  // Teacher views enrolled students
  const studentsList = await api(`/enrollments/course/${courseId}`, {
    token: teacherToken,
  });
  assert.equal(studentsList.status, 200);
  assert.equal(studentsList.data.count, 1);

  // 5. Teacher creates assignment, Student submits, Teacher grades
  const createAssign = await api('/assignments', {
    method: 'POST',
    token: teacherToken,
    body: {
      courseId,
      title: 'Bai tap 1',
      description: 'Viet API CRUD',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
      maxScore: 10,
    },
  });
  assert.equal(createAssign.status, 201);
  const assignId = createAssign.data.assignment._id;

  const submit = await api(`/assignments/${assignId}/submit`, {
    method: 'POST',
    token: studentToken,
    body: { contentText: 'Bai lam hoan chinh cua sinh vien' },
  });
  assert.equal(submit.status, 201);
  const submissionId = submit.data.submission._id;

  const grade = await api(`/assignments/submissions/${submissionId}/grade`, {
    method: 'PUT',
    token: teacherToken,
    body: { score: 9.5, feedback: 'Rat tot' },
  });
  assert.equal(grade.status, 200);
  assert.equal(grade.data.submission.score, 9.5);
  assert.equal(grade.data.submission.status, 'graded');

  // 6. Admin locks student account -> student login & API rejected with 403
  const lockRes = await api(`/admin/users/${studentId}/lock`, {
    method: 'PATCH',
    token: adminToken,
  });
  assert.equal(lockRes.status, 200);
  assert.equal(lockRes.data.user.isLocked, true);

  const lockedLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'sv.test@edu.vn', password: 'Password123!' },
  });
  assert.equal(lockedLogin.status, 403);

  const lockedApi = await api('/enrollments/my', { token: studentToken });
  assert.equal(lockedApi.status, 403);

  // Admin unlocks student & toggles course status
  const unlockRes = await api(`/admin/users/${studentId}/lock`, {
    method: 'PATCH',
    token: adminToken,
  });
  assert.equal(unlockRes.status, 200);
  assert.equal(unlockRes.data.user.isLocked, false);

  const toggleCourse = await api(`/admin/courses/${courseId}/status`, {
    method: 'PATCH',
    token: adminToken,
  });
  assert.equal(toggleCourse.status, 200);
  assert.equal(toggleCourse.data.course.status, 'closed');
});
