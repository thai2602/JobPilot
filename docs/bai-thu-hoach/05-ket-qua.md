# CHƯƠNG 5. KẾT QUẢ

Chương này báo cáo kết quả đạt được và phân tích. Mục 5.1 đến 5.5 trình bày kết quả đo được: sản phẩm, mức đáp ứng yêu cầu, kiểm thử, chuẩn hóa dữ liệu và đánh giá RAG. Mục 5.6 đến 5.12 phân tích và thảo luận kết quả, đối chiếu với các câu hỏi nghiên cứu (mục 2.5) và các đề tài tương tự (Chương 2). Mục 5.13 tóm tắt chương. Dữ liệu và cách đo được mô tả ở Chương 4.

## 5.1. Tổng quan sản phẩm

| Chỉ số | Giá trị | Cách xác định |
| :--- | :---: | :--- |
| Tệp Java của Backend (mã chính) | 107 | Đếm tệp trong `src/main/java` |
| Số dòng mã Java (mã chính) | khoảng 9.400 | Tổng số dòng các tệp trên |
| Controller / endpoint REST | 8 / 31 | Đếm các khai báo ánh xạ trong Controller |
| Module chức năng | 9 | `auth`, `user`, `job`, `company`, `cv`, `savedjob`, `recommendation`, `crawler`, `chatbot` |
| Migration Flyway | 13 | V1 đến V13 trong `db/migration` (V13 xóa bảng `applications`, đã áp dụng thành công trên DB cục bộ ngày 28/10/2026) |
| Kho vector cho RAG | 3 | Nhân sự, tin đang mở, tin lịch sử |
| Lớp kiểm thử / ca kiểm thử | 16 / 85 | Kết quả chạy `mvn test` (mục 5.3) |
| Bộ câu hỏi đánh giá RAG | 100 | `evals/testset.json` |

## 5.2. Mức đáp ứng các yêu cầu

### 5.2.1. Yêu cầu chức năng

Cột "Hiện thực" cho biết chức năng đã có trong mã nguồn hay chưa. Cột "Kiểm chứng" cho biết bằng chứng hiện có; "tự động" nghĩa là có lớp kiểm thử (số ca trong ngoặc) chạy qua ở mục 5.3, còn "chưa có" nghĩa là chưa có kiểm thử tự động cho chức năng đó.

| Mã | Chức năng | Hiện thực | Kiểm chứng |
| :--- | :--- | :---: | :--- |
| FR-01–03 | Đăng ký, đăng nhập, Google Sign-In | Đủ | Tự động ở mức quy tắc truy cập (`ApiSecurityWebMvcTest`, 17 ca); chưa có kiểm thử riêng cho `AuthService` |
| FR-04 | Xem tài khoản hiện tại | Đủ | Cùng nhóm kiểm thử bảo mật |
| FR-05–06 | Danh sách và chi tiết tin tuyển dụng | Đủ | Tự động (`JobServiceTest`, 3 ca) |
| FR-07 | Thống kê lương | Đủ | Tự động (`SalaryInsightsServiceTest`, 4 ca) |
| FR-08–09 | Danh sách, thư mục và chi tiết công ty | Đủ | Tự động (`CompanyServiceTest`, 4 ca; `CompanyFilterTest`, 4 ca) |
| FR-10 | Quản lý CV | Đủ | Tự động một phần: `ApiSecurityWebMvcTest` chạy controller và `CvService` thật để kiểm tra quyền sở hữu và tạo, sửa, xóa CV; `CvAgentToolsTest` (5 ca) phủ công cụ AI |
| FR-11 | Trích xuất CV từ PDF | Đủ | Chưa có |
| FR-12 | Việc làm đã lưu | Đủ | Tự động một phần: 4 ca trong `ApiSecurityWebMvcTest` (không lộ dữ liệu người dùng, thiếu mã tin, lưu trùng, tin không tồn tại) |
| FR-13 | Gợi ý việc làm theo CV | Đủ | Tự động (`JobMatchScorerTest`, 2 ca) |
| FR-14 | Hỏi đáp chatbot | Đủ | Cô lập bộ nhớ và rate limit có kiểm thử tự động; chất lượng trả lời xem 5.6 |
| FR-15 | Phản hồi dạng luồng SSE | **Một phần** | Giao thức đủ, nhưng luồng là mô phỏng: câu trả lời được tạo trọn vẹn rồi mới chia theo dòng (mục 3.6.5) |
| FR-16 | Xem và xóa lịch sử hội thoại | Đủ | Cùng nhóm kiểm thử bảo mật |
| FR-17 | Đánh giá và viết lại CV bằng AI | Đủ | Chưa có |
| FR-18 | Endpoint đánh giá RAG | Đủ | Dùng thực tế trong lần đánh giá ở 5.6; chưa giới hạn quyền truy cập |
| FR-19 | Chuẩn hóa dữ liệu thô | Đủ | Tự động cho quy tắc lương và trạng thái (`CrawlerNormalizationServiceTest`, 4 ca); chưa kiểm thử phần nạp vào cơ sở dữ liệu |
| FR-20 | Đồng bộ embedding tăng dần | Đủ | Chưa có |
| FR-21 | Truy xuất lai, định tuyến, reranker | Đủ | Tự động (`HybridContentRetrieverTest` 8, `ContextAwareContentRetrieverTest` 6, `PostgresFullTextContentRetrieverTest` 5, `RerankContentRetrieverTest` 1) |

**Tóm tắt:** cả 21 yêu cầu chức năng đều có mã nguồn hiện thực; 20 yêu cầu đã hiện thực đủ và 1 yêu cầu (FR-15) hiện thực một phần. Về kiểm chứng tự động, các chức năng chưa có kiểm thử gồm FR-11, FR-15, FR-17, FR-18 và FR-20, cùng phần nạp dữ liệu của FR-19; FR-01–03 mới được kiểm thử ở mức quy tắc truy cập, chưa phủ phần nghiệp vụ của `AuthService`.

**Chức năng đã bỏ:** ứng tuyển trực tuyến (trước đây có endpoint `/api/applications`) đã được gỡ khỏi Backend và Frontend; các tin tuyển dụng chỉ còn vai trò tham khảo và làm dữ liệu cho trợ lý AI (mục 1.6).

### 5.2.2. Yêu cầu phi chức năng

| Mã | Yêu cầu | Bằng chứng hiện có | Mức kiểm chứng |
| :--- | :--- | :--- | :--- |
| NFR-01 | Xác thực stateless bằng JWT | Cấu hình `SecurityConfig`, `JwtTokenProvider`; `ApiSecurityWebMvcTest` | Tự động một phần |
| NFR-02 | Mặc định chặn, 401 khi chưa đăng nhập | `ApiSecurityWebMvcTest` (17 ca) | Tự động |
| NFR-03 | Cô lập dữ liệu người dùng | `ChatbotMemoryIsolationWebMvcTest` (6), `ApiSecurityWebMvcTest` (kiểm tra người dùng không đọc, sửa, xóa được CV của người khác) | Tự động (chưa kiểm thử riêng cho việc làm đã lưu) |
| NFR-04 | Bí mật không nằm trong mã nguồn | Backend không có giá trị mặc định cho khóa; kiểm tra độ dài khóa JWT khi khởi động | Kiểm tra mã nguồn, chưa có kiểm thử |
| NFR-05 | CORS theo danh sách origin | Cấu hình `SecurityConfig` | Kiểm tra mã nguồn |
| NFR-06 | Giới hạn tần suất và kích thước đầu vào | `ChatbotRateLimitWebMvcTest` (6 ca) | Tự động |
| NFR-07 | Chịu lỗi khi reranker hoặc BM25 ngừng | `RerankContentRetrieverTest` (1), `PostgresFullTextContentRetrieverTest` (5), `HybridContentRetrieverTest` (8) | Tự động một phần |
| NFR-08 | Pipeline chạy lặp an toàn | Thiết kế upsert theo khóa và mã băm | Kiểm tra mã nguồn; chưa chạy trên cơ sở dữ liệu thật |
| NFR-09 | Thống kê lương không bị méo | `SalaryInsightsServiceTest` (4 ca) | Tự động |
| NFR-10 | Mã đồng nhất, phân tầng | Cấu trúc module và quy ước ở mục 3.1 | Kiểm tra mã nguồn |
| NFR-11 | Schema có phiên bản | 13 migration; `ddl-auto=none` | V13 đã được Flyway áp dụng thành công trên DB cục bộ (bảng `applications` không còn, bảng này trước đó có 0 dòng); chưa chạy lại toàn bộ chuỗi migration trên cơ sở dữ liệu trống |
| NFR-12 | Logic quan trọng có kiểm thử | 16 lớp, 85 ca, tất cả đạt | Tự động |
| NFR-13 | Dựng nhanh, tài liệu API, CI | Docker Compose, Swagger, tệp `ci.yml` | Có cấu hình; chưa xem lịch sử chạy CI |
| NFR-14 | Tính năng nặng mặc định tắt | `crawler.pipeline.enabled`, `rag.incremental.enabled`, `rag.historical.enabled` đều mặc định `false` | Kiểm tra cấu hình |

## 5.3. Kết quả kiểm thử tự động

Lệnh `mvn test` chạy ngày 28/10/2026 trên Java 21 cho kết quả **85 ca chạy, 0 ca thất bại (Failures), 0 ca lỗi (Errors), 0 ca bị bỏ qua**, tổng thời gian 45 giây (`BUILD SUCCESS`). Con số này đã tính sau khi gỡ chức năng ứng tuyển (trước đó là 94 ca ở 17 lớp, trong đó 6 ca của `ApplicationServiceTest`, 1 ca về thực thể ứng tuyển và 2 ca ứng tuyển trong `ApiSecurityWebMvcTest` đã bỏ theo).

| Nhóm | Lớp kiểm thử | Số ca |
| :--- | :--- | :---: |
| Bảo mật | `ApiSecurityWebMvcTest` | 17 |
| | `ChatbotMemoryIsolationWebMvcTest` | 6 |
| | `ChatbotRateLimitWebMvcTest` | 6 |
| Xử lý lỗi | `GlobalExceptionHandlerTest` | 9 |
| RAG | `HybridContentRetrieverTest` | 8 |
| | `ContextAwareContentRetrieverTest` | 6 |
| | `PostgresFullTextContentRetrieverTest` | 5 |
| | `RerankContentRetrieverTest` | 1 |
| Dữ liệu | `CrawlerNormalizationServiceTest` | 4 |
| | `SalaryInsightsServiceTest` | 4 |
| Nghiệp vụ | `CvAgentToolsTest` | 5 |
| | `CompanyServiceTest` | 4 |
| | `CompanyFilterTest` | 4 |
| | `JobServiceTest` | 3 |
| | `JobMatchScorerTest` | 2 |
| | `UserJsonSerializationTest` | 1 |
| **Tổng** | **16 lớp** | **85** |

Trong lúc chạy, nhật ký có hiện một số dòng `ERROR` từ `GlobalExceptionHandler` (ví dụ lỗi 500 giả lập cho đường dẫn `/test/boom`). Đây là dòng ghi log do chính các ca kiểm thử xử lý lỗi cố ý gây ra, không phải ca bị lỗi.

## 5.4. Kết quả chuẩn hóa dữ liệu

### 5.4.1. Quy tắc chuẩn hóa đã được kiểm thử

Các ví dụ dưới đây là kết quả của những ca kiểm thử đơn vị đã chạy đạt:

| Đầu vào (văn bản thô) | Đầu ra chuẩn hóa |
| :--- | :--- |
| Lương "10 - 15 triệu" | 10.000.000 đến 15.000.000, tiền tệ VND |
| Lương "10000000 - 15000000 triệu" | 10.000.000 đến 15.000.000 (không nhân thêm lần nữa vì số đã ở dạng đầy đủ) |
| Lương "1,000 - 2,500 USD" | 1.000 đến 2.500, tiền tệ USD |
| Tin không có mô tả và yêu cầu, không có hạn nộp | Trạng thái `DRAFT` (không hiển thị, không đưa vào chỉ mục) |
| Tin có mô tả, không có hạn nộp | Trạng thái `PUBLISHED` |
| Tin có mô tả, hạn nộp còn 3 ngày | Trạng thái `PUBLISHED` |
| Tin có hạn nộp đã qua 1 ngày | Trạng thái `CLOSED` (kể cả khi thiếu mô tả) |

Phần thống kê lương (mục 3.4.5) cũng có 4 ca kiểm thử riêng. Các quy tắc chuẩn hóa loại hình công việc, cấp bậc, địa điểm và công ty giữ chỗ hiện chưa có ca kiểm thử.

### 5.4.2. Kết quả chạy pipeline và đồng bộ

Số liệu trước và sau khi nạp dữ liệu mới được nêu ở mục 4.2.

- Lượt chuẩn hóa đầu tiên đọc 3.024 tin và cập nhật 2.029 bản ghi (trong đó có 2.027 tin mới); không phải tạo công ty giữ chỗ nào. Lượt thứ hai, chạy ngay sau đó khi Backend khởi động lại, đọc lại 3.024 tin và **cập nhật 0 bản ghi**: đây là bằng chứng thực tế cho tính chất chạy lặp an toàn (NFR-08).
- Đồng bộ kho tin đang mở nhúng 1.855 tài liệu mới trong khoảng 1,5 phút và xóa 52 vector cũ của các tin `DRAFT`; lần chạy sau đó cho 0 thay đổi. Đồng bộ kho tin lịch sử thêm 172 tài liệu, cập nhật 1, giữ nguyên 944.
- Số tin có lương đọc được của dữ liệu mới là 571 trên 2.027 (28%), đúng bằng số tin có lương số mà crawler báo cáo ở bước chuẩn hóa của nó. Lương của dữ liệu mới được crawler đổi sang VND/tháng trước khi nạp (USD nhân tỷ giá cố định 26.000), nên số liệu lương có sai số do tỷ giá giả định.
- Chạy thử một câu hỏi qua chatbot ("có tin Java Developer ở Hà Nội không?") cho câu trả lời liệt kê các vị trí từ dữ liệu mới (ví dụ Viettel Group, VinSmart Future) kèm mức lương hoặc "thỏa thuận". Đây chỉ là một lần thử, chưa phải đánh giá chất lượng; trong 4 vị trí được nêu có 2 vị trí không thuộc Java.

**Các điểm đáng chú ý**

1. **Lần đầu có tin đang mở.** Trước khi nạp, hệ thống không có tin nào đang mở. Dữ liệu mới có 1.855 tin còn hạn tại ngày 28/10/2026, nhưng đây là ảnh chụp ngày 24/10/2026: hạn nộp cuối cùng trong bộ này sẽ qua dần, nên số tin đang mở sẽ giảm theo thời gian nếu không nạp lại.
2. **Thứ tự khởi động.** Khi khởi động, đồng bộ tin đang mở chạy trước pipeline chuẩn hóa nên lần đầu thất bại ("không có tin đang mở"); đồng bộ do pipeline kích hoạt sau đó mới chạy thành công. Đồng bộ tin lịch sử cũng chỉ chạy lúc khởi động, nên các tin vừa đóng chỉ vào kho sau một lần khởi động lại.
3. **Khoảng 72% tin mới không có lương số** (thỏa thuận hoặc nhãn như "Cạnh tranh"). Điều này khớp với khó khăn "mức lương ghi bằng văn bản tự do" ở mục 1.2.
4. **Dữ liệu TopCV cũ được giữ làm dữ liệu lịch sử** (quyết định ngày 28/10/2026). TopCV không còn là nguồn để làm mới, nhưng 997 tin (945 đã đóng, 52 nháp) và 841 công ty thu thập ngày 29/08/2026 vẫn nằm trong cơ sở dữ liệu; 945 tin đã đóng chiếm 945 trên 1.117 vector của kho tin lịch sử. Vì vậy kho này phản ánh chủ yếu dữ liệu TopCV, và các phân tích xu hướng dựa trên nó cần ghi rõ nguồn gốc này.

## 5.5. Kết quả đánh giá chất lượng RAG

| Chỉ số | Trung bình | Trung vị | Số câu đạt từ 0,8 | Số câu dưới 0,5 | Số câu bằng 0 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Faithfulness | 0,8026 | 0,900 | 68 | 11 | 5 |
| Answer Relevancy | 0,6295 | 0,659 | 9 | 11 | 6 |
| Context Precision | 0,8010 | 0,925 | không tính | 14 | 7 |
| Context Recall | 0,8808 | 1,000 | không tính | 5 | 5 |

Một số quan sát thêm từ bảng chi tiết theo từng câu:

- **Faithfulness:** 44 trên 100 câu đạt điểm tuyệt đối 1,0.
- **Context Recall:** 79 trên 100 câu đạt 1,0, nghĩa là phần lớn câu hỏi có đủ ngữ cảnh để trả lời.
- **Answer Relevancy** tập trung hẹp quanh giá trị giữa: bốn phân vị 25%, 50%, 75% lần lượt là 0,591, 0,656, 0,726; 80 câu nằm trong khoảng 0,5 đến dưới 0,8 và chỉ 9 câu từ 0,8 trở lên. Nếu bỏ 6 câu bằng 0 thì trung bình là 0,6697, nên điểm thấp của chỉ số này chủ yếu do mặt bằng chung chứ không chỉ do vài câu hỏng.
- **Số câu đạt đồng thời cả bốn chỉ số từ 0,5:** 72 trên 100; **từ 0,8:** chỉ 2 trên 100 (do Answer Relevancy hiếm khi vượt 0,8).
- **Nhóm câu có điểm 0:** có 13 câu bị điểm 0 ở ít nhất một chỉ số. Trong đó 4 câu có đồng thời Context Precision và Context Recall bằng 0, và 5 câu có đồng thời Faithfulness và Context Precision bằng 0; điểm Context Precision bằng 0 cho thấy không đoạn nào trong ngữ cảnh truy xuất được xem là hữu ích cho câu hỏi đó, tức nhiều khả năng bước truy xuất chưa tìm được đoạn phù hợp (tác giả chưa phân tích sâu nguyên nhân từng câu). Có 4 câu Answer Relevancy bằng 0 dù Faithfulness từ 0,8 trở lên: câu trả lời bám ngữ cảnh nhưng bị chấm là không đúng trọng tâm.

## 5.6. Mức đạt các mục tiêu

| Mục tiêu | Mức đạt | Căn cứ chính | Điểm chưa đạt |
| :--- | :---: | :--- | :--- |
| MT1. Tổ chức module, phân tầng, xử lý lỗi tập trung | Đạt | 9 module, `GlobalExceptionHandler`, DTO; 85 ca kiểm thử đạt | Một điểm lệch mã lỗi (mục 5.10) |
| MT2. API nghiệp vụ | Đạt | 31 endpoint ở 8 controller, đã chạy thật với DB cục bộ | Không có chức năng ứng tuyển (đã chủ động bỏ) |
| MT3. Bảo mật, giới hạn tần suất | Đạt một phần | JWT stateless, mặc định chặn, rate limit có kiểm thử | `/api/chatbot/eval` mở cho khách; bộ đếm giới hạn nằm trong bộ nhớ |
| MT4. Pipeline chuẩn hóa chạy theo lịch | Đạt một phần | Chạy lặp an toàn (0 thay đổi trên 3.024 tin); nạp được 2.027 tin mới | Crawler nằm ngoài Backend và chạy tay; ngành nghề chưa chuẩn hóa |
| MT5. Trợ lý AI Hybrid RAG | Đạt một phần | Chạy được trên dữ liệu thật; Ragas 0,80 / 0,63 / 0,80 / 0,88 | Luồng SSE là mô phỏng; phần Hybrid trên tin tuyển dụng chưa được đo |
| MT6. Dịch vụ phân tích | Đạt | Gợi ý theo CV, trích xuất CV, thống kê lương | Trích xuất CV chưa có kiểm thử; trọng số gợi ý chưa hiệu chỉnh |
| MT7. Chất lượng và vận hành | Đạt một phần | 16 lớp kiểm thử, Swagger, cấu hình CI, V13 đã áp dụng | Chưa xem lịch sử CI; điểm Ragas là của lần chạy cũ |

Hai câu hỏi nghiên cứu được trả lời ở mức sau. **(i) Chuẩn hóa dữ liệu thô thành dữ liệu chuẩn:** đạt về cơ chế và tính lặp lại, nhưng chất lượng chuẩn hóa mới kiểm chứng ở trường lương và trạng thái; cấp bậc và ngành còn nhiều lỗ hổng (mục 5.7). **(ii) Trợ lý trả lời dựa trên dữ liệu:** có bằng chứng ở phần kiến thức nhân sự (Faithfulness 0,80), chưa có số đo cho phần tin tuyển dụng (mục 5.8). Nói cách khác, hệ thống hoạt động được và có hướng đi đúng, nhưng phần thực nghiệm chưa đủ để khẳng định đầy đủ điều tên đề tài nêu.

## 5.7. Phân tích bài toán A: chuẩn hóa dữ liệu tuyển dụng

### 5.7.1. Điều làm được

- **Tính chạy lặp an toàn có bằng chứng thực tế.** Lượt chuẩn hóa thứ hai trên 3.024 tin cập nhật 0 bản ghi, nhờ upsert theo khóa và so mã băm nội dung (mục 3.4.3). Điều này cho phép nạp lại ảnh chụp mới mà không sinh bản ghi trùng.
- **Quy tắc lương đúng trên các trường hợp đã kiểm thử và khớp độc lập với crawler.** Số tin có lương đọc được ở dữ liệu mới là 571 trên 2.027, trùng với con số 571 mà crawler tự báo cáo ở bước chuẩn hóa của nó. Đây là hai cách chuẩn hóa viết riêng biệt cho cùng kết quả, nên tăng độ tin cậy cho cả hai.
- **Tách dữ liệu thô khỏi dữ liệu chuẩn.** Việc giữ nguyên `crawler.*` và chỉ cho API đọc `public.*` cho phép sửa quy tắc rồi chuẩn hóa lại mà không phải thu thập lại, và cho phép nạp thêm nguồn mới mà không động đến dữ liệu cũ (đã làm khi nạp ba nguồn mới vào cạnh dữ liệu TopCV). Việc sửa quy tắc rồi chuẩn hóa lại chưa được thử trong lần này.
- **Kiểm soát chất lượng khi thống kê.** Loại giá trị lương ngoài 1–200 triệu/tháng và ngưỡng số mẫu tối thiểu giúp thống kê lương ít bị méo (mục 3.4.5).

### 5.7.2. Những hạn chế đã quan sát

| Vấn đề | Bằng chứng | Hệ quả |
| :--- | :--- | :--- |
| **Ngành nghề chưa được chuẩn hóa.** Pipeline chỉ chép nhãn ngành sang bảng chuẩn | Trong 2.027 tin mới, cùng một khái niệm CNTT mang nhiều nhãn: "Information Technology/Telecommunications" (756), "Information Technology" (606), "CNTT - Phần mềm" (354), "CNTT - Phần cứng / Mạng" (46); lẫn cả "Ngân hàng" (77) | Thống kê lương theo ngành và bộ lọc ngành của thư mục công ty sẽ tách một nhóm thành nhiều nhóm nhỏ |
| **Thiếu cấp bậc.** ITviec không công bố cấp bậc | 619 trên 2.027 tin mới (31%) không có cấp bậc | Các nhóm theo cấp bậc chỉ đại diện cho phần có nhãn |
| **Nhãn cấp bậc phải gom thủ công.** Ba trang dùng nhãn khác nhau; bộ nhãn tiếng Việt cũ được giữ để khỏi phá thống kê hiện có | Ví dụ "Mới tốt nghiệp" gom vào "Nhân viên", "Giám Đốc và Cấp Cao Hơn" gom vào "Giám đốc" | Phép gom mất thông tin và là quyết định chủ quan của nhóm |
| **Lương một cận bị mất ngữ nghĩa.** Với "tới X" hoặc "từ X", bộ đọc lương trả min bằng max | 70 trên 571 tin có lương (12%) có min bằng max | Khoảng lương và các phân vị bị thu hẹp giả tạo cho nhóm này |
| **Lương quy đổi bằng tỷ giá cố định** 26.000 VND/USD do crawler dùng | Cài đặt trong bước chuẩn hóa của crawler | Sai số theo biến động tỷ giá; chưa đánh giá |
| **Chưa khử trùng lặp liên trang.** Cùng một tin có thể đăng ở nhiều trang | 47 cặp (công ty, tiêu đề) trùng trong dữ liệu mới, trong đó 9 cặp xuất hiện ở nhiều nguồn | Đếm tin và thống kê bị tính lặp nhẹ (khoảng 2% số tin) |
| **Phần lớn tin không có lương số** | 72% tin mới thỏa thuận hoặc ghi nhãn mơ hồ | Thống kê lương chỉ đại diện cho khoảng 28% tin, nên không nên đọc như mặt bằng lương của thị trường |

### 5.7.3. So sánh hướng tiếp cận

Chuẩn hóa theo luật là lựa chọn đơn giản, dễ kiểm soát và đủ cho quy mô khoảng 3.000 tin, nhưng không tự thích nghi. Các nghiên cứu về chuẩn hóa chức danh bằng mô hình học máy như JobBERT [10] giải quyết đúng loại vấn đề đang còn ở đây (chức danh và nhãn cấp bậc, nhãn ngành khác nhau giữa các nguồn) mà không cần viết bảng gom thủ công. Tuy nhiên JobBERT làm việc với văn bản tiếng Anh; tác giả chưa thử và chưa có cơ sở để nói mô hình đó tốt hơn cho tiếng Việt. Với phạm vi hiện tại, hướng hợp lý nhất là bổ sung bước chuẩn hóa ngành bằng bảng ánh xạ rõ ràng trước khi nghĩ đến mô hình học máy.

## 5.8. Phân tích bài toán B: tư vấn nghề nghiệp có căn cứ

### 5.8.1. Đọc kết quả Ragas

| Chỉ số | Trung bình | Diễn giải |
| :--- | :---: | :--- |
| Faithfulness | 0,80 | Phần lớn nội dung câu trả lời có trong ngữ cảnh truy xuất; 44 trên 100 câu đạt tuyệt đối. Phù hợp với mục đích dùng RAG để giảm ảo giác [1, 3] |
| Context Recall | 0,88 | Bước truy xuất tìm được phần lớn thông tin cần thiết; 79 trên 100 câu đạt 1,0 |
| Context Precision | 0,80 | Đoạn hữu ích thường được xếp lên đầu; 14 câu dưới 0,5 |
| Answer Relevancy | 0,63 | Thấp nhất và tập trung hẹp (phân vị 25–75% là 0,59–0,73), chỉ 9 câu đạt 0,8 trở lên |

Hai nhận xét quan trọng. **Thứ nhất,** Faithfulness đo mức bám vào ngữ cảnh được truy xuất, không đo mức đúng so với sự thật; nếu ngữ cảnh sai thì câu trả lời bám sát vẫn sai. **Thứ hai,** Answer Relevancy gần như không có câu rất tốt lẫn rất tệ ngoài vài ca bằng 0, nên đây có vẻ là hiệu ứng của cách đo hoặc của cách trả lời chứ không phải do vài câu hỏng. Các giả thuyết (chưa kiểm chứng):

- Ragas ước lượng chỉ số này bằng cách sinh lại câu hỏi từ câu trả lời rồi so độ tương tự embedding với câu hỏi gốc [7]. Chỉ dẫn hệ thống buộc câu trả lời ngắn (tối đa 5 ý, mỗi ý một dòng) và cấm nhắc lại khái niệm (mục 3.6.4), có thể làm câu hỏi sinh lại kém giống câu hỏi gốc.
- Câu hỏi và đáp án lẫn tiếng Việt và thuật ngữ tiếng Anh, có thể làm giảm độ tương tự embedding.
- Mô hình chấm điểm là một mô hình ngôn ngữ nên có dao động; chưa chạy lặp để đo.

Muốn biết giả thuyết nào đúng cần thử nghiệm có đối chứng (ví dụ nới giới hạn độ dài và đo lại), việc tác giả chưa làm.

### 5.8.2. Các trường hợp thất bại

Có 13 trên 100 câu bị điểm 0 ở ít nhất một chỉ số. Trong đó 4 câu có đồng thời Context Precision và Context Recall bằng 0, và 5 câu có đồng thời Faithfulness và Context Precision bằng 0. Hai kiểu này cho thấy bước truy xuất không đưa lên được đoạn liên quan và mô hình trả lời bằng kiến thức của chính nó. Một ca được kiểm tra thủ công (câu hỏi về việc xử lý khi công ty cũ của ứng viên đã giải thể) cho thấy ngữ cảnh truy xuất có một đoạn mô tả công việc không liên quan đến câu hỏi nhân sự. Nhiều khả năng bộ định tuyến đã chọn cả hai kho, vì câu hỏi không chứa tín hiệu rõ ràng và khi đó hệ thống dùng cả hai kho (mục 3.6.2); tuy vậy tác giả chưa kiểm tra vết định tuyến của ca này nên đây mới là suy đoán, và chưa thống kê trên toàn bộ câu hỏi.

### 5.8.3. Điều chưa chứng minh được

- **Phạm vi bộ câu hỏi lệch.** Bộ 100 câu gần như hoàn toàn là kiến thức nhân sự và viết CV; chỉ tìm thấy 2 câu nhắc đến lương hoặc thị trường. Kho nhân sự chỉ dùng truy xuất vector, nên điểm số **không phản ánh** truy xuất lai BM25 + vector + RRF, cũng không phản ánh việc trả lời dựa trên tin tuyển dụng, tức hai phần được nêu trong tên đề tài.
- **Không có đối chứng (ablation).** Chưa so sánh vector đơn thuần, vector + BM25, có hoặc không có reranker, nên không thể nói RRF hay reranker đóng góp bao nhiêu. Bằng chứng duy nhất cho phần này là các kiểm thử đơn vị xác nhận cơ chế hoạt động, không xác nhận hiệu quả.
- **Điểm số cũ.** Kết quả có từ 27/05/2026, chưa xác nhận khớp với mã hiện tại, chỉ một lần chạy.
- **Công cụ tra cứu tin trực tiếp chưa được đo.** Nhánh trả lời dựa trên công cụ truy vấn cơ sở dữ liệu (mục 3.6.4) nằm ngoài Ragas. Một lần thử thủ công trên dữ liệu mới cho kết quả hợp lý nhưng 2 trên 4 vị trí nêu ra không thuộc Java, nghĩa là bộ lọc theo từ khóa vẫn trả về vị trí gần đúng; đây là một quan sát đơn lẻ.

Vì vậy kết luận hợp lệ chỉ là: *trên kho kiến thức nhân sự, trợ lý trả lời bám sát tài liệu truy xuất ở mức khá và truy xuất đủ thông tin trong phần lớn trường hợp*. Chưa thể kết luận cho phần tin tuyển dụng.

## 5.9. So sánh với các đề tài tương tự

| Khía cạnh | Đề tài tương tự | JobPilot | Nhận định |
| :--- | :--- | :--- | :--- |
| Nền tảng thương mại (VietnamWorks, ITviec) [14, 15] | Nhiều tiện ích (tìm việc, CV, lương, đánh giá công ty); ITviec có "AI Match" | Có các tiện ích tương tự ở quy mô nhỏ, cộng trợ lý hội thoại có truy xuất | Không so sánh được về hiệu năng vì mã đóng; JobPilot không có chiều nhà tuyển dụng, nên không cạnh tranh về chức năng ứng tuyển |
| Gợi ý việc làm [8, 9] | GIRL sinh mô tả công việc phù hợp bằng LLM đã tinh chỉnh | Gợi ý bằng trùng từ khóa có trọng số (45/30/15/10), giải thích được | JobPilot đơn giản và minh bạch hơn nhưng không học từ dữ liệu; trọng số do tác giả đặt, chưa hiệu chỉnh và chưa đánh giá độ chính xác |
| Chuẩn hóa chức danh [10] | JobBERT dùng mô hình học máy | Quy tắc viết tay | Đơn giản, kiểm soát được; kém tổng quát (mục 5.7.3) |
| RAG và truy xuất lai [1, 2, 4–6] | Mô tả kỹ thuật và đánh giá trên bộ chuẩn | Hiện thực lại trên dữ liệu tuyển dụng tiếng Việt với PostgreSQL | Đóng góp là tích hợp và vận hành được; không có đóng góp thuật toán mới, và hiệu quả của truy xuất lai chưa được đo |
| Đánh giá RAG [7] | Ragas là khung đo | Dùng Ragas với 100 câu | Đúng khung đo, nhưng bộ câu hỏi chưa phủ phần trọng tâm |

Điểm đóng góp có thật của đề tài là **một Backend tích hợp chạy được** từ dữ liệu thô đến câu trả lời, với các cơ chế vận hành (chạy lặp an toàn, dự phòng khi dịch vụ phụ ngừng, giới hạn chi phí) và có kiểm thử. Đề tài chưa đóng góp bằng chứng thực nghiệm rằng thiết kế này tốt hơn các phương án khác.

## 5.10. Đánh giá kiến trúc và chất lượng kỹ thuật

**Điểm mạnh**

- Phân tầng và tổ chức theo chức năng nhất quán; xử lý lỗi tập trung, lỗi 5xx không lộ chi tiết nội bộ.
- Bảo mật theo nguyên tắc mặc định chặn; cô lập dữ liệu người dùng và trả 404 thay vì 403 để không lộ tài nguyên; có kiểm thử riêng.
- Các cơ chế chịu lỗi được thiết kế sẵn (reranker ngừng thì giữ thứ hạng cũ, BM25 lỗi thì chuyển sang Full-Text Search) và có lớp kiểm thử liên quan, dù mức phủ chưa được rà từng ca.
- Chốt chặn chống xóa nhầm kho vector và đồng bộ tăng dần theo mã băm nội dung, tiết kiệm lượt gọi API.

**Điểm yếu (đã xác nhận bằng đọc mã hoặc chạy thật)**

| Vấn đề | Bằng chứng | Rủi ro |
| :--- | :--- | :--- |
| `/api/chatbot/eval` mở cho khách | Cả nhóm `/api/chatbot/**` công khai, chỉ chịu rate limit | Lộ đoạn ngữ cảnh truy xuất và vết định tuyến; tiêu tốn lượt gọi mô hình |
| Trạng thái nằm trong bộ nhớ tiến trình | Bộ nhớ hội thoại và bộ đếm rate limit mất khi khởi động lại | Không chạy được nhiều bản sao; người dùng mất lịch sử khi khởi động lại |
| Luồng SSE là mô phỏng | Trả lời trọn vẹn rồi mới chia theo dòng, cách nhau 25 ms | Độ trễ cảm nhận bằng độ trễ của cả câu trả lời |
| Lệch mã lỗi | Gợi ý theo CV trả 403, các module khác trả 404 | Lộ việc CV có tồn tại |
| Thứ tự khởi động | Đồng bộ tin đang mở chạy trước pipeline nên lần đầu báo lỗi; đồng bộ tin lịch sử chỉ chạy lúc khởi động | Dữ liệu mới không vào kho lịch sử cho đến lần khởi động sau |
| Cấu hình thực tế khác tài liệu | `.env` bật pipeline và đồng bộ RAG khi khởi động, trong khi tài liệu ghi mặc định là tắt | Khởi động bình thường có thể gọi API tốn phí |
| Tìm kiếm tin bằng `LIKE` | Trang danh sách tin không dùng BM25 hay ngữ nghĩa | Kết quả kém cho truy vấn nhiều từ; trái với năng lực sẵn có của trợ lý |
| Tham số đặt tay | Trọng số RRF (1,0 và 1,2), trọng số điểm gợi ý, danh sách từ khóa định tuyến | Chưa biết giá trị tối ưu |
| Khoảng trống kiểm thử | Trích xuất CV, đồng bộ embedding, đánh giá CV bằng AI, `AuthService`, phần nạp dữ liệu của pipeline chưa có kiểm thử tự động | Hồi quy khó phát hiện |
| Phụ thuộc dịch vụ ngoài | Mô hình chat và embedding qua OpenRouter, mô hình nhỏ mặc định (`gemma-3-12b-it`) | Chi phí, độ trễ, tính sẵn sàng và chất lượng phụ thuộc bên thứ ba |
| Tài liệu lệch | Bản vẽ ERD vẫn có bảng `applications` đã bị xóa | Dễ gây hiểu nhầm |

Một điểm cần nói rõ: nhiều điểm yếu trên chính là những chỗ mà **tài liệu đã từng nói khác với thực tế** trong quá trình viết báo cáo (pipeline mặc định tắt, SSE thời gian thực, dữ liệu "làm mới định kỳ"). Chúng được phát hiện nhờ đối chiếu với mã và chạy thật, và đã được sửa trong báo cáo.

## 5.11. Dữ liệu và pháp lý

- **Điều khoản sử dụng.** Repo crawler ghi rõ dữ liệu chỉ dùng cho học tập, các trang nguồn có điều khoản hạn chế truy cập tự động và không nên phát tán lại. JobPilot hiển thị nội dung tin và đưa vào chỉ mục RAG, nên phù hợp để trình bày trong môn học nhưng không nên triển khai công khai với dữ liệu này khi chưa có sự cho phép.
- **Dữ liệu cá nhân.** VietnamWorks lưu tên người liên hệ HR trong trường `extra`. Script nạp không sao chép trường này nên tên này không có trong cơ sở dữ liệu JobPilot.
- **Nguồn TopCV cũ.** Phần dữ liệu cũ (997 tin, 841 công ty) được giữ làm dữ liệu lịch sử; cảnh báo về điều khoản cũng áp dụng cho phần này.

Độ phủ và độ mới của dữ liệu được nêu ở mục 4.2.1; các mối đe dọa đến tính đúng đắn ở mục 4.6.

## 5.12. Bài học rút ra

1. **Đo đúng thứ mình tuyên bố.** Tên đề tài nhấn mạnh Hybrid RAG trên dữ liệu tuyển dụng, nhưng bộ đánh giá lại đo hỏi đáp kiến thức nhân sự. Cần thiết kế bộ kiểm thử bám theo tuyên bố ngay từ đầu.
2. **Tài liệu phải đối chiếu với mã và với thực tế chạy.** Nhiều khẳng định ban đầu (mặc định tắt, SSE thời gian thực, làm mới định kỳ) sai khi kiểm tra; các lỗi lệch này dễ xảy ra khi cấu hình thực tế (`.env`) khác cấu hình mặc định.
3. **Chất lượng dữ liệu quyết định chất lượng tư vấn.** Phần lớn hạn chế quan sát được (ngành chưa chuẩn hóa, thiếu cấp bậc, lương mơ hồ, tin cũ) nằm ở dữ liệu chứ không ở thuật toán truy xuất.
4. **Đặt mặc định an toàn cho tác vụ tốn phí.** Việc tắt pipeline và đồng bộ RAG theo mặc định là đúng, nhưng cần đảm bảo cấu hình triển khai không vô tình bật chúng.
5. **Quyết định phạm vi sớm giúp hệ thống gọn hơn.** Việc bỏ chức năng ứng tuyển vì không có vai trò nhà tuyển dụng đã loại một module, một nhóm màn hình và 9 ca kiểm thử không còn ý nghĩa.
6. **Chạy lặp an toàn nên được thiết kế từ đầu.** Nhờ upsert theo khóa và mã băm nội dung, việc nạp thêm dữ liệu mới diễn ra suôn sẻ và có thể chứng minh bằng một lượt chạy lại.

## 5.13. Tóm tắt chương

Backend hiện có 31 endpoint ở 8 controller, 13 migration và 3 kho vector; chức năng ứng tuyển trực tuyến đã được gỡ (kể cả bảng `applications`, qua migration V13) vì hệ thống không có vai trò nhà tuyển dụng. Cả 21 yêu cầu chức năng đã có mã nguồn, trong đó 20 yêu cầu đủ và 1 yêu cầu (phản hồi luồng) là mô phỏng. Bộ kiểm thử gồm 85 ca ở 16 lớp và đều đạt khi chạy lại ngày 28/10/2026, nhưng một số chức năng (trích xuất CV, đồng bộ embedding, đánh giá CV bằng AI...) chưa có kiểm thử tự động. Pipeline chuẩn hóa có các quy tắc lương và trạng thái được kiểm thử. Kết quả Ragas từ lần chạy trước đạt Faithfulness 0,80, Context Precision 0,80, Context Recall 0,88 và Answer Relevancy 0,63, nhưng chỉ phản ánh phần hỏi đáp kiến thức nhân sự và chưa xác nhận được với phiên bản mã hiện tại. Các mục 5.6 đến 5.12 phân tích các kết quả này và các hạn chế đã nêu.

Hệ thống đạt hầu hết mục tiêu, với bốn mục tiêu chỉ đạt một phần. Về chuẩn hóa dữ liệu, cơ chế chạy lặp và quy tắc lương hoạt động tốt, nhưng ngành nghề, cấp bậc và khử trùng lặp còn hạn chế. Về tư vấn có căn cứ, kết quả Ragas (0,80, 0,63, 0,80, 0,88) cho thấy khả năng bám tài liệu và truy xuất khá trên kho kiến thức nhân sự, nhưng chưa có số đo cho phần truy xuất lai trên tin tuyển dụng, cũng chưa có đối chứng. Dữ liệu là ảnh chụp ngành CNTT sẽ cũ nhanh, và phần dữ liệu lịch sử thuộc miền khác. Những hạn chế này được tổng hợp thành hướng phát triển ở Chương 6.
