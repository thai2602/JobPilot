# Chạy JobPilot bằng Docker Compose

`docker-compose.yml` gồm 3 service:

| Service | Nội dung | Địa chỉ mặc định |
| :------ | :------- | :--------------- |
| `db` | ParadeDB (PostgreSQL 15, pgvector, pg_search) | `127.0.0.1:5432` |
| `backend` | Spring Boot, build từ `backend/Dockerfile` | <http://localhost:8080> |
| `frontend` | Next.js, build từ `frontend/Dockerfile` | <http://localhost:3000> |

Flyway tự tạo schema khi backend khởi động.

## 1. Chuẩn bị

Cần Docker và Docker Compose **2.24 trở lên** (`docker compose version`). Không cần cài Java hay Node.

Backend đọc `backend/.env`, sau đó `.env` ở thư mục gốc (giá trị ở file gốc được ưu tiên).
Nếu bạn đã có `backend/.env` thì dùng luôn được. Nếu chưa có:

```bash
cp .env.example .env
```

Tối thiểu phải điền:

| Biến | Ghi chú |
| :--- | :------ |
| `JWT_SECRET_KEY` | Ít nhất 32 ký tự, tạo bằng `openssl rand -base64 48` |
| `OPENAI_API_KEY` | API key OpenRouter |
| `POSTGRES_PASSWORD` | Mặc định `123456`, **bắt buộc đổi khi lên VPS** |

Các biến `POSTGRES_*`, `NEXT_PUBLIC_*`, `BIND_ADDRESS`, `BACKEND_PORT`, `FRONTEND_PORT` **chỉ đọc từ `.env` ở thư mục gốc**,
không đọc từ `backend/.env` hay `frontend/.env`. Muốn đăng nhập Google thì đặt `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
(frontend) và `GOOGLE_CLIENT_ID` (backend).

Trong compose, địa chỉ database (`SPRING_DATASOURCE_*`, `PGVECTOR_HOST`...) được tự ghi đè để trỏ tới service `db`,
nên không cần sửa các dòng `localhost` trong file `.env`.

## 2. Chạy

```bash
docker compose up -d --build
```

Xem trạng thái và log:

```bash
docker compose ps
docker compose logs -f backend
```

Dừng (giữ nguyên dữ liệu):

```bash
docker compose down
```

> `docker compose down -v` sẽ **xoá luôn database**.

### Chỉ chạy database (khi lập trình)

```bash
docker compose up -d db
```

Sau đó chạy `mvn spring-boot:run` và `npm run dev` như trong [README.md](README.md).
Không chạy đồng thời với service `backend`/`frontend` vì trùng cổng 8080 và 3000.

## 3. Cập nhật sau khi sửa code

```bash
docker compose up -d --build backend frontend
```

`NEXT_PUBLIC_*` được nhúng vào frontend **lúc build**, nên đổi giá trị thì phải build lại.

## 4. Deploy lên VPS

Cấu hình mặc định chỉ mở cổng cho chính máy đó (`127.0.0.1`). Trên VPS, đặt một reverse proxy
có HTTPS ở phía trước. Đăng nhập Google yêu cầu HTTPS.

Ví dụ dùng [Caddy](https://caddyserver.com/) cài trên VPS (tự cấp chứng chỉ), với 2 bản ghi DNS trỏ về VPS.

`/etc/caddy/Caddyfile`:

```text
jobpilot.example.com {
    reverse_proxy 127.0.0.1:3000
}

api.jobpilot.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

`.env` ở thư mục gốc:

```dotenv
POSTGRES_PASSWORD=<mật khẩu mạnh>
NEXT_PUBLIC_API_URL=https://api.jobpilot.example.com
CORS_ALLOWED_ORIGINS=https://jobpilot.example.com
# Lấy IP thật của người dùng từ proxy. Bắt buộc: thiếu dòng này thì mọi người dùng chung
# một hạn mức đăng nhập và chatbot.
SERVER_FORWARD_HEADERS_STRATEGY=native
```

Rồi `docker compose up -d --build`.

Lưu ý:

- `POSTGRES_PASSWORD` chỉ có tác dụng khi volume được tạo lần đầu. Đổi sau đó phải dùng `ALTER USER` trong database.
- Không đặt `BIND_ADDRESS=0.0.0.0` trên VPS công khai: Docker mở cổng bỏ qua luật của `ufw`.
- Build frontend và backend trên VPS tốn RAM, nên có ít nhất 4 GB hoặc thêm swap.

## 5. Sao lưu và khôi phục

Sao lưu (tên user/database theo mặc định):

```bash
docker compose exec -T db pg_dump -U postgres -Fc -f /tmp/jobpilot.dump jobpilot
docker compose cp db:/tmp/jobpilot.dump ./jobpilot.dump
```

Khôi phục (ghi đè dữ liệu hiện có):

```bash
docker compose stop backend
docker compose cp ./jobpilot.dump db:/tmp/jobpilot.dump
docker compose exec -T db pg_restore -U postgres -d jobpilot --clean --if-exists /tmp/jobpilot.dump
docker compose start backend
```

Nên chạy sao lưu định kỳ (cron) và chép file ra ngoài VPS.

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
| :--------- | :--------- |
| `backend` khởi động lại liên tục | Xem `docker compose logs backend`; thường do thiếu `JWT_SECRET_KEY` hoặc `OPENAI_API_KEY` |
| `password authentication failed` | Volume cũ được tạo với mật khẩu khác; đặt `POSTGRES_PASSWORD` đúng mật khẩu cũ |
| `port is already allocated` | Đổi `POSTGRES_PORT`, `BACKEND_PORT` hoặc `FRONTEND_PORT` trong `.env` |
| Trình duyệt báo lỗi CORS | Thêm đúng domain frontend vào `CORS_ALLOWED_ORIGINS` rồi chạy `docker compose up -d backend` |

Reranker là tuỳ chọn; backend mặc định gọi `http://host.docker.internal:8000/rerank` (đổi bằng `DOCKER_RERANKER_URL`).
Không có reranker thì tìm kiếm vẫn hoạt động.
