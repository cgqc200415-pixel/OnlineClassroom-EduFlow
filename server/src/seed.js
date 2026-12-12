require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');

const createSamplePdf = (filename, titleText) => {
  const uploadsDir = path.join(__dirname, '../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const safeText = titleText.replace(/[()\\]/g, '');
  const streamContent = `BT /F1 16 Tf 50 750 Td (${safeText}) Tj 0 -30 Td /F1 12 Tf (Tai lieu hoc tap - Online Classroom MERN Stack) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${streamContent.length} >> stream
${streamContent}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000400 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
470
%%EOF`;
  fs.writeFileSync(path.join(uploadsDir, filename), pdf, 'utf8');
  return `/uploads/${filename}`;
};

const seedData = async () => {
  try {
    await connectDB();

    await Promise.all([
      Submission.deleteMany({}),
      Assignment.deleteMany({}),
      Enrollment.deleteMany({}),
      Course.deleteMany({}),
      User.deleteMany({}),
    ]);

    const pdf1 = createSamplePdf('sample-mern-architecture.pdf', 'Chuong 1: Kien truc MERN Stack');
    const pdf2 = createSamplePdf('sample-rest-api-jwt.pdf', 'Chuong 2: RESTful API va JWT Auth');
    const pdf3 = createSamplePdf('sample-mongodb-schema.pdf', 'Chuong 1: Thiet ke Schema MongoDB');

    const [admin, teacher1, teacher2, student1, student2, student3, lockedStudent] =
      await User.create([
        {
          name: 'Nguyễn Quản Trị',
          email: 'admin@classroom.edu.vn',
          password: 'Password123!',
          role: 'admin',
          department: 'Phòng Đào Tạo',
          bio: 'Quản trị viên hệ thống lớp học trực tuyến.',
        },
        {
          name: 'TS. Trần Minh Tuấn',
          email: 'tuan.teacher@classroom.edu.vn',
          password: 'Password123!',
          role: 'teacher',
          department: 'Khoa Công nghệ Thông tin',
          bio: 'Giảng viên phụ trách các môn Phát triển Web & Kiến trúc phần mềm.',
        },
        {
          name: 'ThS. Lê Thu Hà',
          email: 'ha.teacher@classroom.edu.vn',
          password: 'Password123!',
          role: 'teacher',
          department: 'Khoa Khoa học Máy tính',
          bio: 'Giảng viên chuyên ngành Cơ sở dữ liệu và Trí tuệ nhân tạo.',
        },
        {
          name: 'Phạm Hoàng Nam',
          email: 'nam.student@classroom.edu.vn',
          password: 'Password123!',
          role: 'student',
          department: 'Kỹ thuật Phần mềm K46',
          bio: 'Sinh viên năm 4 yêu thích Full-stack MERN.',
        },
        {
          name: 'Nguyễn Thị Lan Anh',
          email: 'lananh.student@classroom.edu.vn',
          password: 'Password123!',
          role: 'student',
          department: 'Công nghệ Thông tin K46',
          bio: 'Sinh viên chuyên ngành Hệ thống thông tin.',
        },
        {
          name: 'Võ Quốc Bảo',
          email: 'bao.student@classroom.edu.vn',
          password: 'Password123!',
          role: 'student',
          department: 'Kỹ thuật Phần mềm K47',
        },
        {
          name: 'Trần Văn Bị Khóa',
          email: 'locked.student@classroom.edu.vn',
          password: 'Password123!',
          role: 'student',
          isLocked: true,
          department: 'Công nghệ Thông tin K46',
        },
      ]);

    const courses = await Course.create([
      {
        title: 'Phát triển Ứng dụng Web với MERN Stack',
        code: 'WEB401',
        description:
          'Khóa học toàn diện về xây dựng ứng dụng web hiện đại sử dụng MongoDB, Express.js, React.js và Node.js, bao gồm xác thực JWT, phân quyền RBAC và triển khai RESTful API.',
        category: 'Lập trình Web',
        level: 'Trung cấp',
        teacher: teacher1._id,
        status: 'open',
        materials: [
          {
            title: 'Slide Chương 1: Tổng quan kiến trúc MERN Stack',
            type: 'pdf',
            description: 'Tài liệu tổng hợp về luồng dữ liệu Client - Server - Database.',
            fileUrl: pdf1,
            fileName: 'Chuong1_MERN_Architecture.pdf',
            duration: '25 trang',
            order: 1,
          },
          {
            title: 'Video: Xây dựng RESTful API với Express & Mongoose',
            type: 'video',
            description: 'Hướng dẫn tách lớp Routes, Controllers, Models và xử lý lỗi tập trung.',
            videoUrl: 'https://www.youtube.com/watch?v=Oe421EPjeBE',
            duration: '45 phút',
            order: 2,
          },
          {
            title: 'Bài đọc: Bảo mật xác thực người dùng với JWT & Bcrypt',
            type: 'reading',
            description: 'Cơ chế ký token, xác thực Bearer Header và bảo vệ route theo vai trò.',
            content:
              '1. JSON Web Token (JWT) gồm 3 phần: Header, Payload và Signature.\n\n2. Khi người dùng đăng nhập thành công, Server kiểm tra mật khẩu đã băm bằng bcrypt.compare(), sau đó ký JWT bằng khóa bí mật JWT_SECRET.\n\n3. Ở mỗi yêu cầu tới API bảo vệ, middleware protect đọc header Authorization: Bearer <token>, giải mã và gán req.user để middleware authorize(roles) kiểm tra quyền hạn.',
            duration: '15 phút đọc',
            order: 3,
          },
          {
            title: 'Slide Chương 2: React Hooks & Context API',
            type: 'pdf',
            description: 'Quản lý trạng thái đăng nhập tập trung và điều hướng theo vai trò.',
            fileUrl: pdf2,
            fileName: 'Chuong2_React_Context_JWT.pdf',
            duration: '32 trang',
            order: 4,
          },
        ],
      },
      {
        title: 'Thiết kế Cơ sở dữ liệu NoSQL với MongoDB',
        code: 'DB302',
        description:
          'Tìm hiểu mô hình lưu trữ Document, thiết kế Schema tối ưu bằng Mongoose, đánh chỉ mục (Indexing), và Aggregation Pipeline cho phân tích dữ liệu.',
        category: 'Cơ sở dữ liệu',
        level: 'Cơ bản',
        teacher: teacher2._id,
        status: 'open',
        materials: [
          {
            title: 'Tài liệu PDF: Chuẩn hóa và Phi chuẩn hóa trong MongoDB',
            type: 'pdf',
            description: 'So sánh Embedded Documents và References trong Mongoose.',
            fileUrl: pdf3,
            fileName: 'MongoDB_Schema_Design.pdf',
            duration: '20 trang',
            order: 1,
          },
          {
            title: 'Bài đọc: Tối ưu truy vấn với Compound Index & Lean()',
            type: 'reading',
            description: 'Cách sử dụng index duy nhất cho cặp (student, course) và tối ưu đọc JSON.',
            content:
              'Trong Mongoose, sử dụng schema.index({ student: 1, course: 1 }, { unique: true }) giúp đảm bảo mỗi sinh viên chỉ ghi danh một lần vào cùng một khóa học ở tầng cơ sở dữ liệu.\n\nNgoài ra, phương thức .lean() giúp trả về plain JavaScript objects thay vì Mongoose Documents nặng nề, cải thiện tốc độ phản hồi API đọc danh sách.',
            duration: '10 phút đọc',
            order: 2,
          },
        ],
      },
      {
        title: 'Lập trình Giao diện Hiện đại với React & Tailwind CSS',
        code: 'FE205',
        description:
          'Xây dựng giao diện Responsive, Component tái sử dụng, Custom Hooks, quản lý form và tối ưu trải nghiệm người dùng trên đa thiết bị.',
        category: 'Frontend',
        level: 'Cơ bản',
        teacher: teacher1._id,
        status: 'open',
        materials: [
          {
            title: 'Video: Tư duy Component và Custom Hooks trong React 19',
            type: 'video',
            description: 'Phân tách UI components và logic gọi API bằng Axios.',
            videoUrl: 'https://www.youtube.com/watch?v=SqcY0GlETPk',
            duration: '38 phút',
            order: 1,
          },
          {
            title: 'Bài đọc: Hệ thống lưới Responsive với Tailwind CSS',
            type: 'reading',
            description: 'Thiết kế layout Dashboard thân thiện trên Desktop, Tablet và Mobile.',
            content:
              'Tailwind CSS cung cấp các breakpoint sm, md, lg, xl giúp xây dựng bố cục lưới linh hoạt như grid-cols-1 md:grid-cols-2 lg:grid-cols-3 chỉ với các utility class ngắn gọn.',
            duration: '12 phút đọc',
            order: 2,
          },
        ],
      },
      {
        title: 'Kiến trúc Microservices & Docker (Lớp lưu trữ)',
        code: 'SYS410',
        description:
          'Khóa học nâng cao về đóng gói ứng dụng Node.js bằng Docker, Docker Compose và giao tiếp giữa các dịch vụ phân tán.',
        category: 'DevOps & Hệ thống',
        level: 'Nâng cao',
        teacher: teacher2._id,
        status: 'closed',
        materials: [
          {
            title: 'Bài đọc: Giới thiệu Containerization với Docker',
            type: 'reading',
            description: 'Khái niệm Image, Container, Volume và Network.',
            content:
              'Docker giúp đóng gói toàn bộ mã nguồn và thư viện phụ thuộc vào một image nhất quán giữa môi trường phát triển và sản xuất.',
            duration: '15 phút đọc',
            order: 1,
          },
        ],
      },
    ]);

    const [courseMern, courseDb, courseFe] = courses;

    // Enroll students
    await Enrollment.create([
      {
        student: student1._id,
        course: courseMern._id,
        completedMaterials: [courseMern.materials[0]._id, courseMern.materials[1]._id],
        progress: 50,
        status: 'active',
      },
      {
        student: student1._id,
        course: courseDb._id,
        completedMaterials: [courseDb.materials[0]._id, courseDb.materials[1]._id],
        progress: 100,
        status: 'completed',
      },
      {
        student: student2._id,
        course: courseMern._id,
        completedMaterials: [courseMern.materials[0]._id],
        progress: 25,
        status: 'active',
      },
      {
        student: student2._id,
        course: courseFe._id,
        completedMaterials: [],
        progress: 0,
        status: 'active',
      },
      {
        student: student3._id,
        course: courseMern._id,
        completedMaterials: [],
        progress: 0,
        status: 'active',
      },
    ]);

    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const twoWeeks = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const [assign1, assign2, assign3] = await Assignment.create([
      {
        course: courseMern._id,
        teacher: teacher1._id,
        title: 'Bài tập 1: Thiết kế RESTful API Quản lý Khóa học',
        description:
          'Xây dựng các endpoint CRUD cho Course bằng Express.js và Mongoose. Nộp link GitHub hoặc mô tả cấu trúc Controller/Routes và kết quả test Postman.',
        dueDate: nextWeek,
        maxScore: 10,
      },
      {
        course: courseMern._id,
        teacher: teacher1._id,
        title: 'Bài tập 2: Tích hợp xác thực JWT & Phân quyền 3 vai trò',
        description:
          'Cài đặt middleware protect và authorize cho Admin, Teacher, Student. Đính kèm báo cáo ngắn hoặc đoạn mã minh họa.',
        dueDate: twoWeeks,
        maxScore: 10,
      },
      {
        course: courseDb._id,
        teacher: teacher2._id,
        title: 'Thực hành Lab 1: Vẽ ERD & Định nghĩa Mongoose Schema',
        description:
          'Thiết kế 4 collection Users, Courses, Enrollments, Assignments và giải thích các khóa ngoại ObjectId.',
        dueDate: nextWeek,
        maxScore: 10,
      },
    ]);

    await Submission.create([
      {
        assignment: assign1._id,
        course: courseMern._id,
        student: student1._id,
        contentText:
          'Em đã hoàn thành đầy đủ 5 endpoint CRUD cho /api/courses, tách rõ courseController.js và courseRoutes.js, kiểm thử thành công với HTTP status 200/201/403/404.',
        status: 'graded',
        score: 9.5,
        feedback: 'Cấu trúc mã nguồn sạch sẽ, xử lý lỗi và phân quyền rất tốt!',
        gradedAt: new Date(),
        gradedBy: teacher1._id,
      },
      {
        assignment: assign1._id,
        course: courseMern._id,
        student: student2._id,
        contentText:
          'Em nộp bài thực hành RESTful API với Express Router và Mongoose model Course.',
        status: 'submitted',
      },
      {
        assignment: assign3._id,
        course: courseDb._id,
        student: student1._id,
        contentText:
          'Đã thiết kế xong ERD và Mongoose Schema với compound unique index cho Enrollment.',
        status: 'graded',
        score: 9,
        feedback: 'Thiết kế index hợp lý, tránh ghi danh trùng lặp.',
        gradedAt: new Date(),
        gradedBy: teacher2._id,
      },
    ]);

    console.log('Seed completed successfully!');
    console.log('Demo accounts (password: Password123!):');
    console.log(`  Admin:   ${admin.email}`);
    console.log(`  Teacher: ${teacher1.email}`);
    console.log(`  Student: ${student1.email}`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seedData();
