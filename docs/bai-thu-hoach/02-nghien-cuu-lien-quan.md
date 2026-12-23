# CHƯƠNG 2. CÁC NGHIÊN CỨU LIÊN QUAN VÀ CÂU HỎI NGHIÊN CỨU

Chương này đặt đề tài vào bối cảnh các nền tảng và nghiên cứu hiện có. Mục 2.1 khảo sát các nền tảng việc làm đang dùng phổ biến. Mục 2.2 điểm lại các nghiên cứu liên quan đến hai bài toán của đề tài. Mục 2.3 giới thiệu ngắn các công nghệ nền tảng. Mục 2.4 chỉ ra khoảng trống đề tài hướng tới. Mục 2.5 nêu các câu hỏi nghiên cứu và cách trả lời chúng. Các nguồn được đánh số theo danh mục ở Chương 7.

## 2.1. Các nền tảng việc làm hiện có

Tác giả khảo sát hai nền tảng việc làm đang được người tìm việc Việt Nam sử dụng: VietnamWorks và ITviec. Thông tin lấy từ trang công khai của từng nền tảng, nên chỉ phản ánh những gì được công bố, không phản ánh toàn bộ chức năng bên trong.

| Nền tảng | Chức năng nổi bật theo trang công khai | Nguồn |
| :--- | :--- | :--- |
| **VietnamWorks** | Tìm việc theo khu vực và ngành nghề; mẫu CV; tra cứu lương; tư vấn nghề nghiệp; danh sách công ty hàng đầu | [14] |
| **ITviec** | Việc làm IT lọc theo thành phố, kỹ năng, vị trí, công ty; đánh giá công ty; báo cáo lương và thị trường tuyển dụng IT; mẫu CV IT; dịch vụ "AI Match" | [15] |

**Nhận xét.** Hai nền tảng này đã gom nhiều tiện ích (tìm việc, CV, lương, đánh giá công ty, tư vấn nghề nghiệp), và ITviec có liệt kê dịch vụ "AI Match" [15]. Tuy vậy, trang công khai mà tác giả khảo sát không mô tả hai điểm sau:

- Cách chuẩn hóa dữ liệu tin tuyển dụng thô (lương, cấp bậc, ngành) trước khi dùng cho thống kê và tìm kiếm.
- Cách một trợ lý hội thoại trả lời câu hỏi nghề nghiệp có kiểm chứng nguồn từ chính dữ liệu tuyển dụng của nền tảng.

Đây là các hệ thống thương mại với mã nguồn đóng, nên đề tài không thể so sánh về hiệu năng, mà chỉ so sánh về phạm vi chức năng công bố.

## 2.2. Các nghiên cứu liên quan

### 2.2.1. Hệ gợi ý việc làm

De Ruijt và Bhulai [8] khảo sát các nghiên cứu về hệ gợi ý việc làm trong hơn một thập kỷ. Họ cho thấy bài toán có tính hai chiều (ứng viên và nhà tuyển dụng cùng có ưu tiên), thời gian ảnh hưởng đến kết quả, và dữ liệu nhấp chuột sẵn có quyết định phương pháp nào được dùng. Gần đây, Zheng và cộng sự [9] đề xuất GIRL, dùng mô hình ngôn ngữ lớn để sinh mô tả công việc phù hợp với CV của ứng viên, huấn luyện bằng học có giám sát rồi tinh chỉnh bằng học tăng cường theo mô hình thưởng đo mức phù hợp giữa CV và công việc.

Hai hướng này tập trung vào bước đối sánh ứng viên với việc làm. Đề tài có module gợi ý dựa trên CV nhưng không đặt trọng tâm vào việc cải tiến thuật toán đối sánh. Điểm cần nhấn mạnh là chất lượng gợi ý và tư vấn phụ thuộc vào chất lượng dữ liệu tin tuyển dụng đầu vào.

### 2.2.2. Chuẩn hóa dữ liệu tuyển dụng

Chuẩn hóa tên chức danh là một bài toán đã được nghiên cứu riêng. Decorte và cộng sự [10] đề xuất JobBERT, bổ sung thông tin đồng xuất hiện của các nhãn kỹ năng trích từ tin tuyển dụng vào mô hình ngôn ngữ để biểu diễn tên chức danh, vượt các bộ mã hóa câu tổng quát trên bài toán chuẩn hóa chức danh, và công bố bộ đánh giá mới.

Hướng này dùng mô hình học máy cho văn bản tiếng Anh. Đề tài chọn cách tiếp cận khác về bản chất: pipeline chuẩn hóa theo luật trong Backend cho dữ liệu tiếng Việt (ví dụ quy đổi lương theo đơn vị "triệu", "tỷ", "nghìn", "k" và theo tiền tệ), có kiểm tra giá trị ngoại lai trước khi thống kê. Cách này đơn giản, dễ kiểm soát và đủ cho quy mô dữ liệu của đề tài, nhưng chưa tổng quát bằng các mô hình học máy (xem mục 5.7.3 về hạn chế).

### 2.2.3. Hạn chế của mô hình ngôn ngữ lớn và RAG

Các mô hình sinh văn bản ngày càng trôi chảy nhưng vẫn có xu hướng tạo ra nội dung không có căn cứ, gọi là hallucination (ảo giác) [3]. Với tư vấn nghề nghiệp, điều này đặc biệt rủi ro vì người dùng có thể ra quyết định dựa trên thông tin sai về lương, yêu cầu tuyển dụng hay xu hướng thị trường.

Lewis và cộng sự [1] đề xuất Retrieval-Augmented Generation (RAG): kết hợp bộ sinh seq2seq với bộ truy xuất lấy đoạn văn từ chỉ mục bên ngoài, cho văn bản cụ thể và đúng thực tế hơn mô hình chỉ dùng tri thức trong tham số. Gao và cộng sự [2] tổng quan RAG theo ba mức (naive, advanced, modular), nêu rằng truy xuất từ nguồn ngoài giúp giảm ảo giác, cập nhật thông tin và truy vết nguồn trả lời. Đây là cơ sở để đề tài chọn RAG làm cơ chế để trợ lý AI trả lời dựa trên dữ liệu tuyển dụng thực.

### 2.2.4. Truy xuất lai: BM25, truy xuất vector và hợp nhất xếp hạng

Chất lượng của RAG phụ thuộc vào bước truy xuất. Có hai nhóm phương pháp:

- **Truy xuất thưa (từ khóa):** BM25 thuộc khung xác suất liên quan (Probabilistic Relevance Framework) và là một trong những thuật toán truy xuất văn bản thành công nhất [4].
- **Truy xuất dày (vector):** Karpukhin và cộng sự [5] cho thấy biểu diễn vector (Dense Passage Retrieval) có thể làm tốt khâu truy xuất, vượt hệ Lucene-BM25 mạnh khoảng 9 đến 19 điểm ở độ chính xác top-20 trên các bộ dữ liệu hỏi đáp mở.

Hai phương pháp này nhìn dữ liệu theo hai cách khác nhau (khớp từ khóa chính xác và khớp ngữ nghĩa). Theo nhận định của tác giả, với tin tuyển dụng, truy vấn thường chứa cả tên kỹ năng, tên công ty cần khớp chính xác lẫn cách diễn đạt tự nhiên cần hiểu ngữ nghĩa, nên kết hợp cả hai là hợp lý. Để hợp nhất hai danh sách xếp hạng, đề tài dùng Reciprocal Rank Fusion (RRF) của Cormack và cộng sự [6]: cộng 1/(k + thứ hạng) của mỗi tài liệu qua các danh sách xếp hạng, với k = 60 trong bài gốc. Các tác giả báo cáo RRF cho kết quả tốt hơn từng hệ riêng lẻ và tốt hơn phương pháp Condorcet Fuse chuẩn trên dữ liệu TREC [6].

### 2.2.5. Đánh giá hệ thống RAG

Es và cộng sự [7] đề xuất Ragas, khung đánh giá RAG không cần đáp án tham chiếu cho mọi chỉ số, bao quát chất lượng của bước truy xuất (tìm được ngữ cảnh liên quan và tập trung), mức độ mô hình dùng ngữ cảnh một cách trung thực, và chất lượng của đầu ra. Đề tài dùng Ragas để đánh giá trợ lý AI (thiết lập ở mục 4.4, kết quả và phân tích ở Chương 5).

## 2.3. Công nghệ nền tảng

| Công nghệ | Vai trò trong đề tài | Mô tả theo tài liệu chính thức | Nguồn |
| :--- | :--- | :--- | :--- |
| **pgvector** | Lưu và tìm kiếm vector embedding trong PostgreSQL | Tiện ích mở rộng mã nguồn mở thêm tìm kiếm tương tự vector cho Postgres; hỗ trợ khoảng cách L2, tích vô hướng, cosine; chỉ mục HNSW và IVFFlat | [11] |
| **ParadeDB / pg_search** | Truy xuất từ khóa BM25 ngay trong PostgreSQL | Tiện ích mở rộng Postgres cung cấp chỉ mục cho tìm kiếm toàn văn và vector với điểm BM25, chạy cùng dữ liệu ứng dụng trong một cơ sở dữ liệu | [12] |
| **LangChain4j** | Xây dựng pipeline RAG, công cụ và hội thoại cho ứng dụng Java | Thư viện mã nguồn mở cho ứng dụng dùng LLM trên JVM, có API thống nhất cho nhiều nhà cung cấp LLM và kho vector, hỗ trợ RAG, tool calling, tích hợp Spring Boot | [13] |

Việc dùng PostgreSQL cho cả dữ liệu nghiệp vụ, vector và BM25 giúp đồng bộ dữ liệu đơn giản hơn, vì không phải duy trì thêm một hệ tìm kiếm riêng.

## 2.4. Khoảng trống và đóng góp của đề tài

Từ khảo sát trên, tác giả xác định các khoảng trống sau:

1. Các nghiên cứu về gợi ý việc làm [8, 9] và chuẩn hóa chức danh [10] giải quyết từng bài toán riêng lẻ, chưa cho thấy một Backend tích hợp từ dữ liệu thô đến tư vấn.
2. Các nền tảng thương mại [14, 15] cung cấp nhiều tiện ích nhưng không công bố cách chuẩn hóa dữ liệu hay cách bảo đảm câu trả lời của trợ lý dựa trên dữ liệu tuyển dụng.
3. Các thành phần của Hybrid RAG đã có sẵn trong tài liệu [1, 4–6] và công cụ [11–13], nhưng việc ghép chúng thành một pipeline vận hành được trên dữ liệu tuyển dụng tiếng Việt, kèm đánh giá bằng Ragas, cần được thực hiện và kiểm chứng.

| Tiêu chí | Gợi ý/đối sánh việc làm [8, 9] | Chuẩn hóa chức danh [10] | Nền tảng thương mại [14, 15] | **JobPilot (đề tài)** |
| :--- | :--- | :--- | :--- | :--- |
| Chuẩn hóa dữ liệu thô thành dữ liệu chuẩn | Không phải trọng tâm | Có (chức danh, tiếng Anh) | Không công bố | Có, pipeline tự động chuẩn hóa lương, loại hình và cấp bậc rồi nạp vào bảng chuẩn |
| Trả lời hội thoại có truy xuất từ dữ liệu tuyển dụng | Không | Không | Không công bố | Có, Hybrid RAG trên ba kho vector |
| Truy xuất lai (vector + BM25 + RRF) | Không | Không | Không công bố | Có |
| Đánh giá định lượng chất lượng RAG | Không áp dụng | Không áp dụng | Không công bố | Có, bằng Ragas |
| Mã nguồn, quy trình có thể kiểm tra | Tùy bài | Công bố mô hình và bộ đánh giá | Đóng | Có, trong repo của đề tài |

Ghi chú: cột "Không công bố" nghĩa là tác giả không tìm thấy mô tả công khai, chứ không khẳng định nền tảng đó không có chức năng. Nội dung cột JobPilot dựa trên mã nguồn và kết quả đánh giá của tác giả, trình bày ở Chương 3 và 5.

**Đóng góp của đề tài:** hiện thực và kiểm chứng một Backend tích hợp, nối pipeline chuẩn hóa dữ liệu tuyển dụng tiếng Việt với trợ lý AI dùng Hybrid RAG, và đánh giá chất lượng bằng bộ chỉ số Ragas.

## 2.5. Câu hỏi nghiên cứu

Từ hai bài toán đã định nghĩa ở mục 1.4 và khoảng trống ở mục 2.4, đề tài đặt hai câu hỏi nghiên cứu:

- **CH1.** Làm thế nào để chuẩn hóa dữ liệu tuyển dụng thô, không đồng nhất, thành dữ liệu chuẩn đủ tin cậy cho tìm kiếm và thống kê?
- **CH2.** Làm thế nào để một trợ lý AI tư vấn nghề nghiệp trả lời dựa trên dữ liệu đó, thay vì chỉ dựa vào kiến thức có sẵn của mô hình?

| Câu hỏi | Phương pháp (Chương 3) | Dữ liệu và cách đo (Chương 4) | Kết quả (Chương 5) |
| :--- | :--- | :--- | :--- |
| CH1 | Pipeline chuẩn hóa theo luật, nạp theo khóa và mã băm nội dung (mục 3.4) | Ba nguồn tuyển dụng cùng dữ liệu cũ; kiểm thử đơn vị; chạy lặp pipeline; tỷ lệ tin có lương đọc được (mục 4.1 đến 4.3) | Mục 5.3, 5.4, 5.7 |
| CH2 | Hybrid RAG: định tuyến, vector + BM25 + RRF, reranker, chỉ dẫn hệ thống và công cụ (mục 3.5, 3.6) | Bộ 100 câu hỏi và bốn chỉ số Ragas [7] (mục 4.4) | Mục 5.5, 5.8 |

## 2.6. Tóm tắt chương

Các nền tảng việc làm khảo sát đã gom nhiều tiện ích và bắt đầu có dịch vụ AI, nhưng không công bố cách chuẩn hóa dữ liệu hay cách kiểm soát độ tin cậy của câu trả lời. Các nghiên cứu học thuật cung cấp nền tảng cho từng thành phần: RAG để giảm ảo giác, BM25 và truy xuất vector cho hai cách khớp thông tin, RRF để hợp nhất xếp hạng và Ragas để đánh giá. Đề tài ghép các thành phần này thành một Backend vận hành được trên dữ liệu tuyển dụng, nội dung được định nghĩa cụ thể ở mục 1.4 đến 1.10.
