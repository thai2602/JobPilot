# JobPilot Backend

REST API của JobPilot: xác thực, việc làm, công ty, CV, gợi ý việc làm và chatbot RAG.

**Công nghệ:** Java 21 · Spring Boot 4.0 · Spring Security + JWT · Spring Data JPA · Flyway · LangChain4j 0.29 · PostgreSQL 15 (ParadeDB: pgvector + pg_search)

Tổng quan dự án ở [README gốc](../README.md). Chạy toàn bộ bằng Docker thì xem [DOCKER.md](../DOCKER.md).

## Chạy trên máy

Cần JDK 21, Maven 3.9+ và Docker.

**1. Bật database** (chạy ở thư mục gốc của repo):

```bash
docker compose up -d db
```

**2. Tạo file cấu hình** (từ bước này chạy trong `backend/`):

```bash
cp .env.example .env
```

Mở `.env` và điền:

| Biến | Bắt buộc | Ghi chú |
| :--- | :------: | :------ |
| `SPRING_DATASOURCE_PASSWORD`, `PGVECTOR_PASSWORD` | Có | Trùng mật khẩu của container, mặc định `123456` |
| `JWT_SECRET_KEY` | Có | Ít nhất 32 ký tự, tạo bằng `openssl rand -base64 48` |
| `OPENAI_API_KEY` | Có | API key **OpenRouter**, dùng cho cả chat và embedding |
| `GOOGLE_CLIENT_ID` | Không | Để trống thì tắt đăng nhập Google |

Thiếu biến bắt buộc thì ứng dụng dừng ngay lúc khởi động. Các biến còn lại có sẵn giá trị mặc định, xem [.env.example](.env.example).

**3. Chạy:**

```bash
mvn spring-boot:run
```

- API: <http://localhost:8080>
- Swagger UI: <http://localhost:8080/swagger-ui.html>

Đổi cổng: `mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=8081`

## Cấu trúc

```text
src/main/java/com/jobportal/
├── common/              # Phân trang, exception và bộ xử lý lỗi chung
├── security/            # JWT, phân quyền, CORS
└── modules/
    ├── auth/            # Đăng ký, đăng nhập email và Google
    ├── user/            # Thông tin tài khoản
    ├── job/             # Tìm việc, chi tiết tin, thống kê lương
    ├── company/         # Danh bạ công ty, bộ lọc
    ├── cv/              # CRUD CV, trích xuất CV từ PDF
    ├── savedjob/        # Việc đã lưu
    ├── recommendation/  # Chấm điểm và gợi ý việc theo CV
    ├── crawler/         # Chuẩn hóa dữ liệu crawler.* → public.*
    └── chatbot/         # Chat, chấm và viết lại CV, pipeline RAG
src/main/resources/
├── application.properties
└── db/migration/        # Flyway
```

Mỗi module đi theo luồng Controller → Service → Repository. Controller trả DTO, không trả thẳng entity. Lỗi nghiệp vụ ném các exception trong `common/exception`, `GlobalExceptionHandler` đổi thành mã HTTP.

## API

| Endpoint | Quyền | Chức năng |
| :------- | :---- | :-------- |
| `POST /api/auth/register`, `/login`, `/google` | Công khai | Đăng ký, đăng nhập, trả JWT |
| `GET /api/users/me` | Đăng nhập | Thông tin tài khoản |
| `GET /api/jobs`, `/{id}`, `/slug/{slug}` | Công khai | Danh sách và chi tiết tin |
| `GET /api/jobs/salary-insights`, `/salary-insights/jobs` | Công khai | Thống kê lương, tin theo mức lương |
| `GET /api/companies`, `/directory`, `/{slug}` | Công khai | Danh sách, danh bạ có bộ lọc, chi tiết công ty |
| `GET /api/cvs/templates` | Công khai | Mẫu CV |
| `/api/cvs/**` | Đăng nhập | CRUD CV của mình; `POST /extract` đọc CV từ PDF |
| `/api/saved-jobs/**` | Đăng nhập | Lưu và bỏ lưu việc làm |
| `GET /api/recommendations/jobs`, `/context` | Đăng nhập | Việc làm phù hợp với CV |
| `POST /api/chatbot/chat`, `/stream`, `/audit`, `/rewrite`, `/eval` | Công khai, giới hạn tần suất | Chat (`/stream` dùng SSE), chấm và viết lại CV |
| `GET`, `DELETE /api/chatbot/history` | Đăng nhập | Lịch sử hội thoại |

Endpoint cần đăng nhập nhận header `Authorization: Bearer <token>`; token có hạn 7 ngày. Chi tiết tham số xem ở Swagger UI.

## Database và migration

Bảng nào chứa gì và ý nghĩa từng cột: xem [Mô tả database](#mô-tả-database) ở cuối tài liệu.

Flyway tự chạy các file trong `src/main/resources/db/migration` khi backend khởi động, Hibernate không tự sửa schema.

Khi đổi schema, tạo file mới `V14__<mo_ta>.sql` rồi tăng dần. **Không sửa migration đã chạy**, Flyway sẽ báo sai checksum và backend không khởi động được.

Database trống chỉ có vài dòng mẫu từ `V2`. Tin tuyển dụng thật đến từ crawler, xem mục dưới.

## Dữ liệu tin tuyển dụng và RAG

```text
crawler.jobs, crawler.companies  →  public.jobs, public.companies  →  rag_job_embeddings (tin còn hạn)
         (dữ liệu thô)                     (API đọc từ đây)         →  rag_historical_job_embeddings (tin cũ)
```

Backend không tự crawl. Dữ liệu thô do repo [vn-it-job-crawler](https://github.com/thai2602/vn-it-job-crawler) thu thập rồi nạp vào schema `crawler`.

Các bước đồng bộ **mặc định tắt**. Bật trong `.env` khi cần:

| Biến | Tác dụng |
| :--- | :------- |
| `CRAWLER_PIPELINE_ENABLED` | Bật chuẩn hóa `crawler.*` → `public.*`, sau đó đồng bộ RAG. Lịch chạy ở `CRAWLER_PIPELINE_CRON`, mặc định 15 phút một lần |
| `CRAWLER_PIPELINE_RUN_ON_START` | Chạy pipeline ngay khi khởi động |
| `RAG_INCREMENTAL_ENABLED` | Bật tạo embedding cho tin còn hạn |
| `RAG_HISTORICAL_ENABLED` | Bật tạo embedding cho tin đã đóng hoặc hết hạn |

> Tạo embedding có gọi OpenRouter và **tốn phí** theo số tin mới hoặc thay đổi.

**Kiến thức HR (`rag_hr_embeddings`)** chỉ nạp một lần, khi bảng còn trống. Backend đọc từ `<rag.data.path>/raw/hr_rules` và `raw/ats_guides`. Bộ tài liệu này không nằm trên git; nếu có, chỉ đường dẫn tới nó ở lần chạy đầu:

```bash
mvn spring-boot:run -Dspring-boot.run.arguments=--rag.data.path=../docs/private/rag-data
```

**Khi trả lời chat:** phân loại câu hỏi → tìm bằng vector và BM25 → gộp hạng bằng RRF → rerank → gửi cho LLM. Reranker (`RAG_RERANKER_URL`) là tùy chọn, không chạy thì chatbot vẫn trả lời bằng kết quả đã gộp.

## Kiểm thử

```bash
mvn test
```

Test dùng Mockito và WebMvcTest, không cần database hay API key. Chạy một lớp: `mvn test -Dtest=CompanyFilterTest`. CI chạy `mvn verify` ở mỗi lần push và pull request.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| :--------- | :--------- |
| `Could not resolve placeholder 'JWT_SECRET_KEY'` (hoặc biến khác) | Chưa có `.env` hoặc thiếu biến; chạy lệnh từ `backend/` hoặc thư mục gốc |
| `JWT_SECRET_KEY phải dài ít nhất 32 byte` | Tạo khóa mới bằng `openssl rand -base64 48` |
| `Connection refused` tới cổng 5432 | Bật Docker rồi chạy `docker compose up -d db` |
| `password authentication failed` | Mật khẩu trong `.env` khác mật khẩu lúc tạo volume database |
| `Port 8080 was already in use` | Có backend khác đang chạy, kể cả container `jobpilot_backend` |
| Trình duyệt báo lỗi CORS | Thêm domain frontend vào `CORS_ALLOWED_ORIGINS` |
| Chatbot trả mã 429 | Vượt giới hạn tần suất, chỉnh các biến `CHATBOT_RATE_LIMIT_*` |

## Mô tả database

Cấu trúc sau khi chạy đủ migration, chia theo nhóm. Ký hiệu: **PK** khoá chính, **→** khoá ngoại, *xoá theo* nghĩa là bị xoá cùng dòng được trỏ tới.

```text
users ─┬─< user_cvs ─< user_cv_*            (CV và các mục trong CV)
       └─< saved_jobs >─ jobs >─ companies  (việc đã lưu)
crawler.jobs, crawler.companies → jobs, companies → rag_*_embeddings
```

### Tài khoản

#### `users`

Tài khoản đăng nhập.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã tài khoản |
| `email` | varchar(255) | bắt buộc, duy nhất | Email đăng nhập |
| `password_hash` | varchar(255) |  | Mật khẩu đã băm BCrypt; tài khoản Google được gán một chuỗi ngẫu nhiên đã băm |
| `auth_provider` | varchar(50) | mặc định `LOCAL` | Cách tạo tài khoản: `LOCAL` hoặc `GOOGLE` |
| `provider_id` | varchar(255) |  | Mã người dùng bên nhà cung cấp (ứng dụng chưa ghi) |
| `status` | varchar(50) | mặc định `ACTIVE` | Trạng thái tài khoản, ứng dụng ghi `ACTIVE` khi tạo |
| `created_at` | timestamp | mặc định: lúc tạo | Thời điểm tạo dòng |
| `updated_at` | timestamp | mặc định: lúc tạo | Gán lúc tạo dòng, hiện chưa được cập nhật khi sửa |
| `is_deleted` | boolean | mặc định `false` | Cờ xoá mềm (ứng dụng chưa dùng) |

#### `roles`

Danh sách vai trò.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã vai trò |
| `name` | varchar(50) | bắt buộc, duy nhất | `ROLE_CANDIDATE`, `ROLE_ADMIN`; `ROLE_EMPLOYER` là dữ liệu cũ, ứng dụng không còn vai trò nhà tuyển dụng |

#### `user_roles`

Vai trò của từng tài khoản (nhiều – nhiều).

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `user_id` | bigint | → `users.id` (xoá theo), PK | Tài khoản |
| `role_id` | bigint | → `roles.id` (xoá theo), PK | Vai trò |

### Công ty và việc làm

Dữ liệu API đọc. Phần lớn được chuẩn hoá từ schema `crawler`.

#### `companies`

Công ty.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã công ty |
| `name` | varchar(255) | bắt buộc | Tên công ty |
| `slug` | varchar(255) | bắt buộc, duy nhất | Định danh trên URL: tên không dấu kèm 12 ký tự băm (với dữ liệu từ crawler) |
| `logo_url` | text |  | Ảnh logo |
| `color` | varchar(20) |  | Màu đại diện khi hiển thị |
| `website` | varchar(255) |  | Website công ty |
| `tax_code` | varchar(100) |  | Mã số thuế (chưa dùng) |
| `industry_id` | bigint | → `categories.id` | Ngành nghề theo bảng `categories` (cột cũ) |
| `industry` | text |  | Ngành nghề, dạng chữ |
| `size` | varchar(50) |  | Quy mô nhân sự, dạng chữ |
| `headquarters` | text |  | Trụ sở chính |
| `locations` | jsonb | bắt buộc, mặc định `[]` | Danh sách địa điểm (mảng JSON) |
| `domain` | text |  | Tên miền website |
| `description` | text |  | Giới thiệu công ty |
| `culture` | text |  | Văn hoá công ty |
| `benefits` | text |  | Phúc lợi |
| `products_services` | text |  | Sản phẩm, dịch vụ |
| `tech_stack` | jsonb | bắt buộc, mặc định `[]` | Công nghệ đang dùng (mảng JSON) |
| `career_page` | text |  | Trang tuyển dụng |
| `is_featured` | boolean | mặc định `false` | Công ty nổi bật |
| `employer_id` | bigint | → `users.id` | Tài khoản nhà tuyển dụng (cột cũ, không dùng) |
| `source` | varchar(64) | bắt buộc, mặc định `legacy` | Nguồn dữ liệu. `crawler_job`: tạo tạm từ tin tuyển dụng; `legacy`: dữ liệu cũ |
| `external_id` | text |  | Mã ở nguồn gốc |
| `source_url` | text |  | Đường dẫn trang nguồn |
| `normalized_name` | text |  | Tên đã chuẩn hoá, dùng để ghép tin với công ty |
| `raw_data` | jsonb | bắt buộc, mặc định `{}` | Bản ghi thô từ crawler |
| `source_content_hash` | char(64) |  | Mã băm SHA-256 của nội dung, để nhận biết thay đổi |
| `crawled_at_utc` | timestamptz |  | Thời điểm crawl |
| `created_at` | timestamp | mặc định: lúc tạo | Thời điểm tạo dòng |
| `updated_at` | timestamp | mặc định: lúc tạo | Gán lúc tạo dòng, hiện chưa được cập nhật khi sửa |
| `is_deleted` | boolean | mặc định `false` | Cờ xoá mềm |

Cặp `(source, external_id)` là duy nhất, dùng để đồng bộ lại không tạo dòng trùng.

#### `jobs`

Tin tuyển dụng.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã tin |
| `company_id` | bigint | → `companies.id` | Công ty đăng tin |
| `title` | varchar(255) | bắt buộc | Chức danh |
| `slug` | varchar(255) | bắt buộc, duy nhất | Định danh trên URL: tên không dấu kèm 12 ký tự băm (với dữ liệu từ crawler) |
| `industry_id` | bigint | → `categories.id` | Ngành nghề theo bảng `categories` (cột cũ) |
| `industry` | text |  | Ngành nghề, dạng chữ |
| `job_type` | varchar(50) |  | `FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `FREELANCE`, `REMOTE` hoặc giá trị khác từ nguồn (viết hoa) |
| `job_level` | varchar(50) |  | Cấp bậc, chữ hoa không dấu theo nguồn (ví dụ `NHAN_VIEN`) |
| `experience_years` | varchar(50) |  | Yêu cầu kinh nghiệm, dạng chữ |
| `quantity` | integer |  | Số lượng tuyển |
| `salary_min` | numeric(15,2) |  | Lương thấp nhất, tách từ `salary_raw`; trống nếu không nêu số |
| `salary_max` | numeric(15,2) |  | Lương cao nhất, tách từ `salary_raw` |
| `currency` | varchar(10) | mặc định `VND` | `VND` hoặc `USD` |
| `salary_raw` | text |  | Chuỗi lương gốc |
| `location_city` | varchar(100) |  | Tỉnh/thành (phần đầu của địa điểm) |
| `location_address` | text |  | Địa chỉ làm việc |
| `location_raw` | text |  | Chuỗi địa điểm gốc |
| `description` | text |  | Mô tả công việc |
| `requirements` | text |  | Yêu cầu ứng viên |
| `benefits` | text |  | Quyền lợi |
| `skills` | jsonb | bắt buộc, mặc định `[]` | Danh sách kỹ năng (mảng JSON) |
| `status` | varchar(50) | mặc định `PUBLISHED` | `PUBLISHED` (đang tuyển), `CLOSED` (hết hạn), `DRAFT` (crawl thiếu nội dung, không hiển thị) |
| `expired_at` | timestamp |  | Hạn nộp hồ sơ |
| `source` | varchar(64) | bắt buộc, mặc định `legacy` | Nguồn dữ liệu; `legacy` là dữ liệu cũ |
| `external_id` | text |  | Mã tin ở nguồn gốc |
| `source_url` | text |  | Đường dẫn tin gốc |
| `crawler_query` | text |  | Từ khoá crawler đã dùng |
| `raw_data` | jsonb | bắt buộc, mặc định `{}` | Bản ghi thô từ crawler |
| `source_content_hash` | char(64) |  | Mã băm SHA-256 của nội dung, để nhận biết thay đổi |
| `crawled_at_utc` | timestamptz |  | Thời điểm crawl |
| `created_at` | timestamp | mặc định: lúc tạo | Thời điểm tạo dòng |
| `updated_at` | timestamp | mặc định: lúc tạo | Gán lúc tạo dòng, hiện chưa được cập nhật khi sửa |
| `is_deleted` | boolean | mặc định `false` | Cờ xoá mềm |

Cặp `(source, external_id)` là duy nhất.

#### `saved_jobs`

Việc làm người dùng đã lưu.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `user_id` | bigint | → `users.id` (xoá theo), PK | Người lưu |
| `job_id` | bigint | → `jobs.id` (xoá theo), PK | Tin được lưu |
| `id` | bigint | bắt buộc, tự tăng | Mã bản ghi mà ứng dụng dùng |
| `saved_at` | timestamp |  | Thời điểm lưu, do ứng dụng ghi |
| `created_at` | timestamp | mặc định: lúc tạo | Thời điểm lưu do database tự gán (cột cũ) |

### CV

Mỗi CV là một dòng `user_cvs`; từng danh sách trong CV nằm ở bảng con `user_cv_*` và bị xoá theo CV.

#### `user_cvs`

Thông tin chính của CV.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã CV |
| `user_id` | bigint | → `users.id` (xoá theo) | Chủ sở hữu |
| `cv_name` | varchar(255) | bắt buộc | Tên CV |
| `full_name` | varchar(255) |  | Họ tên in trên CV |
| `job_title` | varchar(255) |  | Vị trí ứng tuyển |
| `email` | varchar(255) |  | Email liên hệ |
| `phone` | varchar(20) |  | Số điện thoại |
| `location` | varchar(255) |  | Địa chỉ |
| `avatar_url` | text |  | Ảnh đại diện |
| `summary` | text |  | Giới thiệu bản thân |
| `template_id` | bigint | → `cv_templates.id` (xoá thì để trống) | Mẫu CV trong `cv_templates`; giao diện hiện chọn mẫu qua `settings.template` |
| `settings` | jsonb |  | Tuỳ chỉnh hiển thị (JSON): `themeColor`, `template` |
| `cv_data` | jsonb |  | Dữ liệu bổ sung (JSON); trình sửa CV lưu `skills`, `color`, `template` |
| `file_url` | text |  | Đường dẫn file CV, nếu có |
| `created_at` | timestamp | mặc định: lúc tạo | Thời điểm tạo dòng |
| `updated_at` | timestamp | mặc định: lúc tạo | Gán lúc tạo dòng, hiện chưa được cập nhật khi sửa |
| `is_deleted` | boolean | mặc định `false` | Cờ xoá mềm: xoá CV chỉ đánh dấu, dòng vẫn còn |

#### `user_cv_experiences`

Kinh nghiệm làm việc.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã dòng |
| `cv_id` | bigint | bắt buộc, → `user_cvs.id` (xoá theo) | CV chứa dòng này |
| `company` | varchar(255) |  | Công ty |
| `position` | varchar(255) |  | Vị trí |
| `start_date` | varchar(20) |  | Bắt đầu, dạng chữ người dùng nhập |
| `end_date` | varchar(20) |  | Kết thúc, dạng chữ người dùng nhập |
| `description` | text |  | Mô tả công việc |
| `technologies` | text[] |  | Công nghệ sử dụng |

#### `user_cv_educations`

Học vấn.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã dòng |
| `cv_id` | bigint | bắt buộc, → `user_cvs.id` (xoá theo) | CV chứa dòng này |
| `school` | varchar(255) |  | Trường |
| `major` | varchar(255) |  | Chuyên ngành |
| `start_date` | varchar(20) |  | Bắt đầu |
| `end_date` | varchar(20) |  | Kết thúc |

#### `user_cv_skills`

Kỹ năng.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã dòng |
| `cv_id` | bigint | bắt buộc, → `user_cvs.id` (xoá theo) | CV chứa dòng này |
| `skill_id` | bigint |  | Mã trong bảng `skills` (không có khoá ngoại, có thể trống) |
| `skill_name` | varchar(150) |  | Tên kỹ năng người dùng nhập |
| `level` | varchar(50) |  | Trình độ |

#### `user_cv_projects`

Dự án.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã dòng |
| `cv_id` | bigint | bắt buộc, → `user_cvs.id` (xoá theo) | CV chứa dòng này |
| `name` | varchar(255) |  | Tên dự án |
| `link` | text |  | Đường dẫn dự án |
| `description` | text |  | Mô tả |
| `technologies` | text[] |  | Công nghệ sử dụng |

#### `user_cv_socials`

Liên kết mạng xã hội.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã dòng |
| `cv_id` | bigint | bắt buộc, → `user_cvs.id` (xoá theo) | CV chứa dòng này |
| `platform` | varchar(50) |  | Nền tảng, ví dụ `LinkedIn`, `GitHub` |
| `url` | text |  | Đường dẫn |

#### `user_cv_attachments`

Chứng chỉ, giải thưởng, học bổng và mục khác.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã dòng |
| `cv_id` | bigint | bắt buộc, → `user_cvs.id` (xoá theo) | CV chứa dòng này |
| `type` | varchar(50) |  | `CERTIFICATE`, `AWARD`, `SCHOLARSHIP` hoặc `OTHER` |
| `name` | varchar(255) |  | Tên |
| `organization` | varchar(255) |  | Đơn vị cấp |
| `year_or_level` | varchar(50) |  | Năm hoặc cấp độ |
| `description` | text |  | Ghi chú |

#### `cv_templates`

Danh mục mẫu CV. Migration chưa nạp dữ liệu; mẫu hiển thị được viết bằng React ở frontend.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã mẫu |
| `name` | varchar(255) |  | Tên mẫu |
| `description` | text |  | Mô tả |
| `thumbnail_url` | text |  | Ảnh xem trước |
| `html_structure` | text |  | Khung HTML (chưa dùng) |
| `default_settings` | jsonb |  | Tuỳ chỉnh mặc định (JSON) |

### Dữ liệu thô từ crawler

Schema `crawler` giữ dữ liệu đúng như nguồn; API không đọc trực tiếp.

#### `crawler.jobs`

Tin tuyển dụng thô. Được chuẩn hoá sang `public.jobs`.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `job_id` | text | PK | Mã tin ở nguồn |
| `title` | text | bắt buộc | Chức danh |
| `company` | text |  | Tên công ty |
| `industry` | text |  | Ngành nghề |
| `salary` | text |  | Lương, dạng chữ |
| `location` | text |  | Địa điểm |
| `experience` | text |  | Yêu cầu kinh nghiệm |
| `level` | text |  | Cấp bậc |
| `employment_type` | text |  | Hình thức làm việc |
| `quantity` | integer |  | Số lượng tuyển |
| `deadline` | timestamptz |  | Hạn nộp hồ sơ |
| `skills` | jsonb | bắt buộc, mặc định `[]` | Kỹ năng (mảng JSON) |
| `job_description` | text |  | Mô tả công việc |
| `requirements` | text |  | Yêu cầu |
| `benefits` | text |  | Quyền lợi |
| `url` | text |  | Đường dẫn tin |
| `query` | text |  | Từ khoá tìm kiếm đã dùng |
| `crawled_at_utc` | timestamptz | bắt buộc, mặc định: lúc tạo | Thời điểm crawl |

#### `crawler.companies`

Công ty thô. Được chuẩn hoá sang `public.companies`.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `company_id` | text | PK | Mã công ty ở nguồn |
| `company_name` | text | bắt buộc | Tên công ty |
| `normalized_name` | text |  | Tên đã chuẩn hoá |
| `website` | text |  | Website |
| `domain` | text |  | Tên miền |
| `industry` | text |  | Ngành nghề |
| `company_size` | text |  | Quy mô (sang cột `size`) |
| `headquarters` | text |  | Trụ sở chính |
| `locations` | jsonb | bắt buộc, mặc định `[]` | Địa điểm (mảng JSON) |
| `description` | text |  | Giới thiệu |
| `products_services` | text |  | Sản phẩm, dịch vụ |
| `tech_stack` | jsonb | bắt buộc, mặc định `[]` | Công nghệ (mảng JSON) |
| `culture` | text |  | Văn hoá |
| `benefits` | text |  | Phúc lợi |
| `career_page` | text |  | Trang tuyển dụng |
| `source` | text |  | Tên nguồn |
| `source_url` | text |  | Đường dẫn trang nguồn |
| `logo_url` | text |  | Ảnh logo |
| `crawled_at_utc` | timestamptz | bắt buộc, mặc định: lúc tạo | Thời điểm crawl |

#### `crawler_normalization_runs`

Nhật ký mỗi lần chuẩn hoá `crawler.*` → `public.*`.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã lần chạy |
| `started_at` | timestamptz | bắt buộc, mặc định: lúc tạo | Bắt đầu |
| `completed_at` | timestamptz |  | Kết thúc |
| `status` | varchar(24) | bắt buộc | `RUNNING`, `COMPLETED` hoặc `FAILED` |
| `company_rows` | integer | bắt buộc, mặc định `0` | Số dòng công ty thô đã đọc |
| `company_upserts` | integer | bắt buộc, mặc định `0` | Số công ty được thêm hoặc sửa |
| `job_rows` | integer | bắt buộc, mặc định `0` | Số dòng tin thô đã đọc |
| `job_upserts` | integer | bắt buộc, mặc định `0` | Số tin được thêm hoặc sửa |
| `placeholder_companies` | integer | bắt buộc, mặc định `0` | Số công ty tạo tạm vì không có trong dữ liệu công ty |
| `error_message` | text |  | Lỗi, nếu thất bại |

### RAG (vector)

Dùng cho tìm kiếm của chatbot.

#### `rag_job_embeddings`

Vector của tin đang tuyển. `rag_historical_job_embeddings` có cùng cấu trúc, chứa tin đã đóng hoặc hết hạn.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `embedding_id` | uuid | PK | Mã vector |
| `embedding` | vector(1536) |  | Vector 1536 chiều |
| `text` | text |  | Đoạn văn bản đã tạo embedding |
| `metadata` | json |  | Thông tin kèm theo (JSON): `title`, `company`, `location`, `slug`, `url`, `status`… |
| `source_type` | varchar(64) |  | `database_job` (đang tuyển) hoặc `historical_job`; `legacy_job` là dữ liệu cũ |
| `source_id` | text |  | Mã tin trong `jobs` |
| `content_hash` | char(64) |  | Mã băm nội dung; không đổi thì không tạo lại embedding |
| `indexed_at` | timestamptz |  | Thời điểm tạo embedding |
| `search_vector` | tsvector | tự sinh | Chỉ mục full-text của PostgreSQL (dự phòng khi BM25 lỗi) |
| `bm25_title` | text | tự sinh | Chức danh lấy từ `metadata`, cho chỉ mục BM25 |
| `bm25_company` | text | tự sinh | Tên công ty lấy từ `metadata`, cho chỉ mục BM25 |

Cặp `(source_type, source_id)` là duy nhất trong mỗi bảng.

#### `rag_hr_embeddings`

Vector kiến thức HR và ATS.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `embedding_id` | uuid | PK | Mã vector |
| `embedding` | vector(1536) |  | Vector 1536 chiều |
| `text` | text |  | Đoạn tài liệu |
| `metadata` | json |  | Thông tin kèm theo (JSON) |
| `source_type` | varchar(64) |  | Loại nguồn (thường trống với dữ liệu mới nạp) |
| `source_id` | text |  | Mã nguồn (thường trống) |
| `content_hash` | char(64) |  | Mã băm nội dung (thường trống) |
| `indexed_at` | timestamptz |  | Thời điểm lập chỉ mục (thường trống) |

#### `rag_index_state`

Trạng thái nạp của từng kho vector.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `store_name` | varchar(64) | PK | Kho: `hr`, `job` hoặc `historical_job` |
| `status` | varchar(24) | bắt buộc | `IMPORTING`, `READY` hoặc `FAILED` |
| `row_count` | bigint | bắt buộc, mặc định `0` | Số vector khi nạp xong |
| `source` | varchar(255) |  | Nguồn đã nạp |
| `updated_at` | timestamptz | bắt buộc, mặc định: lúc tạo | Lần đổi trạng thái gần nhất |

#### `rag_sync_runs`

Nhật ký mỗi lần đồng bộ vector.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã lần chạy |
| `store_name` | varchar(64) | bắt buộc, mặc định `job` | Kho được đồng bộ |
| `started_at` | timestamptz | bắt buộc, mặc định: lúc tạo | Bắt đầu |
| `completed_at` | timestamptz |  | Kết thúc |
| `status` | varchar(24) | bắt buộc | `RUNNING`, `COMPLETED` hoặc `FAILED` |
| `added_count` | integer | bắt buộc, mặc định `0` | Số vector thêm mới |
| `updated_count` | integer | bắt buộc, mặc định `0` | Số vector cập nhật |
| `unchanged_count` | integer | bắt buộc, mặc định `0` | Số tin không đổi |
| `deleted_count` | integer | bắt buộc, mặc định `0` | Số vector xoá |
| `error_message` | text |  | Lỗi, nếu thất bại |

### Bảng có trong schema nhưng code chưa dùng

#### `categories`

Danh mục ngành nghề và chuyên mục bài viết.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã danh mục |
| `name` | varchar(255) | bắt buộc | Tên danh mục |
| `type` | varchar(50) | bắt buộc | `JOB_INDUSTRY` hoặc `BLOG_CATEGORY` |

#### `skills`

Danh mục kỹ năng.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã kỹ năng |
| `name` | varchar(100) | bắt buộc, duy nhất | Tên kỹ năng |

#### `job_skills`

Kỹ năng của tin (ứng dụng đang dùng cột `jobs.skills` thay cho bảng này).

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `job_id` | bigint | → `jobs.id` (xoá theo), PK | Tin tuyển dụng |
| `skill_id` | bigint | → `skills.id` (xoá theo), PK | Kỹ năng |

#### `user_profiles`

Hồ sơ cá nhân.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã hồ sơ |
| `user_id` | bigint | → `users.id` (xoá theo), duy nhất | Tài khoản |
| `full_name` | varchar(255) | bắt buộc | Họ tên |
| `phone` | varchar(20) |  | Số điện thoại |
| `avatar_url` | text |  | Ảnh đại diện |
| `gender` | varchar(20) |  | Giới tính |
| `dob` | date |  | Ngày sinh |
| `address` | text |  | Địa chỉ |
| `bio` | text |  | Giới thiệu |
| `updated_at` | timestamp | mặc định: lúc tạo | Thời điểm sửa |

#### `articles`

Bài cẩm nang. Trang Cẩm nang hiện dùng nội dung tĩnh ở frontend.

| Cột | Kiểu | Ràng buộc | Mô tả |
| :-- | :--- | :-------- | :---- |
| `id` | bigint | PK, tự tăng | Mã bài |
| `author_id` | bigint | → `users.id` | Tác giả |
| `category_id` | bigint | → `categories.id` | Chuyên mục |
| `title` | varchar(255) | bắt buộc | Tiêu đề |
| `slug` | varchar(255) | bắt buộc, duy nhất | Định danh trên URL |
| `thumbnail_url` | text |  | Ảnh bìa |
| `content` | text | bắt buộc | Nội dung |
| `views_count` | integer | mặc định `0` | Lượt xem |
| `is_featured` | boolean | mặc định `false` | Bài nổi bật |
| `created_at` | timestamp | mặc định: lúc tạo | Thời điểm tạo dòng |
| `updated_at` | timestamp | mặc định: lúc tạo | Thời điểm sửa |
| `is_deleted` | boolean | mặc định `false` | Cờ xoá mềm |
