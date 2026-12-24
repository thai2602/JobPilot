# Docker Compose và VPS

Tài liệu này chỉ mô tả ở mức kế hoạch. Cấu hình triển khai thật (tên miền, biến môi trường, proxy, sao lưu) được giữ ngoài repo công khai.

## Docker Compose

`docker-compose.yml` gồm 3 service:

| Service | Vai trò |
| :------ | :------ |
| `db` | ParadeDB (PostgreSQL 15, pgvector, pg_search), dữ liệu nằm trong volume |
| `backend` | API Spring Boot; chờ database sẵn sàng, Flyway tự tạo schema |
| `frontend` | Giao diện Next.js |

Hiện dùng để chạy và thử trên máy. Cần Docker Compose 2.24 trở lên và file biến môi trường tạo từ `.env.example`.

```bash
docker compose up -d --build
```

> `docker compose down -v` sẽ xoá luôn database.

## Kế hoạch triển khai lên VPS

| Giai đoạn | Mục tiêu |
| :-------- | :------- |
| 1. Chuẩn bị | Chọn VPS và tên miền, rà soát bảo mật trước khi mở ra internet |
| 2. Dựng môi trường | Chạy bằng Docker Compose; chỉ web và API ra ngoài, qua HTTPS; database không mở ra ngoài |
| 3. Đưa mã lên | Chuyển mã trực tiếp lên VPS, tách khỏi GitHub |
| 4. Chuyển dữ liệu | Sao lưu database hiện tại và khôi phục trên VPS |
| 5. Vận hành | Sao lưu định kỳ ra ngoài VPS, theo dõi log và dung lượng, có quy trình cập nhật |

Coi là xong khi: truy cập được qua HTTPS, đăng nhập hoạt động, dữ liệu đầy đủ và đã thử khôi phục một bản sao lưu.
