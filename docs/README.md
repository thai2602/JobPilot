# Tài liệu JobPilot

| Vị trí | Nội dung |
| --- | --- |
| [README.vi.md](README.vi.md) | README bản tiếng Việt |
| [engineering-standards.md](engineering-standards.md) | Tiêu chuẩn kỹ thuật dùng để đánh giá hệ thống |
| [db-erd.png](db-erd.png) | Sơ đồ ERD cơ sở dữ liệu |
| [diagrams/](diagrams) | Sơ đồ draw.io: kiến trúc, API, crawler, RAG, trích xuất CV, thống kê lương |
| [bai-thu-hoach/](bai-thu-hoach) | Bài thu hoạch: các chương Markdown và script tạo file `.docx` |
| `private/` | Tài liệu nội bộ, **không đưa lên git** |

## Trong `private/`

Thư mục này bị `.gitignore` bỏ qua vì có khóa API, file `.env` và dữ liệu lớn. Không dùng `git add -f` với nó.

| Vị trí | Nội dung |
| --- | --- |
| `rag/` | Pipeline RAG, pgvector/BM25, đồng bộ tăng dần, gợi ý việc làm, báo cáo và đánh giá RAG |
| `crawler/` | Pipeline crawler sang bảng chuẩn, kế hoạch crawler worker |
| `frontend/` | Đối chiếu API frontend và các tính năng tài khoản |
| `deploy/` | Hướng dẫn deploy Render/Vercel và file biến môi trường |
| `archive/` | README và mô tả dự án bản cũ |
| `rag-data/` | Dữ liệu RAG gốc, đã xử lý và embedding (khoảng 110 MB) |
| `note.txt` | Ghi chú việc cần làm |
