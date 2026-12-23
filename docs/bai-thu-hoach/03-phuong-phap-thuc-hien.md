# CHƯƠNG 3. PHƯƠNG PHÁP THỰC HIỆN

Chương này trình bày phương pháp mà đề tài sử dụng để giải quyết hai bài toán ở mục 1.4. Mục 3.1 mô tả kiến trúc tổng thể của Backend. Mục 3.2 và 3.3 trình bày bảo mật, xử lý lỗi và các module nghiệp vụ. Mục 3.4 và 3.5 trình bày phương pháp cho bài toán A (chuẩn hóa dữ liệu và đồng bộ chỉ mục). Mục 3.6 trình bày phương pháp cho bài toán B (Hybrid RAG và trợ lý AI). Mục 3.7 trình bày dịch vụ gợi ý việc làm. Dữ liệu, kiểm thử và thiết lập đánh giá nằm ở Chương 4. Tên lớp và tham số lấy từ mã nguồn Backend; các giá trị mặc định có thể đổi bằng biến môi trường.

## 3.1. Kiến trúc tổng thể

### 3.1.1. Các thành phần và luồng xử lý

```text
                    ┌───────────────────────────────┐
  Frontend ───────► │ Spring Security filter chain  │  CORS, JWT filter, 401 khi chưa đăng nhập
 (REST/JSON, SSE)   └───────────────┬───────────────┘
                                    │
                    ┌───────────────▼───────────────┐
                    │ Rate-limit interceptor        │  chỉ cho /api/chatbot/**  (429)
                    └───────────────┬───────────────┘
                                    │
   ┌─────────────┬──────────────────┼──────────────────┬──────────────┐
   │ auth, user  │ job, company     │ cv, savedjob,    │ chatbot      │
   │             │ + salary insights│ savedjob, recomm.│ (Hybrid RAG) │
   └──────┬──────┴────────┬─────────┴────────┬─────────┴──────┬───────┘
          │  Service (@Transactional)  ──►  Repository / JdbcTemplate  │
          └────────────────────────────┬────────────────────────┘     │
                                       ▼                              ▼
                      PostgreSQL/ParadeDB (public.*)        OpenRouter (chat, embedding)
                      pgvector + pg_search                   Reranker cục bộ (tùy chọn)
                                       ▲
   Tác vụ nền (@Scheduled):  crawler.* ──► CrawlerNormalizationService ──► public.* ──► RAG sync ──► rag_*_embeddings
```

Mỗi request đi qua ba lớp theo thứ tự: bộ lọc bảo mật (xác thực JWT), bộ chặn giới hạn tần suất (chỉ áp cho chatbot), rồi mới tới Controller. Tác vụ nền chạy độc lập với request: pipeline chuẩn hóa nạp dữ liệu vào `public.*`, sau đó đồng bộ embedding sang các bảng vector mà chatbot truy xuất.

### 3.1.2. Tổ chức theo module

Mã nguồn (107 tệp Java, khoảng 9.400 dòng) được tổ chức theo chức năng (package by feature) trong `com.jobportal.modules`. Mỗi module tự chứa Controller, Service, Repository, DTO và thực thể của riêng nó; phần dùng chung nằm ở `common` và `security`.

| Module | Trách nhiệm | Lớp tiêu biểu |
| :--- | :--- | :--- |
| `auth`, `user` | Đăng ký, đăng nhập, Google Sign-In, tài khoản | `AuthService`, `GoogleTokenVerifier` |
| `job` | Tin tuyển dụng, thống kê lương | `JobService`, `SalaryInsightsService` |
| `company` | Thư mục công ty có bộ lọc và facet | `CompanyService`, `CompanySpecifications` |
| `cv` | CV của người dùng, mẫu CV, trích xuất từ PDF | `CvService`, `CvExtractionAgnosticService` |
| `savedjob` | Việc làm đã lưu | `SavedJobService` |
| `recommendation` | Gợi ý việc làm theo CV | `JobRecommendationService`, `JobMatchScorer` |
| `crawler` | Chuẩn hóa dữ liệu thô sang dữ liệu chuẩn | `CrawlerNormalizationService`, `CrawlerPipelineService` |
| `chatbot` | Hybrid RAG, trợ lý AI, công cụ cho CV, rate limit | `ChatbotController`, `HybridContentRetriever`, `ContextAwareContentRetriever` |
| `common`, `security` | Xử lý lỗi, phân trang, JWT, người dùng hiện tại | `GlobalExceptionHandler`, `JwtTokenProvider`, `CurrentUserService` |

Quy ước chung được áp dụng nhất quán:

- **Phân tầng:** Controller chỉ nhận request và gọi Service; Service chứa nghiệp vụ và ranh giới giao dịch; Repository truy cập dữ liệu. Service đọc dữ liệu dùng `@Transactional(readOnly = true)`.
- **DTO:** Controller trả về DTO (ví dụ `JobResponse`, `CompanyResponse`), không trả thực thể JPA.
- **Phân trang theo offset:** `OffsetBasedPageRequest` nhận `offset` và `limit`; `JobService.clampLimit` ép `limit` vào khoảng 1 đến 100, nên client không thể yêu cầu trang quá lớn.
- **Cấu hình:** tham số lấy từ `application.properties` và biến môi trường; riêng các bí mật không có giá trị mặc định.

### 3.1.3. Bối cảnh Frontend và cơ sở dữ liệu (nói sơ lược)

**Frontend** là ứng dụng Next.js gọi REST API ở các endpoint nêu trong mục 1.8, gửi JWT trong tiêu đề `Authorization: Bearer`. Backend không phụ thuộc vào Frontend; CORS chỉ cho phép các origin cấu hình sẵn.

**Cơ sở dữ liệu** là PostgreSQL 15 (ParadeDB) với hai nhóm bảng. Nhóm nghiệp vụ gồm người dùng, vai trò, tin tuyển dụng, công ty, CV và các bảng con, việc làm đã lưu. Nhóm RAG gồm ba bảng vector (`rag_hr_embeddings`, `rag_job_embeddings`, `rag_historical_job_embeddings`) cùng các bảng theo dõi trạng thái đồng bộ. Schema được quản lý bằng 13 migration Flyway:

| Migration | Nội dung |
| :--- | :--- |
| V1–V3 | Tạo schema, dữ liệu mẫu, chỉ mục |
| V4 | Bật pgvector |
| V5, V7, V8 | Bảng dữ liệu thô `crawler.*`, tách khỏi dữ liệu chuẩn, hoàn thiện chỉ mục |
| V6, V9 | Theo dõi đồng bộ RAG tăng dần, kho vector cho tin lịch sử |
| V10, V11 | Full-Text Search của PostgreSQL, chỉ mục BM25 bằng pg_search |
| V12 | Schema CV Builder |
| V13 | Xóa bảng `applications` (bỏ chức năng ứng tuyển) |

## 3.2. Bảo mật và xử lý lỗi

### 3.2.1. Xác thực bằng JWT

- **Phát hành token.** `JwtTokenProvider` tạo JWT với `subject` là mã người dùng, ký HS256 bằng khóa bí mật, thời hạn mặc định 7 ngày (`jwt.expiration = 604800000` ms). Khóa phải dài ít nhất 32 byte; điều này được kiểm tra khi khởi động, nên khóa yếu làm ứng dụng dừng ngay thay vì lỗi ở lần đăng nhập đầu tiên.
- **Xác minh mỗi request.** `JwtAuthenticationFilter` đọc tiêu đề `Authorization: Bearer <token>`, kiểm tra chữ ký và hạn, nạp lại người dùng từ cơ sở dữ liệu theo mã trong token rồi đặt vào `SecurityContext`. Token sai hoặc hết hạn không gây lỗi ở bộ lọc; request đi tiếp như request ẩn danh và bị chặn ở bước phân quyền.
- **Stateless.** Phiên làm việc ở chế độ `STATELESS`, CSRF tắt (hợp lý vì không dùng cookie phiên), truy cập trái phép trả `401` thay vì `403`.

### 3.2.2. Đăng ký, đăng nhập và Google Sign-In

- **Đăng ký:** email được chuẩn hóa (cắt khoảng trắng, chữ thường), từ chối nếu đã tồn tại; mật khẩu băm BCrypt; tài khoản mới nhận vai trò `ROLE_CANDIDATE`.
- **Đăng nhập:** xác thực qua `AuthenticationManager`; mọi lỗi xác thực trả cùng một thông báo "sai email hoặc mật khẩu" nên không lộ việc email có tồn tại hay không.
- **Google Sign-In:** `GoogleTokenVerifier` gửi ID token tới endpoint `tokeninfo` của Google rồi kiểm tra ba điều kiện: email có giá trị, `email_verified` đúng, và `aud` trùng `google.client-id` của JobPilot. Thiếu một điều kiện thì từ chối; nếu chưa cấu hình client ID thì trả `503` (vì khi đó không thể kiểm tra `aud`, token cấp cho ứng dụng khác sẽ lọt qua). Lần đầu đăng nhập Google, hệ thống tự tạo tài khoản với mật khẩu ngẫu nhiên.

### 3.2.3. Phân quyền và cô lập dữ liệu người dùng

Chính sách truy cập khai báo trong `SecurityConfig` theo nguyên tắc mặc định chặn (`anyRequest().authenticated()`), chỉ mở công khai: `/api/auth/**`, `/api/jobs/**`, `/api/companies/**`, `/api/chatbot/**` (trừ `/history`), `GET /api/cvs/templates` và tài liệu Swagger.

Việc cô lập dữ liệu dựa vào `CurrentUserService`, lấy người dùng từ `SecurityContext` do JWT thiết lập; Backend **không bao giờ tin mã người dùng gửi qua đường dẫn hoặc thân request**. Các service CV và việc làm đã lưu đều nhận mã chủ sở hữu và lọc theo đó. Khi người dùng truy cập tài nguyên của người khác, hệ thống trả `404` thay vì `403`, để không tiết lộ tài nguyên đó có tồn tại. Ngoại lệ duy nhất là endpoint gợi ý việc làm theo CV, vẫn trả `403` khi CV không thuộc về người gọi; điểm lệch này được nêu ở mục 5.10.

### 3.2.4. Giới hạn tần suất và kích thước đầu vào cho chatbot

`ChatbotRateLimitInterceptor` áp cho các endpoint chatbot, đếm theo hai cửa sổ cố định (1 phút và 1 ngày) trong bộ nhớ:

| Đối tượng | Khóa đếm | Mỗi phút | Mỗi ngày |
| :--- | :--- | :---: | :---: |
| Khách | Địa chỉ IP | 10 | 50 |
| Người đăng nhập | Mã người dùng | 20 | 300 |

Vượt hạn mức, Backend trả `429` kèm tiêu đề `Retry-After` (số giây phải chờ). Kích thước đầu vào cũng bị chặn: tin nhắn tối đa 4.000 ký tự, nội dung CV hoặc đoạn cần viết lại tối đa 20.000 ký tự. Tên cuộc hội thoại do client gửi phải khớp mẫu `[A-Za-z0-9_:.-]{1,128}`, nếu không sẽ bị bỏ.

### 3.2.5. Xử lý lỗi tập trung

`GlobalExceptionHandler` (`@RestControllerAdvice`) đổi mọi ngoại lệ thoát khỏi Controller thành một dạng phản hồi lỗi thống nhất:

| Ngoại lệ | Mã trả về | Ghi chú |
| :--- | :---: | :--- |
| Lỗi nghiệp vụ (`BadRequestException`, `NotFoundException`, `UnauthorizedException`, `ApiException`) | Mã của lỗi | Dùng thông báo của lỗi |
| Dữ liệu vào không hợp lệ (Bean Validation) | 400 | Kèm danh sách lỗi theo trường |
| `AccessDeniedException` / `AuthenticationException` | 403 / 401 | Thông báo mặc định |
| `DataIntegrityViolationException` | 409 | Chi tiết chỉ ghi log |
| Mọi lỗi khác | 500 | Thông báo chung, chi tiết chỉ ghi log |

Với lỗi 5xx, nguyên nhân chỉ được ghi vào log, không trả về client, nên không lộ thông tin nội bộ như câu SQL hay đường dẫn tệp.

## 3.3. Các module nghiệp vụ

### 3.3.1. Tin tuyển dụng

`JobService.searchJobs` nhận các bộ lọc từ khóa, địa điểm, loại hình, cấp bậc và cờ `includeExpired`, rồi chuyển cho truy vấn JPQL trong `JobRepository`:

- **Từ khóa** so khớp không phân biệt hoa thường (`LIKE`) trên tiêu đề, mô tả, tên công ty và ngành. Địa điểm so khớp trên thành phố và địa chỉ.
- **Trạng thái hiển thị:** chỉ hiện tin `PUBLISHED` và `CLOSED`; tin `DRAFT` (thu thập dở dang) và tin đã xóa mềm không bao giờ hiện. Mặc định chỉ trả tin còn hạn; khi `includeExpired` bật, tin hết hạn được trả thêm nhưng xếp sau tin còn hạn. Mỗi tin trả về kèm cờ `expired`; vì hệ thống không nhận hồ sơ ứng tuyển, tin hết hạn vẫn hữu ích để tham khảo mức lương và yêu cầu.
- **Công ty đã xóa** cũng làm tin ẩn đi.
- Chi tiết tin truy cập được theo mã hoặc theo slug.

Tìm kiếm trong bảng tin tuyển dụng dùng `LIKE` đơn giản; khả năng tìm kiếm ngữ nghĩa và BM25 chỉ dành cho trợ lý AI (mục 3.6).

### 3.3.2. Công ty

`CompanyService` có hai chế độ liệt kê. Chế độ đơn giản (`listCompanies`) hỗ trợ tìm kiếm và cờ `completeOnly` để ẩn các công ty thiếu hồ sơ (mô tả, ngành, trụ sở, quy mô). Chế độ thư mục (`getDirectory`) dùng `CompanySpecifications` (JPA Specification) để lọc theo ngành, quy mô, khu vực, trạng thái đang tuyển và sắp xếp, đồng thời trả về **facet**: số công ty khớp theo từng ngành, nhóm quy mô và khu vực. Để facet có ích, mỗi facet được đếm với bộ lọc của chính nó bị bỏ đi (ví dụ đếm theo ngành thì bỏ điều kiện ngành), nên người dùng thấy được số kết quả nếu chọn thêm một giá trị. Giá trị ngành thô có thể ghép nhiều ngành, nên được tách rồi quy về danh sách ngành chuẩn (`CompanyIndustries`) trước khi đếm. Mỗi công ty trả kèm các tin đang mở và tổng số tin hiển thị.

### 3.3.3. CV và việc làm đã lưu

- **CV:** `CvService` thực hiện tạo, đọc, sửa, xóa mềm, tất cả gắn với chủ sở hữu. Khi cập nhật, các danh sách con (kỹ năng, kinh nghiệm, dự án, học vấn, chứng chỉ, mạng xã hội) được xóa rồi ghi lại từ DTO, để dữ liệu mới thay thế hoàn toàn dữ liệu cũ. Kết quả được ánh xạ sang DTO ngay trong giao dịch để các tập con lazy đã được nạp.
- **Việc làm đã lưu:** `SavedJobService` từ chối lưu trùng, và cũng chỉ cho xóa mục của chính mình.

### 3.3.4. Trích xuất thông tin từ CV dạng PDF

`CvExtractionAgnosticService` biến một tệp PDF thành dữ liệu CV có cấu trúc theo các bước: (1) kiểm tra tệp có nội dung và đuôi `.pdf`; (2) đọc văn bản bằng Apache PDFBox qua LangChain4j, loại ký tự điều khiển; (3) ghép vào một prompt yêu cầu mô hình chỉ trả về một khối JSON theo mẫu định sẵn, trong đó có quy tắc phân biệt rõ kinh nghiệm làm thuê với dự án cá nhân; (4) tách khối JSON bằng biểu thức chính quy (có phương án dự phòng khi mô hình trả JSON thuần); (5) đọc thành DTO với cấu hình bỏ qua khóa lạ để mô hình bịa thêm trường không làm hỏng việc đọc.

Lỗi được phân loại theo nguyên nhân: tệp rỗng, không phải PDF hoặc PDF ảnh/scan (không có chữ) trả `400` kèm hướng dẫn người dùng; lỗi do mô hình hoặc đọc JSON trả `500` với thông báo chung. Cách này gọi là "agnostic" vì không phụ thuộc mô hình cụ thể, chỉ cần mô hình tuân thủ định dạng JSON.

## 3.4. Pipeline chuẩn hóa dữ liệu (bài toán A)

### 3.4.1. Luồng xử lý

Dữ liệu thô do crawler riêng thu thập và được nạp vào schema `crawler` trước khi pipeline chạy; nguồn dữ liệu và cách nạp được mô tả ở mục 4.1.

**Luồng xử lý.** `CrawlerPipelineService.runPipeline` chạy tuần tự hai bước: chuẩn hóa dữ liệu thô, rồi (nếu bật) đồng bộ embedding. Bên trong bước chuẩn hóa, `CrawlerNormalizationService.normalizeAndUpsert` thực hiện:

1. Ghi một dòng trạng thái `RUNNING` vào bảng `crawler_normalization_runs` để theo dõi lượt chạy.
2. Đọc toàn bộ công ty thô từ `crawler.companies` và nạp vào `public.companies` (upsert).
3. Đọc tin tuyển dụng thô từ `crawler.jobs`. Với tin nào tham chiếu một công ty chưa có, tạo **công ty giữ chỗ** (placeholder) từ tên công ty, đánh dấu đã suy ra từ tin tuyển dụng, để tin không bị mất khóa ngoại.
4. Chuẩn hóa từng tin (mục 3.4.2) rồi nạp vào `public.jobs` theo lô (upsert).
5. Cập nhật dòng trạng thái thành `COMPLETED` kèm số liệu, hoặc `FAILED` kèm thông báo lỗi nếu có ngoại lệ.

### 3.4.2. Quy tắc chuẩn hóa từng trường

| Trường | Quy tắc |
| :--- | :--- |
| **Lương** | Tách mọi số trong chuỗi, hiểu dấu phân cách hàng nghìn (`1.000`, `1,000`) và dấu thập phân, lấy số nhỏ nhất và lớn nhất làm khoảng lương. Nhận ra đơn vị: "triệu/million" nhân 10⁶, "tỷ/billion" nhân 10⁹, "nghìn/ngàn/k" nhân 10³. Tiền tệ là USD nếu chuỗi có "usd" hoặc `$`, ngược lại là VND. Không nhân thêm nếu số đã ở dạng đầy đủ |
| **Loại hình** | Bỏ dấu, nhận dạng cụm từ để quy về `FULL_TIME`, `PART_TIME`, `INTERNSHIP`, `FREELANCE`, `REMOTE`; giá trị lạ được chuyển thành mã chữ hoa |
| **Cấp bậc** | Bỏ dấu, chữ hoa, thay ký tự đặc biệt bằng `_` (ví dụ "Trưởng nhóm" thành `TRUONG_NHOM`), cắt tối đa 50 ký tự |
| **Địa điểm** | Giữ nguyên chuỗi gốc làm địa chỉ; thành phố là phần đầu trước dấu `,`, `;` hoặc `\|` |
| **Trạng thái** | `CLOSED` nếu hạn nộp đã qua; `DRAFT` nếu cả mô tả lẫn yêu cầu đều trống (lần thu thập hỏng); còn lại `PUBLISHED` |
| **Slug** | Tên không dấu nối bằng gạch ngang, cộng 12 ký tự đầu của SHA-256 trên (nguồn, mã ngoài), nên ổn định giữa các lần chạy và không trùng |
| **Khóa công ty** | Tên công ty bỏ dấu, chữ thường, gộp khoảng trắng; dùng để ghép tin với công ty |

Ba ví dụ lương đã có kiểm thử đơn vị: "10 - 15 triệu" cho khoảng 10.000.000 đến 15.000.000 VND; "10000000 - 15000000 triệu" không bị nhân thêm lần nữa vì số đã ở dạng đầy đủ; "1,000 - 2,500 USD" cho khoảng 1.000 đến 2.500 USD. Quy tắc `DRAFT` cũng có kiểm thử riêng: một tin chỉ có tiêu đề, nếu không đặt trạng thái riêng, sẽ ở trạng thái "đang mở" mãi vì không có hạn nộp.

### 3.4.3. Tính an toàn khi chạy lặp

- **Bất biến khi chạy lại (idempotent):** nạp theo khóa (`source`, `external_id`); mỗi bản ghi mang mã băm nội dung (`source_content_hash`), và câu lệnh upsert chỉ cập nhật khi mã băm, công ty hoặc trạng thái đổi. Chạy lại trên dữ liệu không đổi không tạo bản ghi trùng cũng không ghi lại bản ghi cũ.
- **Không chạy chồng:** cờ `AtomicBoolean` ở cả bước chuẩn hóa lẫn toàn pipeline; lượt chạy thứ hai khi lượt đầu chưa xong sẽ bị bỏ qua.
- **Kiểm tra cấu hình:** tên schema và bảng nguồn lấy từ cấu hình phải khớp mẫu định danh SQL hợp lệ, và bảng nguồn phải tồn tại, nếu không lượt chạy báo lỗi thay vì chạy câu lệnh nguy hiểm.
- **Theo dõi:** mỗi lượt chạy có một dòng trạng thái để truy vết.

### 3.4.4. Lập lịch và cờ bật tắt

Pipeline mặc định **tắt** (`crawler.pipeline.enabled=false`) để tránh gọi dịch vụ embedding tốn phí ngoài ý muốn. Khi bật, nó chạy theo `cron` (mặc định mỗi 15 phút) và có thể chạy một lần khi khởi động (`run-on-start`). Cờ `sync-rag` quyết định có tiếp tục đồng bộ embedding sau khi chuẩn hóa hay không. Mọi ngoại lệ trong lượt chạy theo lịch được bắt và ghi log, không làm dừng bộ lập lịch.

### 3.4.5. Thống kê lương trên dữ liệu chuẩn

`SalaryInsightsService` dùng chính dữ liệu đã chuẩn hóa để tính thống kê, với các biện pháp chống méo:

- Mỗi tin có lương được quy về **một con số triệu đồng/tháng**: lấy trung bình của các giá trị dương trong (`salary_min`, `salary_max`), chia cho 10⁶ nếu giá trị từ 100.000 trở lên.
- Con số nằm ngoài khoảng 1 đến 200 triệu/tháng bị loại (coi là nhập sai, ví dụ "800 đồng" hoặc "500 triệu").
- Với mỗi nhóm cấp bậc và ngành, trả về số tin, **trung vị và hai tứ phân vị** (25% và 75%, nội suy tuyến tính). Nhóm cấp bậc cần ít nhất 3 tin, nhóm ngành cần ít nhất 5 tin, và chỉ giữ tối đa 12 ngành đông tin nhất; cấp bậc được xếp theo thứ tự từ thực tập sinh đến giám đốc.
- `jobsNearSalary` tìm các tin có lương lệch không quá 20% (tối thiểu 3 triệu) so với mức mong muốn, xếp tin còn hạn trước rồi tới tin gần mức nhất.

Việc dùng trung vị và tứ phân vị thay vì trung bình giúp thống kê ít bị kéo lệch bởi vài tin có lương bất thường còn sót lại.

## 3.5. Đồng bộ chỉ mục RAG

### 3.5.1. Kho tin đang mở và kho tin lịch sử

`IncrementalRagSyncService` đồng bộ tin đang mở từ `public.jobs` (kèm thông tin công ty) sang bảng `rag_job_embeddings`. `HistoricalJobRagSyncService` làm tương tự cho tin đã đóng hoặc quá hạn, sang bảng `rag_historical_job_embeddings`. Tách hai kho để trợ lý không đưa tin cũ như thể còn tuyển.

Điều kiện chọn tin đang mở: chưa xóa, trạng thái `PUBLISHED`, và chưa quá hạn; tin lịch sử là tin `CLOSED` hoặc đã quá hạn. Mỗi tin được dựng thành một văn bản có cấu trúc (tiêu đề, ngành, công ty, lương gốc và lương chuẩn hóa, địa điểm, kinh nghiệm, cấp bậc, loại hình, hạn nộp, kỹ năng, mô tả, yêu cầu, quyền lợi) cùng metadata (mã nguồn, slug, đường dẫn).

### 3.5.2. Cơ chế tăng dần

1. Tính mã băm nội dung của từng tài liệu nguồn và so với mã băm đã lưu trong bảng vector, từ đó phân loại **thêm mới**, **cập nhật**, **không đổi**.
2. Chỉ nhúng (embedding) các tài liệu thêm mới hoặc đổi, theo lô (mặc định 64, giới hạn tối đa 500), và ghi bằng upsert. Tài liệu không đổi không tốn lượt gọi API.
3. Xóa vector của tài liệu không còn trong nguồn (mặc định bật `delete-stale`), chỉ khi đã đọc được bảng nguồn.
4. Ghi kết quả (đã thêm, cập nhật, giữ nguyên, xóa) vào bảng `rag_sync_runs`; trạng thái từng kho nằm trong `rag_index_state` (`IMPORTING`, `READY`, `FAILED`).

Hai chốt chặn tránh xóa nhầm dữ liệu: nếu `public.jobs` chưa sẵn sàng hoặc không có tin đang mở nào thì dịch vụ **từ chối chạy** thay vì xóa sạch kho vector (trừ khi bật `allow-empty-source` rõ ràng); và kho chỉ bị dựng lại từ đầu khi nguồn chỉ mục thay đổi.

### 3.5.3. Kho tri thức nhân sự

Kho này lưu kiến thức viết CV và quy tắc ATS, nạp từ các tệp trong `rag-data/raw/hr_rules` và `ats_guides`. Tài liệu Markdown được chia theo phần (`##`, `###`) và mỗi đoạn kèm khoảng 12% phần đệm từ đoạn kề để giữ ngữ cảnh. Việc nạp chỉ chạy khi kho chưa ở trạng thái `READY`, nên khởi động lại ứng dụng không nhúng lại từ đầu.

## 3.6. Hybrid RAG và trợ lý AI (bài toán B)

### 3.6.1. Luồng tổng thể

```text
 Câu hỏi q ──► làm sạch (bỏ khối JSON CV dài)
          ──► ContextAwareContentRetriever: chấm điểm tín hiệu → chọn tuyến
                   │
      ┌────────────┼──────────────────────┐
      ▼            ▼                      ▼
   Kho HR      Kho tin đang mở        Kho tin lịch sử
   vector      vector + BM25          vector + BM25
      │         └─► RRF có trọng số     └─► RRF có trọng số
      ▼            ▼                      ▼
   Reranker    Reranker                Reranker        (lỗi hoặc tắt: giữ thứ hạng cũ)
      └────────────┴──────────┬───────────┘
                              ▼
           Gộp xen kẽ, khử trùng, cắt còn tối đa 10 đoạn ngữ cảnh E
                              ▼
   LangChain4j AiServices: system prompt + E + lịch sử hội thoại + công cụ ──► mô hình chat ──► câu trả lời
```

### 3.6.2. Định tuyến câu hỏi

`ContextAwareContentRetriever` chấm điểm câu hỏi theo ba tập từ khóa tín hiệu: nhân sự/CV (ví dụ "cv", "ats", "đánh giá cv"), việc làm (ví dụ "việc làm", "lương", "tuyển dụng") và lịch sử (ví dụ "xu hướng", "đã đóng", "thống kê"). Từ khóa nhiều chữ được tính 2 điểm, từ đơn 1 điểm. Quy tắc chọn tuyến:

- Có điểm lịch sử: chỉ lịch sử nếu không có tín hiệu khác; kết hợp với kho tin đang mở nếu có tín hiệu việc làm; kết hợp với kho nhân sự nếu chỉ có tín hiệu nhân sự.
- Không có điểm lịch sử: nếu cả hai điểm nhân sự và việc làm đều bằng 0 thì dùng cả hai kho; nếu một bên cao hơn bên kia ít nhất một ngưỡng chênh lệch (mặc định 1) thì chọn bên đó; ngược lại dùng cả hai.

Trước khi chấm điểm, câu hỏi được làm sạch: khối JSON CV dài bị cắt bỏ (chỉ giữ phần chỉ thị của người dùng), và câu dài quá 600 ký tự chỉ giữ 250 ký tự đầu và cuối, để nội dung CV không làm lệch điểm tín hiệu và kết quả tìm kiếm vector. Kết quả từ các kho được **gộp xen kẽ** (round-robin) rồi khử trùng theo (loại nguồn, mã nguồn), nhờ đó kho nhân sự không chiếm hết chỗ trước khi cắt còn tối đa 10 đoạn. Với câu hỏi về Java có thêm một bước lọc theo metadata cho các đoạn từ kho nhân sự. Mỗi lần truy xuất ghi lại một bản **vết** (tuyến chọn, điểm tín hiệu, số kết quả mỗi kho, số bản trùng đã loại) để giải thích quyết định và phục vụ đánh giá.

Cách định tuyến bằng từ khóa này đơn giản, nhanh và không tốn lượt gọi mô hình, nhưng phụ thuộc vào danh sách từ khóa do tác giả viết tay (xem hạn chế ở mục 5.10).

### 3.6.3. Truy xuất lai trong từng kho

Tham số mặc định lấy từ `application.properties`:

| Kho | Cách truy xuất | Số ứng viên | Điểm tối thiểu (vector) | Giữ lại sau rerank |
| :--- | :--- | :---: | :---: | :---: |
| Nhân sự | Chỉ vector | 24 | 0,60 | 8 |
| Tin đang mở | Vector + BM25, hợp nhất RRF | 18 (BM25: 24) | 0,55 | 6 |
| Tin lịch sử | Vector + BM25, hợp nhất RRF | 24 (BM25: 24) | 0,50 | 8 |

**Nhánh vector:** nhúng câu hỏi bằng mô hình `openai/text-embedding-3-small` (1.536 chiều) qua OpenRouter, rồi tìm theo độ tương tự trong pgvector, bỏ kết quả dưới ngưỡng điểm.

**Nhánh từ khóa (BM25):** `PostgresFullTextContentRetriever` truy vấn chỉ mục pg_search trên cùng bảng vector, chấm điểm BM25 trên ba trường: tiêu đề (nhân hệ số 3,0), tên công ty (1,4) và toàn văn. Nếu truy vấn BM25 lỗi, nó chuyển sang Full-Text Search gốc của PostgreSQL (`websearch_to_tsquery` với cấu hình `simple` trên văn bản đã bỏ dấu, xếp hạng `ts_rank_cd`); nếu cả hai lỗi thì trả danh sách rỗng và hệ thống tiếp tục chỉ bằng nhánh vector.

**Hợp nhất RRF có trọng số:** `HybridContentRetriever` cộng điểm cho mỗi tài liệu qua hai danh sách xếp hạng theo công thức

> điểm(d) = Σ  w / (k + hạng(d))

với *k* = 60 (giá trị của bài gốc [6]), hạng tính từ 1, trọng số vector *w* = 1,0 và trọng số từ khóa *w* = 1,2. Trọng số từ khóa cao hơn một chút vì với tin tuyển dụng, tên kỹ năng, tên công ty và chức danh cần khớp chính xác. Tài liệu xuất hiện ở cả hai danh sách được cộng điểm cả hai lần; khi bằng điểm, tài liệu thấy trước được xếp trước; trùng lặp được loại theo mã nguồn. Nếu một nhánh lỗi, kết quả vẫn trả về từ nhánh còn lại và có cảnh báo trong log. Hai trọng số và *k* là tham số cấu hình, chưa được tinh chỉnh bằng thực nghiệm (xem mục 5.10).

**Reranker (tùy chọn):** `RerankContentRetriever` gửi câu hỏi và các đoạn ứng viên tới một dịch vụ cục bộ qua HTTP, nhận lại thứ tự mới và giữ các đoạn đầu. Thời gian chờ kết nối 1,5 giây, đọc 2,5 giây. Nếu dịch vụ tắt, lỗi hoặc trả về rỗng, hệ thống giữ thứ hạng trước đó và cắt còn số đoạn quy định, nên reranker ngừng hoạt động không làm hỏng yêu cầu.

### 3.6.4. Sinh câu trả lời

Trợ lý được dựng bằng `AiServices` của LangChain4j với giao diện `CvAiService` có hai điểm vào: `chat` (hội thoại thường) và `chatWithCv` (kèm hướng dẫn phân tích CV, dùng khi người dùng đang mở một CV). Cả hai dùng cùng một mô hình chat qua OpenRouter (mặc định `google/gemma-3-12b-it`), nhiệt độ 0 để câu trả lời ổn định, và cùng bộ truy xuất ở trên. Câu hỏi và lịch sử hội thoại được ghép với các đoạn ngữ cảnh *E* do LangChain4j chèn vào prompt.

**Bộ nhớ hội thoại.** Mỗi định danh hội thoại có cửa sổ 20 tin nhắn gần nhất, lưu trong bộ nhớ tiến trình. Định danh do Backend suy ra từ JWT, không lấy từ client: người đăng nhập dùng `user-<id>` (hoặc `user-<id>:<tên cuộc trò chuyện>` cho cuộc trò chuyện phụ như chấm điểm CV); khách dùng `anon-<mã ngẫu nhiên của trình duyệt>`, và nếu không có mã hợp lệ thì dùng bộ nhớ dùng một lần. Hai tiền tố `user-` và `anon-` ngăn hai không gian tên đụng nhau. Điều này được kiểm thử riêng (mục 4.3).

**Chỉ dẫn hệ thống (system prompt).** Các quy tắc chính gồm: (1) kiến thức nghề nghiệp chỉ được trả lời nếu có trong ngữ cảnh truy xuất, nếu không thì từ chối lịch sự và nói không có trong cơ sở tri thức; (2) việc làm và công ty chỉ được giới thiệu từ kết quả công cụ truy vấn cơ sở dữ liệu trực tiếp, cấm bịa công ty, vị trí, lương, địa điểm hay đường dẫn; (3) ngữ cảnh gắn nhãn `HISTORICAL_JOB` chỉ dùng cho phân tích xu hướng, không được trình bày như vị trí đang tuyển; (4) từ chối câu hỏi ngoài phạm vi nghề nghiệp, CV, tuyển dụng; (5) trả lời cùng ngôn ngữ với người dùng; (6) giới hạn độ dài (tối đa 5 ý, mỗi ý một dòng). Các quy tắc (1) đến (3) là cơ chế chính để đạt tính "có căn cứ" của bài toán B.

**Công cụ cho mô hình.** Ngoài truy xuất RAG, mô hình có thể gọi hai nhóm công cụ:

- `CvAgentTools`: đọc CV đang mở, liệt kê CV của người dùng, xem chi tiết một CV, và cập nhật chức danh hoặc phần tóm tắt của CV. Mã người dùng đến từ `CvContextHolder` (một `ThreadLocal` do Controller đặt từ JWT, được xóa trong khối `finally`), không đến từ prompt, nên mô hình không thể bị dẫn dụ truy cập CV của người khác; với khách ẩn danh, công cụ không có quyền truy cập CV nào.
- `JobRecommendationTools`: tìm trong cơ sở dữ liệu trực tiếp các tin đang mở cùng thông tin công ty (theo từ khóa, địa điểm, cấp bậc), để gợi ý việc làm thật thay vì suy diễn từ kho vector.

### 3.6.5. Giao thức phản hồi và các endpoint khác

- **`POST /api/chatbot/chat`:** trả về JSON `{reply}` sau khi mô hình trả lời xong.
- **`POST /api/chatbot/stream`:** trả `text/event-stream` với ba loại sự kiện `token`, `done`, `error`. **Hiện tại đây là luồng mô phỏng:** Backend gọi mô hình để lấy toàn bộ câu trả lời, rồi cắt theo dòng và gửi từng dòng như một sự kiện `token`, cách nhau 25 ms, để giao diện hiển thị dần. Giao thức phía client đã sẵn sàng; khi chuyển sang mô hình hỗ trợ truyền từng token, chỉ cần thay phần sinh. Mỗi luồng chạy trên một luồng ảo (virtual thread), thời hạn 5 phút, và lỗi chỉ gửi thông báo chung, không lộ chi tiết nội bộ.
- **`GET`, `DELETE /api/chatbot/history`:** xem hoặc xóa bộ nhớ hội thoại chính của người dùng đăng nhập.
- **`POST /api/chatbot/audit` và `/rewrite`:** `AuditChain` và `RewriteChain` ghép chỉ dẫn cố định với nội dung CV hoặc đoạn mô tả kinh nghiệm rồi gọi mô hình một lần; không dùng RAG hay bộ nhớ hội thoại.
- **`POST /api/chatbot/eval`:** chạy bộ truy xuất và mô hình như `/chat`, nhưng trả thêm **các đoạn ngữ cảnh đã truy xuất và vết định tuyến**. Đây là điểm vào cho script đánh giá `evals/run_eval.py`: script gửi từng câu hỏi trong bộ kiểm thử (100 câu, gửi song song vài luồng) tới endpoint này rồi tính các chỉ số Ragas [7] trên bộ ba (câu hỏi, ngữ cảnh, câu trả lời).

## 3.7. Dịch vụ gợi ý việc làm

`JobRecommendationService.recommendForCv` gợi ý việc làm cho một CV theo các bước: xác minh CV tồn tại, chưa xóa và thuộc về người gọi; lấy tối đa 250 tin đang mở mới cập nhật gần nhất; chấm điểm từng tin; giữ tin có điểm từ 15 trở lên, xếp giảm dần, trả tối đa 20 tin.

Điểm khớp (0 đến 100) do `JobMatchScorer` tính theo bốn thành phần, mỗi thành phần có kèm lý do hiển thị cho người dùng:

| Thành phần | Trọng số | Cách tính |
| :--- | :---: | :--- |
| Kỹ năng | 45 | Tỷ lệ kỹ năng trong CV xuất hiện trong văn bản tin (tiêu đề, mô tả, yêu cầu, quyền lợi, cấp bậc, công ty...) |
| Chức danh | 30 | Tỷ lệ từ khóa trong chức danh của CV trùng với tiêu đề và yêu cầu của tin |
| Hồ sơ tổng thể | 15 | Tỷ lệ từ khóa trong toàn bộ CV (tóm tắt, kinh nghiệm, dự án, học vấn) trùng với tin |
| Địa điểm | 10 | Địa điểm của CV và thành phố của tin chứa nhau |

Văn bản được bỏ dấu, chữ thường và loại bỏ từ dừng trước khi so khớp. Đây là phương pháp dựa trên trùng từ khóa, minh bạch và giải thích được, không dùng mô hình học máy; các trọng số do tác giả đặt và chưa được hiệu chỉnh bằng dữ liệu phản hồi của người dùng.

## 3.8. Tóm tắt chương

Backend được tổ chức theo module chức năng, bảo mật bằng JWT stateless với nguyên tắc mặc định chặn, cô lập dữ liệu theo người dùng và xử lý lỗi tập trung. Lời giải cho bài toán A là một pipeline chạy theo lịch, chuẩn hóa lương, loại hình, cấp bậc và trạng thái bằng luật, nạp lặp an toàn nhờ mã băm nội dung, rồi đồng bộ tăng dần sang ba kho vector. Lời giải cho bài toán B là một bộ truy xuất định tuyến theo ba kho, kết hợp vector và BM25 bằng RRF có trọng số, tinh chỉnh bằng reranker, cùng chỉ dẫn hệ thống ép câu trả lời bám vào ngữ cảnh và công cụ cơ sở dữ liệu trực tiếp. Chương 5 trình bày kết quả đạt được khi chạy hệ thống này.
