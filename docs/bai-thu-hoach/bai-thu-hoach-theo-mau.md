# TÓM TẮT

Người tìm việc phải đối mặt với dữ liệu tuyển dụng phân tán, định dạng không đồng nhất (mức lương ghi bằng văn bản tự do, cấp bậc và ngành nghề đặt tên khác nhau), còn các câu trả lời tư vấn nghề nghiệp của mô hình ngôn ngữ lớn thường thiếu căn cứ vào thị trường thực tế. Đồ án giải quyết hai bài toán nối tiếp ở phía Backend của nền tảng JobPilot: **(A)** chuẩn hóa dữ liệu tuyển dụng thô thành dữ liệu chuẩn, và **(B)** tư vấn nghề nghiệp có căn cứ bằng truy xuất tăng cường sinh lai (Hybrid RAG: vector, BM25 và hợp nhất xếp hạng RRF).

Hệ thống được xây dựng bằng Java 21, Spring Boot 4, PostgreSQL/ParadeDB và LangChain4j, gồm 9 module, 31 endpoint, 13 migration và 85 ca kiểm thử đều đạt. Dữ liệu gồm 2.027 tin của ITviec, VietnamWorks và CareerViet (ảnh chụp 24/10/2026) cộng 997 tin TopCV cũ, tổng 3.024 tin, trong đó 1.855 tin đang mở. Pipeline chuẩn hóa chạy lặp an toàn (lượt chạy thứ hai không đổi bản ghi nào). Đánh giá bằng Ragas trên 100 câu hỏi kiến thức nhân sự cho Faithfulness 0,80, Answer Relevancy 0,63, Context Precision 0,80 và Context Recall 0,88; phần truy xuất lai trên tin tuyển dụng chưa được đo. Đồ án chứng minh tính khả thi của một Backend tích hợp từ dữ liệu thô đến câu trả lời có căn cứ, nhưng chưa chứng minh được mức hiệu quả của từng thành phần.

**Từ khóa:** tuyển dụng, chuẩn hóa dữ liệu, Hybrid RAG, BM25, RRF, tư vấn nghề nghiệp, Spring Boot.

# 1. GIỚI THIỆU

## 1.1. Tổng quan bài toán, bối cảnh và lý do chọn đề tài

Bài toán xuất phát từ ba khó khăn mà người tìm việc và nền tảng tuyển dụng thường gặp:

1. **Dữ liệu tuyển dụng không đồng nhất.** Tin tuyển dụng đến từ nhiều nguồn với định dạng khác nhau: lương ghi bằng văn bản tự do ("15–20 triệu", "1.000 USD", "20k", hoặc để trống), cấp bậc và ngành nghề đặt tên không thống nhất, nhiều trường bị thiếu hoặc nhập sai. Dữ liệu ở dạng này khó tìm kiếm chính xác, khó so sánh và không thể thống kê đáng tin cậy.
2. **Tư vấn nghề nghiệp thiếu căn cứ.** Mô hình ngôn ngữ lớn trả lời trôi chảy nhưng không biết thị trường việc làm hiện tại và có thể bịa thông tin [3]. Muốn tư vấn đáng tin, câu trả lời phải dựa trên chính dữ liệu tuyển dụng đã chuẩn hóa.
3. **Công cụ rời rạc.** Người tìm việc phải dùng riêng một trang để tìm tin, một trang xem công ty, một công cụ soạn CV và các diễn đàn để hỏi kinh nghiệm hoặc tham khảo lương.

**JobPilot** là nền tảng gom các nhu cầu này vào một nơi: tìm việc, tra cứu công ty, quản lý và chấm điểm CV, xem thống kê thị trường và trò chuyện với trợ lý AI. Hệ thống gồm ba thành phần: Backend (Spring Boot, Java 21) là **trọng tâm của đồ án**, Frontend (Next.js) và cơ sở dữ liệu (PostgreSQL/ParadeDB) chỉ được nhắc ở mức bối cảnh. Backend được chọn làm trọng tâm vì đây là nơi giải quyết cả hai bài toán: pipeline chuẩn hóa, Hybrid RAG và điều phối mô hình ngôn ngữ đều nằm ở đó.

Tin tuyển dụng trong hệ thống chỉ để người dùng tham khảo, đối chiếu và làm dữ liệu cho việc tư vấn. JobPilot không nhận hồ sơ ứng tuyển và không có vai trò nhà tuyển dụng; chức năng ứng tuyển trực tuyến đã được chủ động gỡ bỏ.

## 1.2. Mục tiêu

**Mục tiêu tổng quát:** thiết kế, hiện thực và đánh giá phần Backend của JobPilot để giải quyết hai bài toán:

- **Bài toán A (chuẩn hóa):** từ các bản ghi tin tuyển dụng và công ty thô trong schema `crawler` (lương, cấp bậc, loại hình, hạn nộp là văn bản tự do, có trường bị trống), tạo bản ghi chuẩn trong schema `public` với khoảng lương kèm tiền tệ, cấp bậc dạng mã và trạng thái tin. Yêu cầu: nạp lặp lại không sinh bản ghi trùng, dữ liệu sai không làm méo thống kê, chạy tự động.
- **Bài toán B (tư vấn có căn cứ):** với câu hỏi của người dùng (kèm ngữ cảnh CV nếu có), tạo câu trả lời dựa trên tập ngữ cảnh truy xuất từ ba kho: kiến thức nhân sự, tin đang mở và tin lịch sử. Yêu cầu: câu trả lời trung thực với ngữ cảnh, đúng trọng tâm câu hỏi, và hệ thống vẫn hoạt động khi dịch vụ phụ ngừng.

**Mục tiêu cụ thể:**

1. Tổ chức Backend theo module với các tầng Controller, Service, Repository tách bạch, DTO và xử lý lỗi tập trung.
2. Xây dựng API nghiệp vụ: xác thực (email/mật khẩu, Google Sign-In), tin tuyển dụng, công ty, CV, việc làm đã lưu.
3. Bảo mật bằng Spring Security và JWT; giới hạn tần suất và kích thước đầu vào cho các endpoint AI.
4. Xây dựng pipeline chuẩn hóa dữ liệu chạy theo lịch (bài toán A).
5. Xây dựng trợ lý AI Hybrid RAG bằng LangChain4j (bài toán B).
6. Cung cấp dịch vụ phân tích: gợi ý việc làm theo CV, trích xuất thông tin từ CV dạng PDF, thống kê lương.
7. Bảo đảm chất lượng: tài liệu API, kiểm thử tự động, đánh giá RAG bằng Ragas, tích hợp liên tục.

**Phạm vi.** Trình bày chi tiết: Backend, pipeline dữ liệu, Hybrid RAG và chatbot, kiểm thử. Chỉ nói sơ lược: Frontend, cơ sở dữ liệu. Ngoài phạm vi: việc thu thập dữ liệu thô (do một crawler riêng thực hiện), huấn luyện hay tinh chỉnh mô hình ngôn ngữ (dùng mô hình có sẵn qua OpenRouter), ứng tuyển trực tuyến và vai trò nhà tuyển dụng.

**Yêu cầu.** Hệ thống có 21 yêu cầu chức năng (tài khoản, tin tuyển dụng và công ty, CV và việc làm đã lưu, trợ lý AI, tác vụ nền) và 14 yêu cầu phi chức năng (bảo mật, kiểm soát chi phí, độ tin cậy, bảo trì, vận hành), được đối chiếu ở mục 4.1. Ký hiệu quyền: K là khách vãng lai được dùng, Đ là bắt buộc đăng nhập, N là tác vụ nền; cột MT là mục tiêu cụ thể mà yêu cầu phục vụ.

**Yêu cầu chức năng**

@@TABLE:01-bai-toan-va-muc-tieu.md|## 1.8.|0@@

**Yêu cầu phi chức năng**

@@TABLE:01-bai-toan-va-muc-tieu.md|## 1.9.|0@@

# 2. NHỮNG NGHIÊN CỨU LIÊN QUAN

## 2.1. Các nền tảng việc làm hiện có

Hai nền tảng được khảo sát từ trang công khai: VietnamWorks (tìm việc theo khu vực và ngành, mẫu CV, tra cứu lương, tư vấn nghề nghiệp) [14] và ITviec (việc làm IT, đánh giá công ty, báo cáo lương, mẫu CV, dịch vụ "AI Match") [15]. Cả hai đã gom nhiều tiện ích, nhưng trang công khai không mô tả cách chuẩn hóa dữ liệu tin thô, cũng không mô tả cách trợ lý hội thoại bảo đảm câu trả lời bám dữ liệu tuyển dụng. Đây là hệ thống thương mại mã đóng nên không so sánh được về hiệu năng.

@@TABLE:02-nghien-cuu-lien-quan.md|## 2.1.|0@@

## 2.2. Các nghiên cứu liên quan

- **Gợi ý việc làm.** De Ruijt và Bhulai [8] khảo sát hệ gợi ý việc làm và nhấn mạnh tính hai chiều của bài toán. Zheng và cộng sự [9] đề xuất GIRL, dùng mô hình ngôn ngữ để sinh mô tả công việc phù hợp với CV. Đồ án có module gợi ý theo CV bằng trùng từ khóa có trọng số, đơn giản và giải thích được, không đặt trọng tâm vào thuật toán đối sánh.
- **Chuẩn hóa dữ liệu tuyển dụng.** JobBERT [10] dùng mô hình học máy để chuẩn hóa chức danh bằng thông tin đồng xuất hiện của kỹ năng, cho văn bản tiếng Anh. Đồ án chọn chuẩn hóa theo luật cho dữ liệu tiếng Việt: đơn giản, kiểm soát được, nhưng kém tổng quát.
- **Ảo giác của mô hình và RAG.** Mô hình sinh văn bản có xu hướng tạo nội dung không có căn cứ [3]. RAG [1] kết hợp bộ sinh với bộ truy xuất từ nguồn ngoài; tổng quan [2] cho thấy cách này giúp giảm ảo giác, cập nhật thông tin và truy vết nguồn.
- **Truy xuất lai.** BM25 [4] khớp từ khóa chính xác; truy xuất vector [5] khớp ngữ nghĩa; Reciprocal Rank Fusion [6] hợp nhất hai danh sách xếp hạng bằng cách cộng 1/(k + hạng) với k = 60.
- **Đánh giá RAG.** Ragas [7] đo chất lượng truy xuất và sinh bằng bốn chỉ số: Faithfulness, Answer Relevancy, Context Precision, Context Recall.

Công nghệ nền: pgvector [11] (vector trong PostgreSQL), ParadeDB/pg_search [12] (BM25 trong PostgreSQL), LangChain4j [13] (RAG, công cụ và tích hợp Spring Boot cho Java).

## 2.3. Khoảng trống và câu hỏi nghiên cứu

Các nghiên cứu gợi ý [8, 9] và chuẩn hóa chức danh [10] giải quyết từng bài toán riêng lẻ; các nền tảng thương mại không công bố cách chuẩn hóa và cách bảo đảm câu trả lời bám dữ liệu; các thành phần Hybrid RAG đã có sẵn [1, 4 đến 6] nhưng việc ghép chúng thành pipeline vận hành được trên dữ liệu tuyển dụng tiếng Việt, kèm đánh giá bằng Ragas, cần được thực hiện và kiểm chứng. Bảng dưới đây đối chiếu đề tài với các hướng đã nêu (cột "Không công bố" nghĩa là không tìm thấy mô tả công khai, không khẳng định nền tảng đó không có chức năng):

@@TABLE:02-nghien-cuu-lien-quan.md|## 2.4.|0@@

Từ đó đồ án đặt hai câu hỏi nghiên cứu:

- **CH1.** Làm thế nào để chuẩn hóa dữ liệu tuyển dụng thô, không đồng nhất, thành dữ liệu chuẩn đủ tin cậy cho tìm kiếm và thống kê?
- **CH2.** Làm thế nào để một trợ lý AI tư vấn nghề nghiệp trả lời dựa trên dữ liệu đó, thay vì chỉ dựa vào kiến thức có sẵn của mô hình?

# 3. NỘI DUNG THỰC HIỆN

## 3.1. Kiến trúc và bảo mật Backend

Backend (107 tệp Java, khoảng 9.400 dòng) tổ chức theo chức năng gồm 9 module: `auth`, `user`, `job`, `company`, `cv`, `savedjob`, `recommendation`, `crawler`, `chatbot`. Mỗi request đi qua bộ lọc bảo mật (JWT), bộ chặn giới hạn tần suất (cho chatbot) rồi tới Controller, Service và Repository; tác vụ nền chạy độc lập để nạp dữ liệu và đồng bộ chỉ mục vector.

- **Xác thực:** JWT ký HS256, hạn 7 ngày, khóa tối thiểu 32 byte (kiểm tra khi khởi động); mật khẩu băm BCrypt; Google Sign-In xác minh ID token (email đã xác minh, đúng `aud`).
- **Phân quyền:** mặc định chặn mọi endpoint, chỉ mở công khai tin tuyển dụng, công ty, chatbot (trừ lịch sử), mẫu CV và tài liệu API. Mã người dùng luôn lấy từ JWT, không tin tham số từ client; truy cập tài nguyên của người khác trả 404 thay vì 403.
- **Giới hạn chi phí:** chatbot giới hạn theo cửa sổ 1 phút và 1 ngày (khách theo IP 10 và 50 lần; người đăng nhập 20 và 300 lần), vượt thì trả 429 kèm `Retry-After`; tin nhắn tối đa 4.000 ký tự, nội dung CV tối đa 20.000 ký tự.
- **Xử lý lỗi tập trung:** mọi ngoại lệ đổi thành phản hồi lỗi thống nhất; lỗi 5xx không lộ chi tiết nội bộ.

Các module và trách nhiệm:

@@TABLE:03-phuong-phap-thuc-hien.md|### 3.1.2.|0@@

Mọi ngoại lệ thoát khỏi Controller được đổi thành một dạng phản hồi lỗi thống nhất:

@@TABLE:03-phuong-phap-thuc-hien.md|### 3.2.5.|0@@

Schema cơ sở dữ liệu được quản lý bằng 13 migration Flyway, gồm các bảng nghiệp vụ, ba bảng vector (nhân sự, tin đang mở, tin lịch sử) và bảng theo dõi đồng bộ.

## 3.2. Dữ liệu

Backend không tự thu thập tin tuyển dụng. Dữ liệu thô do một crawler riêng của tác giả (repo `vn-it-job-crawler` [16]) thu thập từ ITviec (607 tin), VietnamWorks (756) và CareerViet (665) ngày 24/10/2026; TopCV và Glints không có dữ liệu vì bị Cloudflare chặn. Script `data/import_jd_crawler.py` chuyển dữ liệu sang schema `crawler` với các quy ước: mã tin có tiền tố nguồn (ví dụ `itviec:5143`) vì mã của ba trang có thể trùng nhau; lương, kinh nghiệm, địa điểm và hạn nộp lấy từ lớp dữ liệu đã chuẩn hóa của crawler (USD quy đổi tỷ giá cố định 26.000); nhãn cấp bậc gom về bộ nhãn tiếng Việt đang dùng; công ty gộp theo tên bỏ dấu; không sao chép trường `extra` vì VietnamWorks lưu tên người liên hệ HR trong đó. Sau lần nạp, cơ sở dữ liệu có 3.024 tin (kể cả 997 tin TopCV cũ thu thập ngày 29/08/2026, giữ làm dữ liệu lịch sử).

| Đối tượng | Trước khi nạp | Sau khi nạp |
| :--- | :---: | :---: |
| Tin chuẩn | 997 | 3.024 |
| Công ty chuẩn | 933 | 1.833 |
| Tin đang mở (`PUBLISHED`) | 0 | 1.855 |
| Tin đã đóng (`CLOSED`) | 945 | 1.117 |
| Tin có khoảng lương đọc được | 658 | 1.229 |
| Vector: nhân sự / tin đang mở / tin lịch sử | 148 / 52 (cũ) / 945 | 148 / 1.855 / 1.117 |

## 3.3. Pipeline chuẩn hóa dữ liệu (bài toán A)

`CrawlerNormalizationService` đọc dữ liệu thô, chuẩn hóa từng tin rồi nạp theo lô vào `public.jobs` và `public.companies`. Các quy tắc chính:

| Trường | Quy tắc |
| :--- | :--- |
| Lương | Tách số, hiểu dấu phân cách nghìn và thập phân, nhận đơn vị "triệu", "tỷ", "nghìn/k", USD hoặc `$`; lấy số nhỏ nhất và lớn nhất làm khoảng lương |
| Loại hình, cấp bậc | Bỏ dấu, quy về mã (ví dụ `FULL_TIME`, `TRUONG_NHOM`) |
| Địa điểm | Thành phố là phần đầu trước dấu phân cách |
| Trạng thái | `CLOSED` nếu hạn nộp đã qua; `DRAFT` nếu thiếu cả mô tả lẫn yêu cầu; còn lại `PUBLISHED` |
| Slug | Tên không dấu cộng 12 ký tự đầu của SHA-256 trên (nguồn, mã ngoài), ổn định giữa các lần chạy |

Tính an toàn khi chạy lặp được bảo đảm bằng upsert theo khóa (`source`, `external_id`) cùng mã băm nội dung (chỉ cập nhật khi nội dung đổi), cờ chống chạy chồng và bảng theo dõi từng lượt chạy. Pipeline mặc định tắt, khi bật chạy theo `cron` (mặc định mỗi 15 phút). Thống kê lương dùng dữ liệu chuẩn: quy về triệu đồng/tháng, loại giá trị ngoài 1–200 triệu, báo cáo trung vị và tứ phân vị, chỉ công bố nhóm cấp bậc từ 3 tin và nhóm ngành từ 5 tin.

Đồng bộ chỉ mục RAG theo cơ chế tăng dần: so mã băm nội dung để phân loại thêm, cập nhật hay giữ nguyên, chỉ nhúng (embedding) phần thay đổi, xóa vector không còn nguồn, và từ chối chạy khi nguồn rỗng để không xóa nhầm cả kho.

## 3.4. Hybrid RAG và trợ lý AI (bài toán B)

Luồng xử lý một câu hỏi: làm sạch câu hỏi, định tuyến tới kho phù hợp, truy xuất trong từng kho, gộp và khử trùng, rồi mô hình sinh câu trả lời.

@@CODE:03-phuong-phap-thuc-hien.md|### 3.6.1.|0@@

- **Định tuyến:** chấm điểm câu hỏi theo ba tập từ khóa tín hiệu (nhân sự, việc làm, lịch sử) để chọn một hoặc nhiều kho; không tốn lượt gọi mô hình nhưng phụ thuộc danh sách từ khóa viết tay.
- **Truy xuất trong từng kho:** kho nhân sự chỉ dùng vector; kho tin đang mở và tin lịch sử dùng vector kết hợp BM25 (chỉ mục pg_search trên tiêu đề, tên công ty, toàn văn, có dự phòng Full-Text Search của PostgreSQL), hợp nhất bằng RRF có trọng số điểm(d) = Σ w / (60 + hạng), trọng số vector 1,0 và từ khóa 1,2. Reranker tùy chọn tinh chỉnh kết quả; khi ngừng hoạt động hệ thống giữ thứ hạng cũ.
- **Tham số mặc định của từng kho:**

@@TABLE:03-phuong-phap-thuc-hien.md|### 3.6.3.|0@@

- **Sinh câu trả lời:** `AiServices` của LangChain4j với mô hình chat qua OpenRouter (mặc định `google/gemma-3-12b-it`, nhiệt độ 0), bộ nhớ hội thoại 20 tin nhắn theo từng người dùng. Chỉ dẫn hệ thống buộc: kiến thức nghề nghiệp chỉ trả lời khi có trong ngữ cảnh truy xuất; việc làm và công ty chỉ lấy từ công cụ truy vấn cơ sở dữ liệu trực tiếp, cấm bịa; ngữ cảnh tin lịch sử không được trình bày như tin đang tuyển; từ chối câu hỏi ngoài phạm vi.
- **Công cụ cho mô hình:** đọc và cập nhật CV của chính người dùng (mã người dùng lấy từ JWT, không từ prompt) và tra cứu tin đang mở.
- **Giao thức:** phản hồi JSON và luồng SSE (hiện là mô phỏng: tạo trọn câu trả lời rồi chia theo dòng), xem và xóa lịch sử, đánh giá và viết lại CV, và endpoint `/eval` trả thêm ngữ cảnh truy xuất để đánh giá.

## 3.5. Các dịch vụ khác

- **Gợi ý việc làm theo CV:** chấm điểm 0–100 từ bốn thành phần (kỹ năng 45, chức danh 30, hồ sơ tổng thể 15, địa điểm 10), kèm lý do hiển thị; lấy tối đa 250 tin đang mở, giữ tin từ 15 điểm, trả tối đa 20 tin.
@@TABLE:03-phuong-phap-thuc-hien.md|## 3.7.|0@@

Điểm khớp dựa trên trùng từ khóa đã bỏ dấu và loại từ dừng; đây là phương pháp minh bạch, giải thích được, không dùng học máy, và các trọng số do tác giả đặt, chưa hiệu chỉnh bằng dữ liệu phản hồi của người dùng.

- **Trích xuất CV từ PDF:** đọc PDF bằng Apache PDFBox, yêu cầu mô hình trả một khối JSON theo mẫu, tách và đọc thành DTO; lỗi được phân loại thành lỗi người dùng (400) và lỗi hệ thống (500).

## 3.6. Cách đánh giá

- **Kiểm thử tự động:** 16 lớp, 85 ca (bảo mật, xử lý lỗi, truy xuất RAG, chuẩn hóa dữ liệu, thống kê lương, nghiệp vụ), chạy bằng `mvn test`; quy trình CI (GitHub Actions) chạy `mvn verify`.
Các lớp kiểm thử theo nhóm:

@@TABLE:04-du-lieu-va-danh-gia.md|## 4.3.|0@@

- **Chạy thực tế:** áp dụng migration, nạp dữ liệu mới, chạy pipeline và đồng bộ RAG trên cơ sở dữ liệu cục bộ, gọi thử các endpoint và một câu hỏi chatbot.
- **Đánh giá RAG:** bộ 100 câu hỏi có đáp án tham chiếu, gửi tới endpoint `/eval`, chấm bằng Ragas [7] với bốn chỉ số (mô hình chấm `openai/gpt-4o-mini`, embedding `text-embedding-3-small`).
- **Giới hạn của thiết lập:** bộ câu hỏi gần như chỉ về kiến thức nhân sự và viết CV (chỉ tìm thấy 2 câu nhắc đến lương hoặc thị trường), nên không đo được truy xuất lai trên tin tuyển dụng; kết quả có từ 27/05/2026, chỉ một lần chạy, không có phương án đối chứng. Chưa đo hiệu năng, chi phí và chưa thử nghiệm với người dùng.

# 4. KẾT QUẢ

## 4.1. Sản phẩm và mức đáp ứng yêu cầu

Backend gồm 107 tệp Java, 9 module, 31 endpoint ở 8 controller, 13 migration và 3 kho vector. Cả 21 yêu cầu chức năng đều có mã nguồn: 20 yêu cầu hiện thực đủ và 1 yêu cầu (phản hồi luồng SSE) mới ở mức mô phỏng. Phần kiểm thử tự động chưa phủ: trích xuất CV, đồng bộ embedding, đánh giá CV bằng AI, `AuthService` và phần nạp dữ liệu của pipeline. Với 14 yêu cầu phi chức năng, các yêu cầu về bảo mật, giới hạn tần suất và thống kê lương có kiểm thử tự động; các yêu cầu còn lại được kiểm chứng bằng đọc mã hoặc cấu hình.

**Yêu cầu chức năng**

@@TABLE:05-ket-qua.md|### 5.2.1.|0@@

**Yêu cầu phi chức năng**

@@TABLE:05-ket-qua.md|### 5.2.2.|0@@

## 4.2. Kết quả kiểm thử

Lệnh `mvn test` ngày 28/10/2026 cho kết quả 85 ca chạy, 0 thất bại, 0 lỗi, 0 bỏ qua, trong 45 giây. Migration V13 (xóa bảng `applications` sau khi gỡ chức năng ứng tuyển) đã được Flyway áp dụng thành công trên cơ sở dữ liệu cục bộ.

@@TABLE:05-ket-qua.md|## 5.3.|0@@

## 4.3. Kết quả chuẩn hóa dữ liệu

- Ví dụ đã kiểm thử: "10 - 15 triệu" cho 10.000.000 đến 15.000.000 VND; "10000000 - 15000000 triệu" không bị nhân lần nữa; "1,000 - 2,500 USD" cho 1.000 đến 2.500 USD; tin không có mô tả và yêu cầu thành `DRAFT`; tin quá hạn thành `CLOSED`.
- Lượt chuẩn hóa đầu tiên đọc 3.024 tin và cập nhật 2.029 bản ghi; **lượt thứ hai cập nhật 0 bản ghi**, chứng minh tính chạy lặp an toàn.
- Số tin mới có lương đọc được là 571 trên 2.027 (28%), trùng với số mà crawler tự báo cáo ở bước chuẩn hóa của nó.
- Đồng bộ RAG nhúng 1.855 tài liệu trong khoảng 1,5 phút, xóa 52 vector cũ của tin nháp, và thêm 172 tài liệu vào kho tin lịch sử.
- Lần đầu hệ thống có tin đang mở (1.855 tin tại 28/10/2026), nhưng 93% sẽ hết hạn trong 30 ngày tới nếu không nạp lại.

## 4.4. Kết quả đánh giá RAG

| Chỉ số | Trung bình | Trung vị | Số câu bằng 0 |
| :--- | :---: | :---: | :---: |
| Faithfulness | 0,80 | 0,90 | 5 |
| Answer Relevancy | 0,63 | 0,66 | 6 |
| Context Precision | 0,80 | 0,93 | 7 |
| Context Recall | 0,88 | 1,00 | 5 |

Faithfulness đạt tuyệt đối ở 44 trên 100 câu và Context Recall đạt 1,0 ở 79 trên 100 câu. Answer Relevancy tập trung hẹp (phân vị 25–75% là 0,59–0,73, chỉ 9 câu từ 0,8 trở lên); nguyên nhân chưa được kiểm chứng, có thể do chỉ dẫn buộc trả lời ngắn hoặc do cách Ragas ước lượng chỉ số này. Có 13 câu bị điểm 0 ở ít nhất một chỉ số, nhiều khả năng do bước truy xuất không đưa lên được đoạn liên quan.

## 4.5. Phân tích và thảo luận

**Mức đạt mục tiêu.**

@@TABLE:05-ket-qua.md|## 5.6.|0@@

Ba mục tiêu đạt (module hóa, API nghiệp vụ, dịch vụ phân tích); bốn mục tiêu đạt một phần: bảo mật (`/api/chatbot/eval` đang mở cho khách, bộ đếm giới hạn nằm trong bộ nhớ), pipeline (crawler ngoài Backend và chạy tay, ngành nghề chưa chuẩn hóa), Hybrid RAG (SSE mô phỏng, phần truy xuất lai chưa đo) và chất lượng vận hành (chưa xem lịch sử CI).

**Bài toán A.** Cơ chế chạy lặp và quy tắc lương hoạt động tốt, nhưng dữ liệu thật cho thấy các hạn chế: nhãn ngành chưa chuẩn hóa (cùng khái niệm CNTT mang 4 nhãn khác nhau), 31% tin thiếu cấp bậc, 12% tin có lương một cận bị mất ngữ nghĩa (min bằng max), 47 cặp tin trùng liên trang, và 72% tin không có lương số.

Các hạn chế của bài toán A được tổng hợp trong bảng sau:

@@TABLE:05-ket-qua.md|### 5.7.2.|0@@

**Bài toán B.** Trên kho kiến thức nhân sự, câu trả lời bám sát tài liệu truy xuất ở mức khá và truy xuất đủ thông tin trong phần lớn trường hợp. Chưa thể kết luận cho phần tin tuyển dụng vì bộ câu hỏi chưa phủ, không có đối chứng để quy điểm số cho RRF hay reranker, và điểm số là của một lần chạy cũ.

**So với các đề tài tương tự.** Đóng góp thật là một Backend tích hợp chạy được trên dữ liệu thật, với các cơ chế vận hành đã kiểm chứng (chạy lặp, dự phòng, giới hạn chi phí). Đồ án không có đóng góp thuật toán mới và chưa có bằng chứng thực nghiệm rằng thiết kế này tốt hơn phương án khác.

**Kiến trúc và chất lượng kỹ thuật.** Điểm mạnh là phân tầng nhất quán, bảo mật mặc định chặn kèm kiểm thử, cơ chế chịu lỗi (reranker ngừng thì giữ thứ hạng cũ, BM25 lỗi thì chuyển sang Full-Text Search) và chốt chặn chống xóa nhầm kho vector. Các điểm yếu đã xác nhận bằng đọc mã hoặc chạy thật:

@@TABLE:05-ket-qua.md|## 5.10.|0@@

**Dữ liệu và pháp lý.** Dữ liệu chỉ ngành CNTT, tập trung ở Hà Nội và TP. Hồ Chí Minh. Kho tin lịch sử chủ yếu là dữ liệu TopCV nhiều ngành, nên so sánh với kho tin đang mở (toàn CNTT) không cùng loại. Repo crawler ghi rõ dữ liệu chỉ dùng học tập và các trang nguồn hạn chế truy cập tự động; vì vậy dữ liệu phù hợp để trình bày trong môn học nhưng không nên triển khai công khai.

**Bài học.** (1) Đo đúng điều mình tuyên bố: bộ đánh giá phải bám theo tên đề tài. (2) Đối chiếu tài liệu với mã và với thực tế chạy: nhiều khẳng định ban đầu (mặc định tắt, SSE thời gian thực, làm mới định kỳ) sai khi kiểm tra. (3) Chất lượng dữ liệu quyết định chất lượng tư vấn. (4) Đặt mặc định an toàn cho tác vụ tốn phí. (5) Thiết kế chạy lặp an toàn từ đầu.

# 5. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 5.1. Kết luận

- **CH1:** một pipeline theo luật, tách dữ liệu thô khỏi dữ liệu chuẩn, nạp theo khóa và mã băm nội dung, đủ để chuẩn hóa lương và trạng thái tin một cách lặp lại được; chất lượng với ngành nghề, cấp bậc và khử trùng lặp còn hạn chế.
- **CH2:** truy xuất từ các kho riêng, chỉ dẫn hệ thống ép trả lời trong phạm vi ngữ cảnh và công cụ cơ sở dữ liệu, cùng giới hạn chi phí cho kết quả khả quan trên kho kiến thức nhân sự (Faithfulness 0,80, Context Recall 0,88); chưa có số đo cho phần tin tuyển dụng.
- **Đóng góp:** một Backend tích hợp chạy được từ dữ liệu thô đến câu trả lời có căn cứ; các cơ chế vận hành đã kiểm chứng; quy trình nạp dữ liệu tái lập được; và một bản tự đánh giá thẳng thắn về giới hạn của kết quả.

## 5.2. Hướng phát triển

Trên cơ sở kết quả và hạn chế đã nêu, đồ án có thể được phát triển theo các hướng sau:

- **Hoàn thiện việc đánh giá.** Mở rộng bộ câu hỏi kiểm thử sang các câu hỏi về tin tuyển dụng, chạy đánh giá nhiều lần và so sánh các cấu hình truy xuất (chỉ vector, thêm BM25, thêm reranker) để làm rõ đóng góp của từng thành phần và chọn tham số phù hợp.
- **Nâng cao chất lượng dữ liệu.** Chuẩn hóa thêm ngành nghề và cấp bậc, loại bỏ tin trùng giữa các nguồn, xử lý tốt hơn các dạng mức lương không đầy đủ, và làm mới dữ liệu định kỳ để thông tin luôn cập nhật.
- **Cải thiện trợ lý AI.** Trả lời theo luồng thực sự, cải tiến cách định tuyến câu hỏi, và nâng cấp tìm kiếm tin tuyển dụng bằng truy xuất từ khóa và ngữ nghĩa.
- **Tăng độ tin cậy và khả năng mở rộng của hệ thống.** Lưu trạng thái hội thoại ngoài tiến trình để chạy nhiều bản sao, siết chặt phân quyền các chức năng nội bộ, bổ sung kiểm thử cho các phần chưa được phủ và đo hiệu năng, chi phí vận hành.
- **Mở rộng phạm vi.** Thử các mô hình học máy cho chuẩn hóa dữ liệu tiếng Việt, hiệu chỉnh gợi ý việc làm từ phản hồi của người dùng, mở rộng sang nhiều ngành và địa phương với nguồn dữ liệu được phép sử dụng, và thử nghiệm với người dùng thực tế.


# TÀI LIỆU THAM KHẢO

@@REFERENCES@@
