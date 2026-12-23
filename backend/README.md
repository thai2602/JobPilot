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
