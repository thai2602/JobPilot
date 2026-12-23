# CHƯƠNG 1. GIỚI THIỆU BÀI TOÁN, ĐỊNH NGHĨA BÀI TOÁN VÀ MỤC TIÊU

Chương này giới thiệu bài toán, định nghĩa bài toán và nêu mục tiêu của đề tài. Mục 1.1 đến 1.3 nêu tên đề tài, đặt vấn đề và hướng tiếp cận. Mục 1.4 đến 1.10 định nghĩa bài toán: phát biểu bài toán, mục tiêu, phạm vi, đối tượng sử dụng, yêu cầu chức năng và phi chức năng, công nghệ sử dụng. Mục 1.11 tóm tắt kết quả và mục 1.12 nêu bố cục báo cáo.

## 1.1. Tên đề tài

**Chuẩn hóa và khai thác dữ liệu tuyển dụng thực tế bằng Hybrid RAG phục vụ tư vấn nghề nghiệp: Ứng dụng trong nền tảng phân tích và tìm kiếm việc làm.**

*(Tên tiếng Anh: Standardization and Retrieval of Real-World Recruitment Data Using Hybrid RAG for Career Counseling: An Application in a Job Analytics and Search Platform.)*

Đề tài được thực hiện trong khuôn khổ môn *Đồ án* (IE207), lớp IE207.R11.CNVN, học kỳ 1 năm học 2026–2027, Trường Đại học Công nghệ Thông tin – ĐHQG-HCM, dưới sự hướng dẫn của ThS. Huỳnh Văn Tín.

## 1.2. Đặt vấn đề

Bài toán của đề tài xuất phát từ ba khó khăn mà người tìm việc và nền tảng tuyển dụng thường gặp:

1. **Dữ liệu tuyển dụng không đồng nhất.** Tin tuyển dụng đến từ nhiều nguồn với định dạng khác nhau: mức lương ghi bằng văn bản tự do ("15–20 triệu", "1.000 USD", "20k", hoặc để trống; đơn vị tiền tệ và độ lớn khác nhau giữa các tin), cấp bậc và ngành nghề đặt tên không thống nhất, nhiều trường bị thiếu hoặc nhập sai. Dữ liệu ở dạng này khó tìm kiếm chính xác, khó so sánh và không thể thống kê đáng tin cậy.
2. **Tư vấn nghề nghiệp thiếu căn cứ.** Mô hình ngôn ngữ lớn trả lời trôi chảy nhưng không biết thị trường việc làm hiện tại và có thể bịa thông tin. Muốn tư vấn đáng tin, câu trả lời phải dựa trên chính dữ liệu tuyển dụng đã chuẩn hóa, không chỉ trên kiến thức có sẵn của mô hình.
3. **Công cụ rời rạc.** Người tìm việc phải dùng riêng một trang để tìm tin, một trang xem công ty, một công cụ soạn CV và các diễn đàn để hỏi kinh nghiệm hoặc tham khảo lương, nên các thông tin này không liên kết với nhau.

Từ đó, đề tài tập trung vào hai bài toán nối tiếp, được định nghĩa ở mục 1.4: **(A)** chuẩn hóa dữ liệu tuyển dụng thô thành dữ liệu chuẩn đủ tin cậy cho tìm kiếm và thống kê; **(B)** tư vấn nghề nghiệp bằng một trợ lý AI trả lời dựa trên chính dữ liệu đó thay vì chỉ dựa vào mô hình. Hướng giải quyết là một pipeline chuẩn hóa tự động kết hợp truy xuất tăng cường sinh lai (**Hybrid RAG**): truy xuất ngữ nghĩa cùng truy xuất từ khóa, rồi hợp nhất kết quả. Các câu hỏi nghiên cứu tương ứng được nêu ở mục 2.5.

## 1.3. Hướng tiếp cận: xây dựng và áp dụng trong hệ thống JobPilot

Tác giả hiện thực các giải pháp trên trong **JobPilot**, một nền tảng gom các nhu cầu của người tìm việc vào một nơi: tìm việc, tra cứu công ty, quản lý và chấm điểm CV, xem thống kê thị trường và trò chuyện với trợ lý AI. Tin tuyển dụng được nạp từ một crawler riêng của tác giả (ITviec, VietnamWorks, CareerViet; ảnh chụp ngày 24/10/2026) và làm mới bằng cách chạy lại crawler rồi nạp lại, chỉ để tham khảo, đối chiếu và làm dữ liệu cho việc tư vấn; JobPilot không nhận hồ sơ ứng tuyển và không có vai trò nhà tuyển dụng. Đây là hệ thống thật, chạy được, nên các giải pháp trong báo cáo được trình bày và đánh giá ngay trên chính JobPilot. Hệ thống gồm ba thành phần:

| Thành phần | Vai trò | Mức độ trình bày trong báo cáo |
| :--- | :--- | :--- |
| **Backend** (Spring Boot, Java 21) | Xử lý nghiệp vụ, xác thực và phân quyền, điều phối dữ liệu và dịch vụ AI, cung cấp REST API | **Trọng tâm của đề tài** |
| Frontend (Next.js) | Giao diện người dùng, gọi REST API của Backend | Chỉ giới thiệu sơ lược, xem như bên sử dụng API |
| Cơ sở dữ liệu (PostgreSQL/ParadeDB) | Lưu dữ liệu nghiệp vụ và vector embedding | Chỉ giới thiệu sơ lược ở mức cần để hiểu Backend |

Báo cáo này **tập trung vào Backend**: cách tổ chức mã nguồn, thiết kế API, bảo mật, xử lý nghiệp vụ, pipeline chuẩn hóa dữ liệu và tích hợp AI. Frontend và cơ sở dữ liệu được nhắc đến ở mức tổng quan để người đọc nắm được bối cảnh vận hành của Backend. Mục tiêu và phạm vi cụ thể được định nghĩa ở mục 1.5 và 1.6.

**Lý do tập trung vào Backend:**

- **Backend là nơi giải quyết hai bài toán của đề tài.** Pipeline chuẩn hóa dữ liệu, thuật toán Hybrid RAG và điều phối mô hình ngôn ngữ đều nằm ở Backend. Frontend chủ yếu hiển thị, còn cơ sở dữ liệu chủ yếu lưu trữ.
- **Backend là phần thể hiện rõ nhất kỹ thuật của đồ án.** Đề tài vận dụng Java 21, hệ sinh thái Spring (Boot, Security, Data JPA), quản lý giao dịch, xử lý lỗi, kiểm thử tự động và tích hợp liên tục.
- **Backend có nhiều bài toán kỹ thuật đáng phân tích:** thiết kế API cho nhiều nhóm chức năng, bảo vệ endpoint tốn chi phí như chatbot, xử lý tác vụ chạy nền theo lịch, và xây dựng pipeline RAG kết hợp truy xuất ngữ nghĩa với từ khóa.

## 1.4. Phát biểu bài toán

Đề tài giải quyết hai bài toán nối tiếp nhau: bài toán thứ nhất tạo dữ liệu đáng tin cậy, bài toán thứ hai dùng dữ liệu đó để tư vấn.

### 1.4.1. Bài toán A: chuẩn hóa dữ liệu tuyển dụng

- **Đầu vào:** tập bản ghi tin tuyển dụng và công ty thu thập thô, lưu ở schema `crawler`. Nhiều trường là văn bản tự do, chẳng hạn mức lương ("15–20 triệu", "1.000 USD", "20k"), cấp bậc, loại hình công việc, số năm kinh nghiệm; một số trường để trống.
- **Đầu ra:** bản ghi chuẩn ở schema `public` với các trường có kiểu xác định: khoảng lương (`salary_min`, `salary_max`) kèm đơn vị tiền tệ, loại hình công việc, cấp bậc dạng mã, trạng thái tin.
- **Ràng buộc:**
  - Chạy lặp lại nhiều lần mà không sinh bản ghi trùng (nạp dạng upsert).
  - Dữ liệu thô sai hoặc thiếu không được làm hỏng thống kê: khi thống kê lương, giá trị ngoài khoảng 1–200 triệu đồng/tháng bị xem là nhập sai và loại ra, và nhóm có quá ít mẫu không được công bố.
  - Chạy tự động theo lịch, không cần thao tác thủ công.

### 1.4.2. Bài toán B: tư vấn nghề nghiệp có căn cứ

- **Đầu vào:** câu hỏi *q* của người dùng, tùy chọn kèm ngữ cảnh CV; kho tri thức *D* gồm ba nguồn: kiến thức nhân sự và viết CV, tin tuyển dụng đang mở, tin tuyển dụng lịch sử (đã đóng hoặc hết hạn).
- **Đầu ra:** câu trả lời *a* bằng ngôn ngữ của người dùng (chủ yếu tiếng Việt), sinh từ tập ngữ cảnh *E = Truy xuất(q, D)*, có thể trả về nguyên khối hoặc dưới dạng luồng sự kiện.
- **Yêu cầu chất lượng:** *a* phải trung thực với *E* (không bịa ngoài ngữ cảnh), liên quan trực tiếp đến *q*, và *E* phải chứa đủ thông tin cần để trả lời. Ba yêu cầu này tương ứng với các chỉ số Faithfulness, Answer Relevancy và Context Recall/Precision của Ragas [7] sẽ dùng để đo (mục 4.4 và Chương 5).
- **Cách tính *E*:** định tuyến *q* tới kho phù hợp, lấy ứng viên bằng truy xuất vector và truy xuất từ khóa BM25, hợp nhất bằng Reciprocal Rank Fusion có trọng số [6], sau đó tinh chỉnh bằng reranker (không bắt buộc).

### 1.4.3. Điều kiện và ràng buộc chung

- Dữ liệu thô là đầu vào đã có sẵn; việc thu thập nằm ngoài phạm vi (mục 1.6).
- Mô hình chat và embedding dùng qua dịch vụ ngoài (OpenRouter), nên mỗi lần gọi có chi phí. Hệ thống phải giới hạn tần suất và độ dài đầu vào cho các endpoint AI.
- Dịch vụ phụ (reranker, chỉ mục BM25) có thể không sẵn sàng. Hệ thống phải tiếp tục trả lời bằng kết quả kém tinh chỉnh hơn thay vì lỗi.
- Bí mật cấu hình (mật khẩu cơ sở dữ liệu, khóa JWT, khóa API) không được ghi trong mã nguồn.

## 1.5. Mục tiêu của đề tài

**Mục tiêu tổng quát:** thiết kế, hiện thực và đánh giá phần Backend của JobPilot để giải quyết bài toán A và bài toán B ở trên, đi kèm các API nghiệp vụ cần thiết của nền tảng.

**Mục tiêu cụ thể** (ký hiệu MT, được dùng ở bảng yêu cầu chức năng):

1. **MT1.** Tổ chức Backend theo module chức năng (`auth`, `user`, `job`, `company`, `cv`, `savedjob`, `recommendation`, `crawler`, `chatbot`) với các tầng Controller, Service, Repository tách bạch, dùng DTO và xử lý lỗi tập trung.
2. **MT2.** Xây dựng API nghiệp vụ cho xác thực (email/mật khẩu và Google Sign-In), hồ sơ người dùng, tin tuyển dụng (chỉ để tham khảo), công ty, CV và việc làm đã lưu.
3. **MT3.** Bảo mật Backend bằng Spring Security và JWT; giới hạn tần suất và kích thước đầu vào cho các endpoint AI.
4. **MT4.** Xây dựng pipeline chuẩn hóa dữ liệu chạy theo lịch (bài toán A).
5. **MT5.** Xây dựng trợ lý AI dựa trên Hybrid RAG bằng LangChain4j, hỗ trợ giao thức Server-Sent Events cho phản hồi dạng luồng (bài toán B).
6. **MT6.** Cung cấp các dịch vụ phân tích: gợi ý việc làm dựa trên CV, trích xuất thông tin từ CV dạng PDF, đánh giá và viết lại CV, thống kê mức lương.
7. **MT7.** Bảo đảm chất lượng và khả năng vận hành: tài liệu hóa API bằng OpenAPI/Swagger, kiểm thử đơn vị, đánh giá RAG bằng Ragas và CI trên GitHub Actions.

## 1.6. Phạm vi đề tài

**Trong phạm vi (trình bày chi tiết):**

- Ứng dụng Spring Boot 4 (Java 21): cấu trúc module, phân tầng, DTO, xử lý ngoại lệ, cấu hình theo môi trường.
- Xác thực, phân quyền, rate limit và các biện pháp bảo vệ đầu vào.
- Logic nghiệp vụ của các module job, company, cv, savedjob, recommendation.
- Pipeline crawler → dữ liệu chuẩn → đồng bộ RAG tăng dần, và các tác vụ chạy nền theo lịch.
- Chatbot, hệ thống Hybrid RAG và các công cụ AI phục vụ CV.
- Kiểm thử, đánh giá và CI của Backend.

**Chỉ nói sơ lược (để làm rõ bối cảnh):**

- **Frontend (Next.js):** giới thiệu vai trò và cách gọi API, không trình bày thiết kế giao diện hay cài đặt.
- **Cơ sở dữ liệu (PostgreSQL/ParadeDB):** giới thiệu lược đồ tổng quan (ERD), các extension pgvector, pg_search và việc dùng Flyway để quản lý migration; không đi sâu vào tối ưu schema hay truy vấn.

**Ngoài phạm vi:**

- Việc thu thập dữ liệu thô từ các trang tuyển dụng: do một crawler riêng (repo `vn-it-job-crawler`: ITviec, VietnamWorks, CareerViet) thực hiện bằng dòng lệnh, không chạy theo lịch trong Backend. Backend chỉ xử lý dữ liệu sau khi đã được nạp vào schema `crawler` (qua script `data/import_jd_crawler.py`), được xem là nguồn đầu vào của pipeline.
- Huấn luyện hay tinh chỉnh mô hình ngôn ngữ: hệ thống dùng các mô hình chat và embedding có sẵn qua OpenRouter.
- Ứng tuyển trực tuyến và vai trò nhà tuyển dụng (đăng tin, nhận và duyệt hồ sơ): hệ thống không có các chức năng này. Tin tuyển dụng chỉ để người dùng tham khảo, đối chiếu và làm dữ liệu cho trợ lý AI tư vấn; Backend chỉ phục vụ phía người tìm việc.

## 1.7. Đối tượng sử dụng

| Tác nhân | Mô tả | Quyền truy cập |
| :--- | :--- | :--- |
| **Khách vãng lai** | Người chưa đăng nhập | Xem tin tuyển dụng, công ty, thống kê lương, mẫu CV; dùng chatbot với hạn mức thấp hơn |
| **Ứng viên** | Người đã đăng ký và đăng nhập (JWT) | Toàn bộ chức năng của khách, cộng với quản lý CV, lưu việc làm, gợi ý việc làm, lịch sử chatbot; hạn mức chatbot cao hơn |
| **Ứng dụng Frontend** | Client của REST API, chạy từ các origin được cấu hình CORS | Gọi API thay mặt người dùng |
| **Tác vụ nền (scheduler)** | Tiến trình trong Backend, không do người dùng điều khiển | Chạy pipeline chuẩn hóa và đồng bộ embedding theo lịch |

## 1.8. Yêu cầu chức năng

Ký hiệu quyền: **K** = khách vãng lai được dùng; **Đ** = bắt buộc đăng nhập; **N** = tác vụ nền. Cột MT là mục tiêu ở mục 1.5 mà yêu cầu phục vụ.

| Mã | Yêu cầu | Điểm vào | Quyền | MT |
| :--- | :--- | :--- | :---: | :---: |
| **Tài khoản** | | | | |
| FR-01 | Đăng ký tài khoản bằng email và mật khẩu | `POST /api/auth/register` | K | MT2 |
| FR-02 | Đăng nhập, nhận JWT | `POST /api/auth/login` | K | MT2, MT3 |
| FR-03 | Đăng nhập bằng Google (tắt nếu chưa cấu hình `google.client-id`) | `POST /api/auth/google` | K | MT2 |
| FR-04 | Xem thông tin tài khoản hiện tại | `GET /api/users/me` | Đ | MT2 |
| **Tin tuyển dụng và công ty** | | | | |
| FR-05 | Liệt kê tin tuyển dụng có phân trang, tìm kiếm, lọc | `GET /api/jobs` | K | MT2 |
| FR-06 | Xem chi tiết tin theo mã hoặc theo slug | `GET /api/jobs/{id}`, `/slug/{slug}` | K | MT2 |
| FR-07 | Thống kê mức lương theo cấp bậc và ngành, kèm danh sách tin dùng để tính | `GET /api/jobs/salary-insights`, `/salary-insights/jobs` | K | MT6 |
| FR-08 | Liệt kê công ty có tìm kiếm, lọc, phân trang; thư mục công ty kèm số lượng theo từng nhóm lọc (facet) | `GET /api/companies`, `/directory` | K | MT2 |
| FR-09 | Xem chi tiết công ty theo slug | `GET /api/companies/{slug}` | K | MT2 |
| **CV và việc làm đã lưu** | | | | |
| FR-10 | Tạo, xem, sửa, xóa CV của chính mình; xem mẫu CV | `/api/cvs` (CRUD), `GET /api/cvs/templates` (K) | Đ | MT2 |
| FR-11 | Tải CV dạng PDF lên và trích xuất thông tin có cấu trúc | `POST /api/cvs/extract` | Đ | MT6 |
| FR-12 | Lưu, bỏ lưu và xem danh sách việc làm đã lưu | `/api/saved-jobs` | Đ | MT2 |
| FR-13 | Gợi ý việc làm dựa trên CV và hồ sơ, và cung cấp ngữ cảnh gợi ý cho LLM | `GET /api/recommendations/jobs`, `/context` | Đ | MT6 |
| **Trợ lý AI** | | | | |
| FR-14 | Hỏi đáp tư vấn nghề nghiệp, trả lời dựa trên kho tri thức nhân sự, tin đang mở và tin lịch sử | `POST /api/chatbot/chat` | K | MT5 |
| FR-15 | Trả câu trả lời dưới dạng luồng Server-Sent Events (hiện mô phỏng, xem mục 3.6.5) | `POST /api/chatbot/stream` | K | MT5 |
| FR-16 | Xem và xóa lịch sử hội thoại của chính mình | `GET`, `DELETE /api/chatbot/history` | Đ | MT5 |
| FR-17 | Đánh giá (audit) CV và viết lại CV bằng AI | `POST /api/chatbot/audit`, `/rewrite` | K | MT6 |
| FR-18 | Chạy đánh giá chất lượng RAG | `POST /api/chatbot/eval` | K | MT7 |
| **Tác vụ nền** | | | | |
| FR-19 | Chuẩn hóa dữ liệu thô (lương, loại hình, cấp bậc) và nạp vào bảng chuẩn theo lịch | `CrawlerPipelineService` | N | MT4 |
| FR-20 | Đồng bộ tăng dần embedding cho tin đang mở và tin lịch sử; xóa vector cũ hoặc không hợp lệ | `IncrementalRagSyncService`, `HistoricalJobRagSyncService` | N | MT4, MT5 |
| FR-21 | Truy xuất lai: định tuyến câu hỏi tới kho phù hợp, kết hợp vector và BM25, hợp nhất RRF, tinh chỉnh bằng reranker | `HybridContentRetriever`, `RerankContentRetriever` | N | MT5 |

Ghi chú: chức năng FR-18 hiện chưa giới hạn riêng cho quản trị viên; mục 5.10 sẽ bàn đến điểm này như một hạn chế.

## 1.9. Yêu cầu phi chức năng

Nhóm yêu cầu phi chức năng được sắp theo các nhóm đặc tính chất lượng phần mềm mà tác giả dùng trong tài liệu quy chuẩn nội bộ [docs/engineering-standards.md](../engineering-standards.md). Mỗi yêu cầu nêu cơ chế đã hiện thực trong Backend để Chương 5 kiểm tra.

| Mã | Nhóm | Yêu cầu | Cơ chế hiện thực trong Backend |
| :--- | :--- | :--- | :--- |
| NFR-01 | Bảo mật | Xác thực không lưu phiên | Spring Security chế độ stateless, JWT ký bằng khóa bí mật, thời hạn 7 ngày; mật khẩu băm bằng BCrypt |
| NFR-02 | Bảo mật | Mặc định chặn, chỉ mở những endpoint cần công khai | `anyRequest().authenticated()`; chỉ mở công khai auth, tin tuyển dụng, công ty, chatbot (trừ lịch sử), mẫu CV và tài liệu API; truy cập trái phép trả mã 401 |
| NFR-03 | Bảo mật | Dữ liệu cá nhân chỉ chủ sở hữu được truy cập | Các endpoint CV, việc làm đã lưu, lịch sử chat lọc theo người dùng hiện tại; có kiểm thử riêng cho việc tách bộ nhớ hội thoại giữa người dùng |
| NFR-04 | Bảo mật | Bí mật cấu hình không nằm trong mã nguồn | Khóa JWT, mật khẩu DB, khóa API lấy từ biến môi trường, không có giá trị mặc định; thiếu thì ứng dụng dừng khi khởi động |
| NFR-05 | Bảo mật | Chỉ nhận request từ các origin tin cậy | Cấu hình CORS theo danh sách mẫu origin cho phép (localhost, vercel.app, onrender.com) |
| NFR-06 | Kiểm soát chi phí | Hạn chế lạm dụng endpoint AI | Rate limit: khách theo IP 10 lần/phút và 50 lần/ngày, người dùng đăng nhập 20 lần/phút và 300 lần/ngày (mặc định); vượt hạn mức trả mã 429 kèm `Retry-After`; tin nhắn tối đa 4.000 ký tự, tài liệu tối đa 20.000 ký tự |
| NFR-07 | Độ tin cậy | Chịu lỗi khi dịch vụ phụ ngừng | Reranker có thời gian chờ kết nối 1,5 giây và đọc 2,5 giây, quá hạn thì giữ kết quả truy xuất sẵn có; chỉ mục BM25 không dùng được thì chuyển sang Full-Text Search của PostgreSQL |
| NFR-08 | Độ tin cậy | Pipeline dữ liệu chạy lặp an toàn | Nạp dạng upsert theo khóa (nguồn, mã ngoài) nên chạy lại không sinh bản ghi trùng; trường lương không đọc được thì để trống thay vì làm lỗi cả lượt chạy |
| NFR-09 | Độ chính xác thống kê | Thống kê lương không bị méo bởi dữ liệu sai | Loại giá trị ngoài 1–200 triệu/tháng; chỉ công bố nhóm cấp bậc từ 3 tin và nhóm ngành từ 5 tin trở lên |
| NFR-10 | Bảo trì | Mã dễ đọc, dễ mở rộng, đồng nhất giữa các module | Tổ chức theo chức năng (package by feature), phân tầng Controller–Service–Repository, DTO, xử lý lỗi tập trung bằng `GlobalExceptionHandler` |
| NFR-11 | Bảo trì | Schema có phiên bản, tái lập được | Flyway quản lý 13 migration; Hibernate không tự sửa schema (`ddl-auto=none`) |
| NFR-12 | Khả năng kiểm thử | Logic quan trọng có kiểm thử tự động | 16 lớp kiểm thử: lỗi, bảo mật, rate limit, truy xuất RAG, chuẩn hóa dữ liệu, thống kê lương, gợi ý việc làm |
| NFR-13 | Vận hành | Dựng môi trường nhanh, tài liệu API sẵn | Docker Compose cho cơ sở dữ liệu; Swagger UI và OpenAPI; CI GitHub Actions chạy `mvn verify` mỗi lần đẩy mã |
| NFR-14 | Cấu hình | Tính năng nặng mặc định tắt | Pipeline crawler và đồng bộ RAG tắt khi khởi động, bật bằng biến môi trường để tránh gọi API tốn phí ngoài ý muốn |

**Chưa đặt chỉ tiêu định lượng.** Đề tài chưa đặt ngưỡng cụ thể về thời gian phản hồi hay thông lượng, nên Chương 5 chỉ báo cáo những gì đã đo được và mục 5.10 nêu đây là hạn chế.

## 1.10. Công nghệ sử dụng

| Nhóm | Công nghệ |
| :--- | :--- |
| Ngôn ngữ, framework | Java 21, Spring Boot 4.0.0, Spring Data JPA, Spring Security + JJWT |
| Tích hợp AI | LangChain4j, OpenRouter (mô hình chat và embedding), reranker cục bộ (tùy chọn) |
| Hỗ trợ phát triển | Maven, MapStruct, Lombok, SpringDoc OpenAPI, Flyway, Docker Compose |
| Kiểm thử, vận hành | JUnit, Ragas (đánh giá RAG), GitHub Actions |
| Bối cảnh (nói sơ lược) | PostgreSQL 15/ParadeDB với pgvector và pg_search; Next.js 14 cho Frontend |

Cơ sở lựa chọn công nghệ cho RAG (pgvector, pg_search, LangChain4j) đã nêu ở mục 2.3.

## 1.11. Tóm tắt kết quả

Backend hiện gồm 9 module, **31 endpoint ở 8 controller** (auth, users, jobs, companies, cvs, saved-jobs, recommendations, chatbot), 13 migration và 85 ca kiểm thử đều đạt. Pipeline chuẩn hóa dữ liệu (mặc định tắt, khi bật chạy theo lịch mỗi 15 phút) chạy lặp an toàn và đã xử lý 3.024 tin từ ITviec, VietnamWorks, CareerViet và dữ liệu TopCV cũ, trong đó 1.855 tin đang mở. Trợ lý AI dùng ba kho vector riêng cho kiến thức nhân sự, tin đang mở và tin lịch sử. Đánh giá RAG bằng Ragas trên 100 câu hỏi kiến thức nhân sự cho Faithfulness 0,80; Context Precision 0,80; Context Recall 0,88; Answer Relevancy 0,63, nhưng chưa đo phần truy xuất trên tin tuyển dụng. Kết quả và phân tích được trình bày ở Chương 5, hướng phát triển ở Chương 6.

## 1.12. Bố cục báo cáo

Báo cáo theo cấu trúc bảy phần sau:

- **Chương 1** – Giới thiệu bài toán, định nghĩa bài toán và mục tiêu (chương này).
- **Chương 2** – Các nghiên cứu liên quan và câu hỏi nghiên cứu: nền tảng việc làm hiện có, nghiên cứu về gợi ý việc làm, chuẩn hóa dữ liệu, RAG, truy xuất lai và đánh giá RAG; khoảng trống và các câu hỏi nghiên cứu.
- **Chương 3** – Phương pháp thực hiện: kiến trúc Backend, bảo mật, module nghiệp vụ, pipeline chuẩn hóa dữ liệu, đồng bộ chỉ mục, Hybrid RAG và trợ lý AI, dịch vụ gợi ý việc làm.
- **Chương 4** – Dữ liệu và đánh giá: nguồn và đặc điểm dữ liệu, kiểm thử tự động, thiết lập đánh giá RAG, phạm vi đo và các mối đe dọa đến tính đúng đắn.
- **Chương 5** – Kết quả: sản phẩm, mức đáp ứng yêu cầu, kết quả kiểm thử, chuẩn hóa dữ liệu, đánh giá RAG, kèm phân tích và thảo luận.
- **Chương 6** – Kết luận và hướng phát triển.
- **Chương 7** – Tài liệu tham khảo.
