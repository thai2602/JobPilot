# CHƯƠNG 6. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 6.1. Tóm tắt công việc đã thực hiện

Đề tài xuất phát từ hai khó khăn của người tìm việc: dữ liệu tuyển dụng ở nhiều nguồn, định dạng không đồng nhất, và các câu trả lời tư vấn nghề nghiệp của mô hình ngôn ngữ thiếu căn cứ. Hai khó khăn này được cụ thể hóa thành hai bài toán nối tiếp: **(A)** chuẩn hóa dữ liệu tuyển dụng thô thành dữ liệu chuẩn; **(B)** tư vấn nghề nghiệp dựa trên chính dữ liệu đó bằng Hybrid RAG. Tác giả giải quyết cả hai ở phía Backend của hệ thống JobPilot (Spring Boot, Java 21, PostgreSQL/ParadeDB, LangChain4j), còn Frontend và cơ sở dữ liệu chỉ giới thiệu ở mức bối cảnh.

Kết quả hiện tại gồm:

- Backend gồm 9 module, 31 endpoint ở 8 controller, bảo mật JWT stateless theo nguyên tắc mặc định chặn, có giới hạn tần suất cho chatbot, 13 migration Flyway và 85 ca kiểm thử đều đạt.
- Pipeline chuẩn hóa dữ liệu chạy lặp an toàn (lượt chạy thứ hai trên 3.024 tin cho 0 thay đổi), kèm đồng bộ tăng dần sang ba kho vector (nhân sự 148, tin đang mở 1.855, tin lịch sử 1.117).
- Trợ lý AI dùng định tuyến theo kho, truy xuất lai (vector, BM25, hợp nhất RRF có trọng số) và reranker tùy chọn, cùng công cụ cho phép mô hình đọc CV của người dùng và tra cứu tin trực tiếp.
- Dữ liệu mới gồm 2.027 tin của ITviec, VietnamWorks và CareerViet (ảnh chụp 24/10/2026), nạp bằng script `data/import_jd_crawler.py`; dữ liệu TopCV cũ được giữ làm dữ liệu lịch sử.
- Chức năng ứng tuyển trực tuyến đã được gỡ vì hệ thống không có vai trò nhà tuyển dụng; tin tuyển dụng chỉ còn vai trò tham khảo, đối chiếu và làm dữ liệu cho tư vấn.
- Đánh giá chất lượng RAG bằng Ragas trên 100 câu hỏi: Faithfulness 0,80, Answer Relevancy 0,63, Context Precision 0,80, Context Recall 0,88.

## 6.2. Trả lời các câu hỏi nghiên cứu

**Câu hỏi (i): làm thế nào để chuẩn hóa dữ liệu tuyển dụng thô thành dữ liệu chuẩn đủ tin cậy cho tìm kiếm và thống kê?** Một pipeline theo luật, tách dữ liệu thô khỏi dữ liệu chuẩn, nạp theo khóa và so mã băm nội dung, đủ để chuẩn hóa lương và trạng thái tin một cách lặp lại được; kết quả đọc lương trùng với bộ chuẩn hóa độc lập của crawler (571 trên 2.027 tin). Tuy nhiên với dữ liệu thật từ ba nguồn, chất lượng mới đạt ở mức "dùng được cho lương và trạng thái": ngành nghề chưa được chuẩn hóa, 31% tin thiếu cấp bậc, 72% tin không có lương số và còn tin trùng liên trang.

**Câu hỏi (ii): làm thế nào để một trợ lý AI trả lời dựa trên dữ liệu đó thay vì chỉ dựa vào mô hình?** Cách làm gồm truy xuất từ các kho riêng, chỉ dẫn hệ thống ép trả lời trong phạm vi ngữ cảnh và công cụ cơ sở dữ liệu, cùng giới hạn chi phí. Trên kho kiến thức nhân sự, kết quả cho thấy câu trả lời bám sát tài liệu truy xuất ở mức khá (Faithfulness 0,80) và truy xuất đủ thông tin trong phần lớn trường hợp (Context Recall 0,88). Với phần trọng tâm là truy xuất lai trên tin tuyển dụng, đề tài chưa có số đo, nên chưa thể kết luận về hiệu quả của nó.

Tóm lại, đề tài chứng minh được **tính khả thi** của một Backend tích hợp từ dữ liệu thô đến câu trả lời có căn cứ, nhưng chưa chứng minh được **mức hiệu quả** của từng thành phần.

## 6.3. Đóng góp

1. **Một Backend tích hợp chạy được trên dữ liệu thật.** Từ dữ liệu thô của ba trang tuyển dụng đến câu trả lời của trợ lý, có thể khởi động, nạp dữ liệu, chuẩn hóa, đồng bộ chỉ mục và truy vấn.
2. **Các cơ chế vận hành đã được kiểm chứng:** chạy lặp an toàn, chốt chặn không xóa nhầm kho vector, dự phòng khi reranker hoặc BM25 ngừng, giới hạn tần suất và kích thước đầu vào, cô lập dữ liệu người dùng.
3. **Một quy trình nạp dữ liệu có thể tái lập** từ crawler riêng (script nạp, quy ước mã tin, bỏ trường chứa dữ liệu cá nhân) và các số liệu trước, sau của lần nạp.
4. **Một bản tự đánh giá thẳng thắn:** báo cáo chỉ ra phạm vi bộ câu hỏi lệch, thiếu đối chứng, điểm số cũ, các chỗ tài liệu từng lệch so với thực tế, và các hạn chế của dữ liệu. Đây là cơ sở để cải tiến có định hướng.

Đề tài không có đóng góp thuật toán mới: các thành phần (RAG, BM25, vector, RRF, Ragas) đều lấy từ tài liệu đã có [1–7].

## 6.4. Hạn chế chính

Các hạn chế đã phân tích ở mục 5.6 đến 5.12 (Chương 5); ở đây nhắc lại những điểm ảnh hưởng nhiều nhất đến độ tin cậy của kết luận:

- Bộ câu hỏi Ragas gần như chỉ về kiến thức nhân sự, chỉ một lần chạy, không có đối chứng, và kết quả có từ trước khi nạp dữ liệu mới.
- Dữ liệu là ảnh chụp ngành CNTT ở hai thành phố lớn, sẽ cũ trong khoảng một tháng nếu không nạp lại, và kho tin lịch sử chủ yếu là dữ liệu TopCV của một lần thu thập thuộc nhiều ngành.
- Một số thành phần còn mô phỏng hoặc đặt tay: luồng SSE, định tuyến bằng từ khóa, trọng số RRF và trọng số gợi ý.
- Trạng thái hội thoại và bộ đếm giới hạn nằm trong bộ nhớ tiến trình; `/api/chatbot/eval` mở cho khách.
- Chưa đo hiệu năng, chi phí và chưa có thử nghiệm với người dùng.
- Dữ liệu chỉ dùng học tập theo điều khoản của các trang nguồn, nên chưa thể triển khai công khai.

## 6.5. Hướng phát triển

Các việc được sắp theo thứ tự ưu tiên. Cột "Căn cứ" trỏ tới bằng chứng trong báo cáo; mức công sức (nhỏ, vừa, lớn) là ước lượng của tác giả, chưa đo.

### 6.5.1. Ưu tiên cao: làm trước khi báo cáo kết quả cuối

| # | Việc | Căn cứ | Công sức |
| :--- | :--- | :--- | :---: |
| 1 | Thêm câu hỏi về tin tuyển dụng (cả tin đang mở và lịch sử) vào bộ Ragas; chạy lại trên mã hiện tại, ghi cố định phiên bản Ragas, chạy lặp ít nhất ba lần để biết dao động | Mục 5.8.3, 4.6 | Vừa |
| 2 | Làm đối chứng (ablation): chỉ vector, vector + BM25, có và không reranker; chọn trọng số RRF dựa trên kết quả | Mục 5.8.3 | Vừa |
| 3 | Giới hạn `/api/chatbot/eval` cho quản trị viên hoặc tắt ở môi trường không cần | Mục 5.10 | Nhỏ |
| 4 | Sửa thứ tự khởi động (chuẩn hóa trước, đồng bộ sau) và chạy đồng bộ tin lịch sử sau pipeline; rà cấu hình `.env` cho khớp mặc định "tắt" | Mục 5.10 | Nhỏ |
| 5 | Chuẩn hóa ngành nghề bằng bảng ánh xạ; khử trùng lặp liên trang theo (công ty, tiêu đề) | Mục 5.7.2 | Vừa |
| 6 | Vẽ lại ERD (còn bảng `applications` đã xóa) và rà các tài liệu cũ trong `docs/private` | Mục 5.10 | Nhỏ |

### 6.5.2. Ưu tiên vừa

| # | Việc | Căn cứ | Công sức |
| :--- | :--- | :--- | :---: |
| 7 | Phản hồi dạng luồng thật (mô hình hỗ trợ streaming) thay cho mô phỏng | Mục 5.10 | Vừa |
| 8 | Chuyển bộ nhớ hội thoại và bộ đếm giới hạn sang kho ngoài tiến trình (cơ sở dữ liệu hoặc Redis) để chạy nhiều bản sao và không mất lịch sử khi khởi động lại | Mục 5.10 | Vừa |
| 9 | Làm mới dữ liệu theo lịch: chạy crawler định kỳ, nạp và đồng bộ tự động, kèm cảnh báo khi số tin đang mở xuống thấp | Mục 4.2.1 | Vừa đến lớn |
| 10 | Dùng BM25 hoặc truy xuất ngữ nghĩa cho trang danh sách tin thay cho `LIKE`; thay bộ định tuyến từ khóa bằng bộ phân loại nhỏ và so sánh bằng bộ câu hỏi có nhãn | Mục 5.8.2, 5.10 | Vừa |
| 11 | Xử lý lương một cận ("tới X", "từ X") và lương theo ngoại tệ có tỷ giá cấu hình được | Mục 5.7.2 | Nhỏ đến vừa |
| 12 | Bổ sung kiểm thử cho phần chưa phủ: trích xuất CV, đồng bộ embedding, đánh giá CV bằng AI, `AuthService`, phần nạp dữ liệu của pipeline; kiểm thử pipeline với cơ sở dữ liệu thật (ví dụ container tạm) | Mục 5.10 | Vừa |
| 13 | Đặt chỉ tiêu định lượng (thời gian phản hồi, chi phí mỗi câu hỏi) rồi đo | Mục 1.9, 4.6 | Vừa |

### 6.5.3. Dài hạn

| # | Việc | Căn cứ | Công sức |
| :--- | :--- | :--- | :---: |
| 14 | Thử mô hình học máy cho chuẩn hóa chức danh và ngành (hướng JobBERT [10]) và đánh giá riêng cho tiếng Việt; chỉ chuyển sang nếu vượt rõ rệt bảng ánh xạ | Mục 5.7.3 | Lớn |
| 15 | Hiệu chỉnh điểm gợi ý việc làm từ phản hồi người dùng hoặc bộ nhãn, so sánh với hướng sinh bằng mô hình ngôn ngữ [9] | Mục 5.9 | Lớn |
| 16 | Mở rộng nguồn dữ liệu, ngành nghề và địa phương; trước khi triển khai công khai phải có thỏa thuận hoặc nguồn dữ liệu được phép (API chính thức, dữ liệu mở) | Mục 5.11, 4.2.1 | Lớn |
| 17 | Thử nghiệm với người dùng thật (khảo sát hoặc quan sát) để đo mức hữu ích của tư vấn | Mục 4.6 | Lớn |

Hướng phát triển giữ nguyên định hướng đã chọn: JobPilot phục vụ phía người tìm việc, tin tuyển dụng là dữ liệu tham khảo và dữ liệu cho tư vấn, và hệ thống không có chức năng ứng tuyển hay vai trò nhà tuyển dụng.

## 6.6. Lời kết

Qua đề tài, tác giả xây dựng được một Backend hoàn chỉnh từ dữ liệu tuyển dụng thô đến trợ lý tư vấn có truy xuất, vận hành được trên dữ liệu thật và có kiểm thử. Quan trọng không kém, quá trình viết báo cáo cho thấy cần đo đúng điều mình tuyên bố, đối chiếu tài liệu với mã nguồn và với thực tế chạy, và coi chất lượng dữ liệu là yếu tố quyết định chất lượng tư vấn. Các hạn chế và hướng phát triển ở trên là điểm xuất phát cho bước tiếp theo: bổ sung thực nghiệm cho phần Hybrid RAG trên tin tuyển dụng, làm mới dữ liệu có kiểm soát, và củng cố các thành phần còn mô phỏng.
