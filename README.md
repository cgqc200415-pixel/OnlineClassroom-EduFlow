# Hệ thống Lớp học Trực tuyến (Online Classroom — EduFlow)

Dự án Tiểu luận Cuối kỳ môn **Lập trình Web (MERN Stack)** xây dựng nền tảng học tập trực tuyến cho phép **Giảng viên** quản lý khóa học, đăng tải tài liệu, giao và chấm điểm bài tập; **Sinh viên** ghi danh khóa học, học tài liệu, theo dõi tiến trình và nộp bài tập; **Quản trị viên (Admin)** quản lý người dùng và danh mục khóa học toàn hệ thống.

---

## 1. Công nghệ sử dụng (MERN Stack)

- **MongoDB & Mongoose**: Lưu trữ dữ liệu với các collection `Users`, `Courses`, `Enrollments`, `Assignments`, `Submissions`.
- **Express.js & Node.js**: Kiến trúc RESTful API tách lớp rõ ràng (`Models`, `Controllers`, `Routes`, `Middleware`), xác thực JWT (`jsonwebtoken`), mã hóa mật khẩu (`bcryptjs`), tải tệp (`multer`).
- **React.js (Vite)**: Functional Components & Hooks, quản lý trạng thái tập trung với **React Context API** (`AuthContext`, `ToastContext`), **React Router v7**, **Axios**, giao diện Responsive với **Tailwind CSS** và **Lucide Icons**.

---

## 2. Cấu trúc thư mục

```text
cki/
├── client/                 # Frontend React.js + Vite + Tailwind CSS
│   ├── src/
│   │   ├── api/            # Cấu hình Axios & JWT interceptor
│   │   ├── components/     # Layout, ProtectedRoute, UI components
│   │   ├── context/        # AuthContext, ToastContext
│   │   ├── pages/          # Các trang chức năng (Dashboard, Courses, Admin...)
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/                 # Backend Node.js + Express + Mongoose
│   ├── src/
│   │   ├── config/         # Kết nối MongoDB
│   │   ├── controllers/    # Xử lý nghiệp vụ (auth, course, enrollment, assignment, admin)
│   │   ├── middleware/     # protect, authorize, upload, errorHandler
│   │   ├── models/         # User, Course, Enrollment, Assignment, Submission
│   │   ├── routes/         # Định tuyến RESTful API
│   │   ├── utils/          # AppError, asyncHandler
│   │   ├── app.js
│   │   ├── server.js
│   │   └── seed.js         # Tạo dữ liệu mẫu
│   ├── tests/              # Kiểm thử tích hợp API
│   ├── .env.example
│   └── package.json
├── docs/                   # Báo cáo tiểu luận PDF & tài liệu
├── .gitignore
├── package.json
└── README.md
```

---

## 3. Hướng dẫn cài đặt và khởi chạy cục bộ

### Yêu cầu môi trường
- **Node.js** >= 18.x (khuyên dùng v20+ hoặc v24+)
- **MongoDB** (MongoDB Community Server cục bộ hoặc MongoDB Atlas URI)

### Bước 1: Cài đặt thư viện
Tại thư mục gốc của dự án:
```bash
npm run install-all
```
Hoặc cài riêng từng phần:
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### Bước 2: Cấu hình biến môi trường (`.env`)
Tạo file `server/.env` dựa trên `server/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/online_classroom
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Bước 3: Khởi tạo dữ liệu mẫu (Tùy chọn)
```bash
npm run seed
```
Lệnh trên sẽ tạo sẵn tài khoản mẫu (mật khẩu chung: `Password123!`):
- **Admin**: `admin@classroom.edu.vn`
- **Giảng viên**: `tuan.teacher@classroom.edu.vn`
- **Sinh viên**: `nam.student@classroom.edu.vn`

### Bước 4: Khởi chạy ứng dụng
Chạy đồng thời cả Backend (port `5000`) và Frontend (port `5173`):
```bash
npm run dev
```
Hoặc chạy ở chế độ production (sau khi `npm --prefix client run build`):
```bash
npm start
```
Truy cập ứng dụng tại: **http://localhost:5173**

### Bước 5: Chạy kiểm thử API tự động
```bash
npm test
```

---

## 4. Phân quyền người dùng (RBAC)

Hệ thống EduFlow được xây dựng với 3 vai trò chính, mỗi vai trò có quyền truy cập và chức năng riêng:

- **Quản trị viên (Admin):** Quản lý người dùng, phân quyền tài khoản, khóa/mở khóa tài khoản và quản lý toàn bộ khóa học trong hệ thống.
- **Giảng viên (Teacher):** Tạo và quản lý khóa học, đăng tải tài liệu, tạo bài tập, theo dõi sinh viên và chấm điểm bài nộp.
- **Sinh viên (Student):** Đăng ký khóa học, xem tài liệu học tập, theo dõi tiến trình, nộp bài tập và xem kết quả đánh giá.

Hệ thống sử dụng JWT để xác thực người dùng và kiểm soát quyền truy cập vào các chức năng tương ứng với từng vai trò.
