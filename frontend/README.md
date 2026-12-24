# JobPilot Frontend

Giao diện web của JobPilot: tìm việc, danh bạ công ty, soạn CV, công cụ tính lương, cẩm nang và trợ lý AI.

**Công nghệ:** Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS 3 · Recharts · Lucide

Tổng quan dự án ở [README gốc](../README.md). Chạy toàn bộ bằng Docker thì xem [DOCKER.md](../DOCKER.md).

## Chạy trên máy

Cần Node.js 18.17+ (CI và Docker dùng Node 22) và [backend](../backend/README.md) đang chạy ở cổng 8080. Các lệnh dưới đây chạy trong `frontend/`.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Mở <http://localhost:3000>.

| Biến | Ghi chú |
| :--- | :------ |
| `NEXT_PUBLIC_API_URL` | Địa chỉ backend, mặc định `http://localhost:8080` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Client ID đăng nhập Google, phải trùng `GOOGLE_CLIENT_ID` của backend |

Biến `NEXT_PUBLIC_*` hiện ra trong JavaScript của trình duyệt, **không đặt khóa bí mật ở đây**. Giá trị được nhúng lúc build, nên đổi thì phải khởi động lại `npm run dev` hoặc build lại.

## Lệnh

| Lệnh | Tác dụng |
| :--- | :------- |
| `npm run dev` | Chạy môi trường phát triển |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run build` | Build production |
| `npm run start` | Chạy bản đã build |

CI chạy `typecheck` và `build` ở mỗi lần push và pull request. Dự án chưa có test tự động cho frontend và chưa cấu hình ESLint.

## Các trang

| Đường dẫn | Nội dung |
| :-------- | :------- |
| `/` | Trang chủ |
| `/tim-viec`, `/tim-viec/[jobSlug]` | Tìm việc và chi tiết tin; nhận `?q=` và `?dia-diem=` |
| `/cong-ty`, `/cong-ty/[companySlug]` | Danh bạ công ty (bộ lọc lưu trên URL) và chi tiết |
| `/cv-mau` | Mẫu CV |
| `/cv-editor`, `/cv-cua-toi/chinh-sua/[id]` | Soạn CV mới (`?mau=` để chọn mẫu), sửa CV đã lưu |
| `/cv-cua-toi` | CV của tôi |
| `/tien-ich` | Tính lương Gross ⇄ Net, mặt bằng lương |
| `/cam-nang`, `/cam-nang/[slug]` | Bài viết hướng dẫn |
| `/chatbot` | Trợ lý AI |
| `/viec-lam-da-luu`, `/ho-so-nguoi-dung` | Việc đã lưu, tài khoản |
| `/dang-nhap`, `/dang-ky` | Đăng nhập, đăng ký |

`/chatbot`, `/cv-editor` và `/cv-cua-toi` bọc trong `AuthenticatedRoute`: chưa đăng nhập thì chuyển sang `/dang-nhap?next=…` rồi quay lại đúng trang.

## Cấu trúc

```text
src/
├── app/         # Route của Next.js: chỉ khai báo metadata và gọi trang trong features/
├── features/    # Giao diện và logic theo chức năng
│   ├── home/  jobs/  companies/  cv-builder/
│   └── utilities/  blog/  chatbot/  auth/
├── components/  # Thành phần dùng chung (chatbot nổi, khay đã lưu, chặn đăng nhập)
├── layouts/     # Header, Footer
├── services/    # Gọi API backend, mỗi module một file
├── hooks/       # Hook dùng chung
├── utils/       # Phiên đăng nhập, định dạng lương, xử lý nội dung
├── config/      # Đọc biến môi trường
└── assets/      # Ảnh, logo
```

## Quy ước

- **Gọi API:** dùng các file trong `services/`, không gọi `fetch` trực tiếp trong component. Chúng dùng chung `services/httpClient.ts`: tự gắn JWT, ném `ApiError` kèm thông báo từ backend và xóa phiên khi token hết hạn.
- **Tách dữ liệu khỏi giao diện:** tải dữ liệu đặt trong hook của feature (`useJobsList`, `useCompanyDirectory`, `useHomeData`); đổi dữ liệu API sang dạng hiển thị đặt trong file `*Mapping.ts`.
- **Client component:** file dùng state, effect hoặc `localStorage` cần `'use client'` ở đầu. Đọc `localStorage` trong `useEffect` để HTML phía server và client khớp nhau.
- **Màu chữ:** `p` và `h1`–`h4` lấy màu từ khung chứa. Giữ tương phản tối thiểu 4.5:1.

Khi cần sửa nội dung:

| Muốn sửa | File |
| :------- | :--- |
| Mức giảm trừ, biểu thuế, mức đóng bảo hiểm | `SALARY_RULES` trong `src/features/utilities/salaryCalculator.ts` |
| Bài viết cẩm nang | `src/features/blog/handbookArticles.ts` |
| Nội dung minh họa của mẫu CV | `src/features/cv-builder/cvTemplateSamples.ts` |

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| :--------- | :--------- |
| "Không thể kết nối backend…" | Backend chưa chạy hoặc sai `NEXT_PUBLIC_API_URL` |
| Trang trắng, lỗi thiếu chunk, giao diện không cập nhật | Dừng server, xóa folder `.next`, chạy lại. Không chạy hai `npm run dev` cùng lúc vì chúng ghi đè `.next` của nhau |
| Cổng 3000 đã bị chiếm | Tắt server cũ hoặc container `jobpilot_frontend`. Next tự chuyển sang cổng 3001, nhưng đăng nhập Google chỉ chạy ở địa chỉ đã khai báo trên Google Cloud |
| Không thấy nút Google hoặc báo lỗi origin | Điền `NEXT_PUBLIC_GOOGLE_CLIENT_ID` và thêm `http://localhost:3000` vào *Authorized JavaScript origins* |
