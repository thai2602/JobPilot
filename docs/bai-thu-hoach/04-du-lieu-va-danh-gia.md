# CHƯƠNG 4. DỮ LIỆU VÀ ĐÁNH GIÁ

Chương này mô tả dữ liệu dùng trong đề tài và cách đánh giá hệ thống. Mục 4.1 và 4.2 trình bày nguồn và đặc điểm của dữ liệu. Mục 4.3 mô tả kiểm thử tự động. Mục 4.4 mô tả thiết lập đánh giá chất lượng RAG. Mục 4.5 nêu phạm vi các loại bằng chứng và những gì chưa đo. Mục 4.6 phân tích các mối đe dọa đến tính đúng đắn của kết luận. Kết quả đo được trình bày ở Chương 5.

## 4.1. Nguồn dữ liệu

Backend không tự thu thập tin tuyển dụng. Dữ liệu thô do crawler riêng của tác giả (repo `vn-it-job-crawler`) thu thập từ ITviec, VietnamWorks và CareerViet, mỗi lần chạy cho ra một ảnh chụp các tin đang tuyển. Script `data/import_jd_crawler.py` chuyển ảnh chụp đó thành câu lệnh SQL ghi vào `crawler.companies` và `crawler.jobs`, theo các quy ước sau:

- Mã tin được đặt tiền tố nguồn (ví dụ `itviec:5143`) vì mã của ba trang có thể trùng nhau.
- Lương, kinh nghiệm, địa điểm và hạn nộp lấy từ lớp dữ liệu đã chuẩn hóa của crawler (lương đã đổi sang VND/tháng, USD nhân 26.000), rồi ghi dưới dạng chuỗi mà `parseSalary` đọc được.
- Nhãn cấp bậc của ba trang được gom về bộ nhãn tiếng Việt mà dữ liệu cũ và thống kê lương đang dùng (ví dụ "Trưởng phòng" thành "Trưởng/Phó phòng"); tin không có cấp bậc để trống.
- Công ty được gộp theo tên đã bỏ dấu, chọn bản ghi nhiều thông tin nhất.
- Không sao chép trường `extra` của crawler vì VietnamWorks lưu tên người liên hệ HR trong đó.

Crawler chạy bằng dòng lệnh khi cần, không có lịch chạy trong Backend; vì vậy dữ liệu chỉ mới bằng lần nạp gần nhất.

**Lần nạp ngày 28/10/2026.** Ngày 28/10/2026 tác giả nạp vào JobPilot bộ dữ liệu của repo `vn-it-job-crawler` (crawler riêng của tác giả, thu thập ngày 24/10/2026): 2.028 tin từ ITviec (607), VietnamWorks (756) và CareerViet (665). Hai nguồn TopCV và Glints không có dữ liệu vì bị Cloudflare chặn. Script `data/import_jd_crawler.py` chuyển bộ này sang schema `crawler` (bỏ trường `extra` vì có tên người liên hệ HR), sau đó Backend chạy pipeline chuẩn hóa và đồng bộ RAG như thường lệ. Một tin bị bỏ qua vì thiếu tên công ty hoặc tiêu đề, nên nạp 2.027 tin.

**Dữ liệu cũ.** Trước lần nạp này, cơ sở dữ liệu chỉ có 997 tin và 841 công ty thu thập từ TopCV ngày 29/08/2026. Phần này được giữ làm dữ liệu lịch sử, không còn được làm mới. Ngoài ra, thư mục `data/processed` chứa bộ dữ liệu khởi tạo giai đoạn đầu (3.448 tin, 1.496 công ty, 2.209 kỹ năng), không phải dữ liệu hiện hành nên không dùng để đánh giá.

## 4.2. Quy mô và đặc điểm dữ liệu

Số liệu dưới đây lấy từ cơ sở dữ liệu cục bộ (mục 4.5); cột "Trước" là trạng thái sáng 28/10/2026, cột "Sau" là sau khi nạp và chạy pipeline.

| Đối tượng | Trước | Sau |
| :--- | :---: | :---: |
| Tin tuyển dụng thô (`crawler.jobs`) | 997 | 3.024 |
| Công ty thô (`crawler.companies`) | 841 | 1.741 |
| Tin chuẩn (`public.jobs`) | 997 | 3.024 |
| Công ty chuẩn (`public.companies`) | 933 | 1.833 |
| Tin `PUBLISHED` (đang mở) | 0 | 1.855 |
| Tin `CLOSED` | 945 | 1.117 |
| Tin `DRAFT` | 52 | 52 |
| Tin có khoảng lương đọc được | 658 | 1.229 |
| Vector kho tin đang mở | 52 (cũ) | 1.855 |
| Vector kho tin lịch sử | 945 | 1.117 |
| Vector kho nhân sự | 148 | 148 |

Phân bố 2.027 tin mới theo nguồn: ITviec 606 (555 đang mở, 51 đã đóng), VietnamWorks 756 (697 và 59), CareerViet 665 (603 và 62). Còn lại là dữ liệu TopCV cũ: 997 tin (945 `CLOSED`, 52 `DRAFT`) và 841 công ty, được giữ nguyên làm dữ liệu lịch sử.

### 4.2.1. Độ phủ và độ mới của dữ liệu

- **Chỉ ngành CNTT, hai thành phố lớn.** Dữ liệu mới toàn tin CNTT, tập trung ở Hà Nội và TP. Hồ Chí Minh (trong crawler: 1.016 và 839 trên 2.028 tin). Lời tư vấn về thị trường vì vậy không đại diện cho các ngành khác hay các địa phương khác.
- **Kho tin đang mở và kho tin lịch sử không cùng miền dữ liệu.** Kho tin đang mở chỉ có tin CNTT mới, còn kho tin lịch sử có 945 trên 1.117 vector là tin TopCV cũ thuộc nhiều ngành (25 nhãn ngành khác nhau, ví dụ thiết kế, xây dựng, bất động sản, giáo dục). So sánh "đang mở với lịch sử" vì vậy không phải so sánh cùng loại; phân tích xu hướng dựa trên hai kho này sẽ sai lệch nếu không lưu ý.
- **Ảnh chụp sẽ cũ nhanh.** Trong 1.855 tin đang mở, 456 tin hết hạn trong 7 ngày tới, 856 tin trong 14 ngày và 1.729 tin (93%) trong 30 ngày. Nếu không nạp lại, "tin đang mở" sẽ gần như về 0 trong khoảng một tháng, và crawler không có lịch tự chạy.
- **Không dùng được cho xu hướng dài hạn.** Dữ liệu mới trải trên vài tuần; chất lượng của chức năng "phân tích xu hướng" trên kho lịch sử chủ yếu dựa vào dữ liệu TopCV của một lần thu thập.

## 4.3. Kiểm thử tự động và tích hợp liên tục

Backend có 16 lớp kiểm thử, gồm kiểm thử đơn vị và kiểm thử lớp web (`WebMvcTest`):

| Nhóm | Nội dung kiểm thử |
| :--- | :--- |
| Bảo mật | Quy tắc truy cập các endpoint (`ApiSecurityWebMvcTest`); cô lập bộ nhớ hội thoại giữa người dùng (`ChatbotMemoryIsolationWebMvcTest`); giới hạn tần suất (`ChatbotRateLimitWebMvcTest`) |
| Xử lý lỗi | `GlobalExceptionHandlerTest` |
| RAG | Truy xuất lai (`HybridContentRetrieverTest`), định tuyến (`ContextAwareContentRetrieverTest`), BM25 và dự phòng FTS (`PostgresFullTextContentRetrieverTest`), reranker và cơ chế dự phòng (`RerankContentRetrieverTest`) |
| Dữ liệu | Chuẩn hóa dữ liệu (`CrawlerNormalizationServiceTest`), thống kê lương (`SalaryInsightsServiceTest`) |
| Nghiệp vụ | Tin tuyển dụng (kể cả cờ hết hạn), công ty và bộ lọc, công cụ CV cho AI, chấm điểm gợi ý, tuần tự hóa JSON người dùng |

Quy trình tích hợp liên tục (GitHub Actions) chạy `mvn verify` cho Backend trên Java 21 (Temurin) mỗi lần đẩy mã hoặc tạo pull request, song song với kiểm tra kiểu và biên dịch Frontend. Tài liệu API sinh tự động qua SpringDoc tại `/swagger-ui.html`, và cơ sở dữ liệu dựng bằng Docker Compose cho môi trường phát triển.

## 4.4. Thiết lập đánh giá chất lượng RAG

### 4.4.1. Bộ câu hỏi, chỉ số và mô hình chấm điểm

- **Bộ câu hỏi:** 100 câu hỏi kèm đáp án tham chiếu (`ground_truth`) viết tay, lưu trong `evals/testset.json`.
- **Quy trình:** script `run_eval.py` gửi từng câu hỏi tới endpoint `POST /api/chatbot/eval` của Backend (mục 3.6.5), nhận về câu trả lời và các đoạn ngữ cảnh đã truy xuất, rồi chấm điểm bằng Ragas [7].
- **Bốn chỉ số:** Faithfulness (câu trả lời có trung thực với ngữ cảnh), Answer Relevancy (câu trả lời có đúng trọng tâm câu hỏi), Context Precision (đoạn hữu ích có xếp lên đầu), Context Recall (ngữ cảnh có đủ thông tin theo đáp án tham chiếu). Thang 0 đến 1, càng cao càng tốt.
- **Mô hình chấm điểm:** `openai/gpt-4o-mini` (nhiệt độ 0) và mô hình embedding `openai/text-embedding-3-small`, cùng qua OpenRouter. Phiên bản thư viện Ragas không được ghim (`ragas>=0.1.0`).

### 4.4.2. Giới hạn của thiết lập đánh giá

1. **Phạm vi bộ câu hỏi.** Theo tìm kiếm từ khóa và đọc thử 8 câu chọn ngẫu nhiên, bộ 100 câu gần như hoàn toàn là câu hỏi kiến thức nhân sự và viết CV (chuẩn ATS, red flag trong CV, cách viết mô tả kinh nghiệm, kiểm tra người tham chiếu...). Chỉ tìm thấy 2 câu có nhắc đến thị trường hoặc lương và cả hai vẫn là câu hỏi kiến thức chung. Vì vậy kết quả này **đo chủ yếu chất lượng trả lời trên kho tri thức nhân sự**, chưa đo trực tiếp hai thành phần là trọng tâm của đề tài: truy xuất lai (BM25 + vector + RRF) trên tin tuyển dụng, và việc trả lời dựa trên tin tuyển dụng đang mở hoặc lịch sử. Theo mục 3.6.3, kho nhân sự chỉ dùng truy xuất vector, nên kết quả không phản ánh tác dụng của RRF.
2. **Thời điểm đo.** Tệp kết quả được ghi ngày 27/05/2026, không nằm trong lịch sử git (thư mục `evals` bị bỏ qua bởi `.gitignore`), và tác giả chưa xác nhận được cấu hình hệ thống lúc đó có trùng với mã nguồn hiện tại hay không. Con số trong báo cáo vì vậy là kết quả của **một lần chạy trước đây**, không phải của phiên bản hiện tại.
3. **Chỉ một lần chạy.** Chỉ có một bộ kết quả, nên chưa có thông tin về độ ổn định giữa các lần chạy. Mô hình chấm điểm cũng là một mô hình ngôn ngữ nên bản thân điểm có thể dao động.
4. **Không có đối chứng.** Chưa có lần chạy nào so sánh hệ thống với phương án đối chứng (ví dụ chỉ vector, hoặc không dùng RAG), nên chưa thể nói thành phần nào đóng góp bao nhiêu vào điểm số.

## 4.5. Phạm vi ghi nhận bằng chứng và những gì chưa đo

Có bốn loại bằng chứng, với độ tin cậy khác nhau:

| Loại bằng chứng | Nguồn | Thời điểm | Ghi chú |
| :--- | :--- | :--- | :--- |
| Quan sát sản phẩm | Đếm trực tiếp trên mã nguồn Backend | 28/10/2026 | Số tệp, số dòng, số endpoint, số migration |
| Kiểm thử tự động | Chạy `mvn test` trong thư mục `backend` | 28/10/2026 | Kết quả chạy lại, không lấy từ báo cáo cũ |
| Đánh giá RAG | Tệp kết quả của script Ragas trong `evals/results` | Tệp ghi ngày 27/05/2026 | Không do lần chạy này tạo ra; xem 5.6.3 |
| Dữ liệu trực tiếp | Truy vấn chỉ đọc vào cơ sở dữ liệu PostgreSQL chạy bằng Docker trên máy phát triển | 28/10/2026 | Số liệu của bản sao cục bộ, không phải môi trường triển khai |
| Chạy thực tế Backend | Khởi động Backend với DB cục bộ, áp dụng migration V13, nạp dữ liệu mới, chạy pipeline và đồng bộ RAG | 28/10/2026 | Có gọi API embedding thật (khoảng 2.000 tài liệu) và một lần gọi chatbot |
| Dữ liệu khởi tạo | Các tệp CSV đã làm sạch trong `data/processed` | Tệp ghi ngày 01/06/2026 | Bộ dữ liệu ban đầu, không phải dữ liệu thu thập hiện tại |

**Những gì chưa đo trong lần này:**

- **Môi trường triển khai:** số liệu dữ liệu ở mục 4.2 lấy từ cơ sở dữ liệu cục bộ, chưa đối chiếu với môi trường chạy thật.
- **Hiệu năng:** chưa đo thời gian phản hồi, thông lượng hay chi phí gọi mô hình, vì mục 1.9 chưa đặt chỉ tiêu định lượng.
- **Kiểm thử đầu-cuối:** pipeline chuẩn hóa và đồng bộ RAG đã chạy thật sau khi nạp dữ liệu mới (mục 4.2), kèm một câu hỏi thử qua chatbot; chưa có kịch bản kiểm thử đầu-cuối nào được lặp lại hoặc tự động hóa, và chưa đo chất lượng trả lời trên dữ liệu mới.
- **Phản hồi người dùng:** chưa có khảo sát hay thử nghiệm với người dùng thật.
- **CI trên GitHub:** chưa xem lịch sử chạy của quy trình CI; chỉ chạy `mvn test` ở máy cục bộ (CI chạy `mvn verify`).

## 4.6. Mối đe dọa đến tính đúng đắn của kết luận

| Loại | Mối đe dọa | Cách xử lý trong báo cáo |
| :--- | :--- | :--- |
| Nội tại | Điểm Ragas do một mô hình ngôn ngữ chấm, một lần chạy, không đo dao động | Nêu rõ, không dùng để so sánh tinh |
| Nội tại | Không có đối chứng nên không quy được điểm số cho thành phần nào | Không kết luận về hiệu quả của RRF hay reranker |
| Cấu trúc | Bộ câu hỏi gần như chỉ về kiến thức nhân sự | Giới hạn phát biểu kết luận ở phần nhân sự |
| Cấu trúc | Hai đợt dữ liệu (TopCV cũ và ba nguồn mới) khác miền, khác thời điểm | Nêu ở mục 4.2.1 |
| Bên ngoài | Chỉ một dữ liệu, một ngành, một bộ câu hỏi | Không khái quát hóa sang thị trường việc làm nói chung |
| Cài đặt | Số liệu đo trên một máy phát triển, chưa đo hiệu năng và chi phí | Không đưa ra tuyên bố về hiệu năng |

## 4.7. Tóm tắt chương

Dữ liệu gồm 2.027 tin mới từ ITviec, VietnamWorks và CareerViet (ảnh chụp 24/10/2026) cùng 997 tin TopCV cũ giữ làm dữ liệu lịch sử, tổng 3.024 tin trong cơ sở dữ liệu cục bộ. Hệ thống được đánh giá bằng 85 ca kiểm thử tự động và bộ 100 câu hỏi Ragas, trong đó bộ câu hỏi thiên về kiến thức nhân sự, chỉ chạy một lần và có từ trước lần nạp dữ liệu mới. Các giới hạn này được tính đến khi đọc kết quả ở Chương 5.
