# Ghi chú tiến độ bài thu hoạch

Cập nhật lần cuối: 28/10/2026. File này tóm tắt những gì đã làm, các quyết định đã chốt và việc còn lại, để có thể tiếp tục mà không phải đọc lại toàn bộ cuộc trao đổi.

## 1. Quyết định đã chốt

- **Trọng tâm:** phần Backend. Frontend và cơ sở dữ liệu chỉ giới thiệu sơ lược ở mức bối cảnh.
- **Môn học (cập nhật 01/11/2026):** Đồ án (IE207), lớp IE207.R11.CNVN, học kỳ 1 năm học 2026–2027, giảng viên hướng dẫn ThS. Huỳnh Văn Tín. Tác giả duy nhất: Lê Hoàng Thái (23521416); thông tin các thành viên khác đã xóa khỏi README và tài liệu; báo cáo dùng "tác giả" thay cho "nhóm".
- **Tên đề tài (do tác giả chỉnh ngày 01/11/2026):** *Chuẩn hóa và khai thác dữ liệu tuyển dụng thực tế bằng Hybrid RAG phục vụ tư vấn nghề nghiệp: Ứng dụng trong nền tảng phân tích và tìm kiếm việc làm.*
  - Tên tiếng Anh: *Standardization and Retrieval of Real-World Recruitment Data Using Hybrid RAG for Career Counseling: An Application in a Job Analytics and Search Platform.*
- **Nguồn dữ liệu (28/10/2026):** crawler riêng `github.com/thai2602/vn-it-job-crawler` (bản local ở `C:\WorkSpace\Crawl\JD_IT`), 3 nguồn ITviec, VietnamWorks, CareerViet, ảnh chụp ngày 24/10/2026; bỏ TopCV và Glints (bị Cloudflare chặn, 0 tin). Nạp bằng `data/import_jd_crawler.py`. Crawler chạy tay bằng dòng lệnh, không có lịch; nói "làm mới" nghĩa là chạy lại crawler rồi nạp lại.
- **Hai bài toán của đề tài:** (A) chuẩn hóa dữ liệu tuyển dụng thô thành dữ liệu chuẩn; (B) tư vấn nghề nghiệp có căn cứ bằng Hybrid RAG trên dữ liệu đó.
- **Bố cục 7 chương** (theo gợi ý của giảng viên: giới thiệu tổng quan, bối cảnh và đề tài tương tự, định nghĩa đề tài, nội dung thực hiện, kết quả, phân tích):

| Chương | Nội dung (theo slide của thầy) | File | Trạng thái |
| :--- | :--- | :--- | :---: |
| 1 | Giới thiệu bài toán, định nghĩa bài toán, mục tiêu | `01-bai-toan-va-muc-tieu.md` | Xong |
| 2 | Các nghiên cứu liên quan, câu hỏi nghiên cứu | `02-nghien-cuu-lien-quan.md` | Xong |
| 3 | Phương pháp thực hiện | `03-phuong-phap-thuc-hien.md` | Xong |
| 4 | Dữ liệu và đánh giá | `04-du-lieu-va-danh-gia.md` | Xong (bản nháp) |
| 5 | Kết quả (gồm phân tích và thảo luận) | `05-ket-qua.md` | Xong |
| 6 | Kết luận và hướng phát triển | `06-ket-luan-huong-phat-trien.md` | Xong (bản nháp) |
| 7 | Tài liệu tham khảo | `07-tai-lieu-tham-khao.md` | Xong (16 nguồn) |

Cấu trúc báo cáo được sắp lại ngày 01/11/2026 theo slide "Cấu trúc trình bày" của thầy; trước đó là bố cục 7 chương theo gợi ý cũ. Các mục cũ chuyển sang: định nghĩa đề tài (cũ Chương 3) vào mục 1.4–1.10; nội dung thực hiện (cũ Chương 4) thành Chương 3, riêng phần nguồn dữ liệu và kiểm thử chuyển sang Chương 4; kiểm tra phạm vi đo, thiết lập Ragas và mối đe dọa cũng ở Chương 4; phân tích (cũ Chương 6) gộp vào Chương 5 (mục 5.6–5.12); danh mục tài liệu tham khảo tách thành Chương 7. Các số mục trong những phần dưới đây của ghi chú này vẫn theo cách đánh số cũ.

- **Thay đổi phạm vi (28/10/2026): bỏ chức năng ứng tuyển trực tuyến.** JobPilot không có vai trò nhà tuyển dụng; tin tuyển dụng vẫn được crawl và làm mới định kỳ nhưng chỉ để tham khảo, đối chiếu và làm dữ liệu cho trợ lý AI tư vấn. Đã gỡ module `application` ở Backend (cùng 9 ca kiểm thử liên quan), gỡ các màn hình và nút ứng tuyển ở Frontend, và cập nhật Chương 1, 3, 4, 5 (FR được đánh số lại, còn 21 yêu cầu).

## 2. Tóm tắt từng chương

- **Chương 1:** đặt vấn đề (ba khó khăn: dữ liệu không đồng nhất, tư vấn thiếu căn cứ, công cụ rời rạc), hai câu hỏi nghiên cứu, hướng tiếp cận (xây dựng và áp dụng trong JobPilot), tóm tắt kết quả, bố cục.
- **Chương 2:** khảo sát hai nền tảng (VietnamWorks, ITviec) và các nghiên cứu về gợi ý việc làm, chuẩn hóa chức danh, ảo giác của LLM và RAG, BM25, truy xuất vector, RRF, Ragas; nêu khoảng trống. Có 15 tài liệu tham khảo. Hai nguồn TopCV và LinkedIn đã bị gỡ vì chưa mở được trang gốc để kiểm chứng.
- **Chương 3:** phát biểu hai bài toán, mục tiêu MT1–MT7, phạm vi, tác nhân, 21 yêu cầu chức năng (FR-01 đến FR-21), 14 yêu cầu phi chức năng (NFR-01 đến NFR-14).
- **Chương 4:** kiến trúc, bảo mật JWT, module nghiệp vụ, pipeline chuẩn hóa dữ liệu, đồng bộ RAG, Hybrid RAG (định tuyến, BM25 + vector + RRF có trọng số, reranker), công cụ AI, gợi ý việc làm, kiểm thử và CI.
- **Chương 5:** số liệu sản phẩm, mức đáp ứng yêu cầu, kết quả kiểm thử, ví dụ chuẩn hóa, kết quả Ragas và các điều kiện khi đọc kết quả.

## 3. Số liệu quan trọng (đã kiểm chứng ngày 28/10/2026)

- Backend (sau khi bỏ chức năng ứng tuyển): 107 tệp Java, khoảng 9.400 dòng, 8 controller, 31 endpoint, 9 module, 13 migration Flyway, 3 kho vector.
- `mvn test`: 85 ca chạy, 0 thất bại, 0 lỗi, 0 bỏ qua, 45 giây (16 lớp kiểm thử). Trước khi bỏ ứng tuyển là 94 ca, 17 lớp.
- Ragas (100 câu, tệp kết quả ngày 27/05/2026): Faithfulness 0,8026; Answer Relevancy 0,6295; Context Precision 0,8010; Context Recall 0,8808.
- Dữ liệu cục bộ sau khi nạp (28/10/2026): 3.024 tin chuẩn (1.855 PUBLISHED, 1.117 CLOSED, 52 DRAFT), 1.833 công ty, 1.229 tin có lương đọc được (571/2.027 trong dữ liệu mới); vector 148 (nhân sự) / 1.117 (lịch sử) / 1.855 (đang mở). Trước khi nạp: 997 tin TopCV, 0 đang mở.
- Chạy lại pipeline lần hai: đọc 3.024 tin, 0 bản ghi đổi (chứng minh chạy lặp an toàn).
- Bản sao lưu DB trước khi nạp: `jobpilot_before_import.dump` (11,8 MB) trong thư mục scratchpad của phiên làm việc, có thể bị xóa; chép đi nếu muốn giữ.
- Bộ dữ liệu khởi tạo ban đầu: 3.448 tin, 1.496 công ty, 2.209 kỹ năng (không phải dữ liệu đang vận hành).
- Chạy thử Backend với V13: Flyway áp dụng thành công, các endpoint công khai trả 200, endpoint cần đăng nhập trả 401 khi chưa có token, `/api/applications` trả 404 khi đã đăng nhập.

## 4. Điểm cần nhớ khi chỉnh sửa

- **Streaming SSE là mô phỏng:** Backend tạo trọn câu trả lời rồi mới chia theo dòng, mỗi dòng cách nhau 25 ms. Đã sửa ở Chương 3 và ghi rõ ở Chương 4, 5. Không viết "thời gian thực".
- **Pipeline và đồng bộ RAG mặc định tắt** (`crawler.pipeline.enabled`, `rag.incremental.enabled`, `rag.historical.enabled`). Đã sửa ở Chương 1.
- **Kho nhân sự chỉ dùng truy xuất vector;** chỉ kho tin đang mở và tin lịch sử dùng BM25 + vector + RRF.
- **Công thức RRF:** điểm = Σ w/(k + hạng), k = 60, trọng số vector 1,0, trọng số từ khóa 1,2.
- **Ví dụ chuẩn hóa lương** trong chương lấy từ các ca kiểm thử đơn vị thật, không tự bịa thêm.
- **Quy tắc nguồn:** chỉ dùng nguồn đã kiểm chứng. Các nguồn arXiv, RRF, BM25, trang chủ VietnamWorks, ITviec và tài liệu pgvector, ParadeDB, LangChain4j đã mở trực tiếp.

## 5. Hạn chế và điểm yếu đã phát hiện (dành cho Chương 6)

**Về cách đánh giá:**
1. Bộ 100 câu hỏi Ragas thực chất là kiến thức nhân sự và viết CV (chỉ thấy 2 câu nhắc tới lương hoặc thị trường), nên chưa đo phần Hybrid RAG trên tin tuyển dụng, là trọng tâm của đề tài.
2. Kết quả Ragas có từ 27/05/2026, nằm trong thư mục `evals/` bị `.gitignore`, chưa xác nhận khớp code hiện tại; chỉ một lần chạy, không có phương án đối chứng.
3. Answer Relevancy tập trung hẹp quanh 0,59–0,73 (80/100 câu trong khoảng 0,5–0,8); mới chỉ có giả thuyết, chưa tìm nguyên nhân.
4. Chưa đo hiệu năng, chi phí, độ ổn định; chưa có thử nghiệm với người dùng.

**Về hệ thống:**
5. `/api/chatbot/eval` đang mở cho khách (cả nhóm `/api/chatbot/**` công khai, chỉ chịu rate limit).
6. Bộ nhớ hội thoại và bộ đếm rate limit nằm trong bộ nhớ tiến trình: mất khi khởi động lại, không dùng chung giữa nhiều instance.
7. Điểm lệch mã lỗi: gợi ý việc làm trả 403 khi CV không phải của người gọi, các module khác trả 404.
8. Trọng số RRF, trọng số điểm gợi ý (45/30/15/10) và danh sách từ khóa định tuyến do nhóm đặt tay, chưa tinh chỉnh bằng thực nghiệm.
9. Chuẩn hóa dữ liệu theo luật, chưa tổng quát bằng mô hình học máy; ngành nghề chỉ được chép sang bảng chuẩn, chưa chuẩn hóa.
10. Tìm kiếm trong bảng tin tuyển dụng dùng `LIKE`, chưa dùng BM25 hay ngữ nghĩa.
11. Một số chức năng chưa có kiểm thử tự động: trích xuất CV, đồng bộ embedding, đánh giá CV bằng AI, phần nghiệp vụ `AuthService`, phần nạp dữ liệu của pipeline. (Việc làm đã lưu và `CvService` đã có kiểm thử một phần trong `ApiSecurityWebMvcTest`; bản trước của Chương 5 ghi sót, đã sửa.)
12. Cần vẽ lại `docs/db-erd.png`, hiện vẫn còn bảng `applications`. Migration V13 đã áp dụng thành công trên DB cục bộ ngày 28/10/2026 (bảng có 0 dòng nên không mất dữ liệu); chưa áp dụng trên môi trường triển khai.
13. Dữ liệu mới là ảnh chụp 24/10/2026 và sẽ cũ dần: 1.855 tin đang mở tại 28/10, hạn nộp lần lượt qua đi; không có lịch tự làm mới.
14. Khoảng 72% tin mới không có lương số (thỏa thuận hoặc nhãn kiểu "Cạnh tranh"); lương mới đã đổi sang VND bằng tỷ giá cố định 26.000.
15. `backend/.env` đang bật crawler pipeline, đồng bộ RAG và đồng bộ tin lịch sử khi khởi động, trái với mặc định "tắt" ghi trong tài liệu: chạy Backend bằng `.env` này sẽ gọi API embedding tốn phí và có thể sửa dữ liệu. Cấu hình `backend-safe` trong `.claude/launch.json` tắt các cờ này khi chạy thử.
16. Đã quyết định (28/10/2026): giữ dữ liệu TopCV cũ (997 tin, 841 công ty, 945 vector lịch sử) làm dữ liệu lịch sử, không làm mới nữa. Kho tin lịch sử vì vậy chủ yếu là dữ liệu TopCV; Chương 5 đã ghi rõ.
17. Thứ tự khởi động: đồng bộ tin đang mở chạy trước pipeline chuẩn hóa nên lần đầu báo lỗi "không có tin đang mở"; đồng bộ tin lịch sử chỉ chạy lúc khởi động. Ghi cho Chương 6.
18. Repo crawler ghi rõ dữ liệu chỉ dùng học tập, các trang nguồn cấm bot và không nên phát tán lại; JobPilot hiển thị nội dung JD và đưa vào RAG, nên không nên triển khai công khai với dữ liệu này.
19. Một lần hỏi chatbot thử cho 4 vị trí, 2 trong số đó không thuộc Java: chất lượng truy xuất trên dữ liệu mới chưa được đo.

## 6. Việc còn lại

**Nên làm trước khi nộp (cần bạn bật môi trường):**
- (Đã làm 28/10/2026) Đếm dữ liệu thật trong DB cục bộ và bổ sung vào mục 5.5.2.
- (Đã làm 28/10/2026) Nạp dữ liệu từ `vn-it-job-crawler`, chạy pipeline và đồng bộ RAG.
- (Đã quyết định 28/10/2026) Giữ dữ liệu TopCV cũ làm lịch sử.
- Chạy lại đánh giá Ragas trên phiên bản hiện tại, bổ sung câu hỏi về tin tuyển dụng (cả tin đang mở và lịch sử); nếu được, so sánh với phương án chỉ vector.
- (Đã cập nhật mục 1.4 và Chương 5 theo số liệu 28/10/2026; cập nhật lại nếu chạy lại Ragas hoặc nạp lại dữ liệu.)

**Viết tiếp:**
- (Đã viết bản nháp Chương 7: kết luận, 17 việc phát triển theo ba mức ưu tiên.)
- (Đã viết bản nháp) Chương 6: phân tích kết quả Ragas, so sánh với đề tài tương tự, hạn chế, mối đe dọa đến tính đúng đắn, bài học.
- Chương 7: kết luận và hướng phát triển. Nguyên liệu từ Chương 6: SSE thật, lưu bộ nhớ hội thoại và bộ đếm ngoài tiến trình, khóa `/eval`, thêm câu hỏi về tin tuyển dụng vào bộ Ragas và làm đối chứng (vector, vector + BM25, có và không reranker), chuẩn hóa ngành nghề và khử trùng lặp liên trang, lịch tự làm mới dữ liệu, sửa thứ tự khởi động, thêm kiểm thử cho phần chưa phủ.
- Rà soát toàn bộ: thống nhất thuật ngữ, đánh số hình và bảng, danh mục tài liệu tham khảo chung, trang bìa và mục lục; chuyển sang định dạng nộp (Word hoặc PDF) nếu cần.

## 7. Lưu ý bảo mật

- Script `evals/run_eval.py` chứa một khóa API OpenRouter viết cứng làm giá trị dự phòng. Tệp này và các tệp `.env`, `docs/private/` đều bị git bỏ qua nên chưa lên GitHub. Nếu từng chia sẻ các tệp này ra ngoài, nên thu hồi khóa trên OpenRouter và sửa script đọc khóa từ biến môi trường.
- Không chép khóa API vào tài liệu bài thu hoạch.

## 8. Trạng thái git

Toàn bộ thư mục `docs/bai-thu-hoach/` chưa được commit.
