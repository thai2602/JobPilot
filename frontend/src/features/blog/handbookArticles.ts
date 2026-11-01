/**
 * Nội dung cẩm nang. Bài viết tĩnh, soạn sẵn trong mã nguồn (chưa có CMS).
 * Thời gian đọc tính từ số chữ thật, không ghi tay.
 */

export type ArticleBlock =
   | { type: "p"; text: string }
   | { type: "list"; items: string[]; ordered?: boolean }
   | { type: "tip"; text: string }
   | { type: "compare"; bad: string; good: string };

export type ArticleSection = { id: string; heading: string; blocks: ArticleBlock[] };

export type HandbookCategory = "cv" | "phong-van" | "luong" | "chon-cong-ty" | "ky-nang";

export type HandbookArticle = {
   slug: string;
   title: string;
   summary: string;
   category: HandbookCategory;
   featured?: boolean;
   sections: ArticleSection[];
   /** Gợi ý công cụ trên JobPilot để áp dụng ngay bài viết */
   action?: { label: string; href: string };
};

export const handbookCategories: Record<HandbookCategory, { label: string }> = {
   cv: { label: "CV & Hồ sơ" },
   "phong-van": { label: "Phỏng vấn" },
   luong: { label: "Lương & đãi ngộ" },
   "chon-cong-ty": { label: "Chọn công ty" },
   "ky-nang": { label: "Kỹ năng đi làm" },
};

export const handbookArticles: HandbookArticle[] = [
   {
      slug: "viet-cv-vuot-vong-loc-ats",
      title: "Viết CV ngắn gọn, vượt vòng lọc ATS",
      summary: "Nhiều công ty dùng phần mềm lọc hồ sơ (ATS) trước khi HR đọc. Đây là cách viết CV vừa máy đọc được, vừa khiến người tuyển dụng muốn gọi bạn.",
      category: "cv",
      featured: true,
      action: { label: "Tạo CV từ mẫu chuẩn ATS", href: "/cv-mau" },
      sections: [
         {
            id: "ats-la-gi",
            heading: "ATS đọc CV của bạn như thế nào",
            blocks: [
               { type: "p", text: "ATS (Applicant Tracking System) tách CV thành các trường thông tin như họ tên, kinh nghiệm, kỹ năng, rồi so khớp với từ khóa trong mô tả công việc (JD). CV trình bày quá rối, đặt chữ trong ảnh hoặc chia nhiều cột lồng nhau có thể bị đọc sai, khiến hồ sơ tốt vẫn bị xếp cuối danh sách." },
               { type: "p", text: "Vì vậy mục tiêu là một CV có cấu trúc đơn giản, đúng tên mục quen thuộc và chứa đúng từ khóa nhà tuyển dụng đang tìm." },
            ],
         },
         {
            id: "lay-tu-khoa-tu-jd",
            heading: "Lấy từ khóa từ chính mô tả công việc",
            blocks: [
               { type: "p", text: "Đọc JD và gạch chân ba nhóm từ: kỹ năng chuyên môn, công cụ phần mềm và tên vị trí. Đó là những từ ATS và HR sẽ tìm." },
               {
                  type: "list",
                  items: [
                     "Giữ đúng cách viết trong JD: nếu JD ghi “Google Analytics 4”, đừng chỉ viết “GA”.",
                     "Đưa từ khóa vào ngữ cảnh thật ở phần kinh nghiệm, không chỉ liệt kê ở mục kỹ năng.",
                     "Mỗi lần ứng tuyển, chỉnh lại phần tóm tắt và kỹ năng cho khớp JD đó.",
                  ],
               },
               { type: "tip", text: "Đừng chép nguyên JD vào CV hay chèn chữ trắng ẩn. Nhiều hệ thống phát hiện được, và HR sẽ loại hồ sơ khi đọc thấy." },
            ],
         },
         {
            id: "cau-truc-de-quet",
            heading: "Cấu trúc dễ quét trong 10 giây",
            blocks: [
               { type: "p", text: "Người tuyển dụng thường lướt CV rất nhanh ở lần đọc đầu. Sắp xếp theo thứ tự quen thuộc giúp họ tìm thấy điều cần tìm:" },
               {
                  type: "list",
                  ordered: true,
                  items: [
                     "Thông tin liên hệ: họ tên, số điện thoại, email, link LinkedIn hoặc portfolio.",
                     "Tóm tắt 2–3 câu: bạn là ai, mạnh ở đâu, đang tìm vị trí gì.",
                     "Kinh nghiệm làm việc: mới nhất ở trên, mỗi vị trí 3–5 gạch đầu dòng.",
                     "Kỹ năng: nhóm theo chuyên môn, công cụ, ngoại ngữ.",
                     "Học vấn và chứng chỉ.",
                  ],
               },
               { type: "p", text: "Với dưới 5 năm kinh nghiệm, CV một trang là đủ. Dùng font phổ biến, cỡ chữ 10–12, xuất file PDF dạng chữ (không phải ảnh chụp)." },
            ],
         },
         {
            id: "thanh-tuu-do-duoc",
            heading: "Viết thành tựu, không viết nhiệm vụ",
            blocks: [
               { type: "p", text: "Mỗi gạch đầu dòng nên trả lời: bạn đã làm gì, bằng cách nào, và kết quả ra sao. Con số giúp HR hình dung quy mô công việc của bạn." },
               {
                  type: "compare",
                  bad: "Phụ trách chạy quảng cáo Facebook cho công ty.",
                  good: "Tối ưu 12 chiến dịch quảng cáo Facebook, giảm chi phí mỗi đơn hàng 23% trong 6 tháng.",
               },
               { type: "p", text: "Nếu không có số liệu chính xác, hãy dùng quy mô: số khách hàng phục vụ, số dự án, số người trong nhóm, thời gian rút ngắn được." },
            ],
         },
      ],
   },
   {
      slug: "viet-cv-nganh-cntt",
      title: "Viết CV cho ngành công nghệ thông tin",
      summary: "CV ngành CNTT cần cho thấy bạn làm được gì với công nghệ, chứ không chỉ liệt kê công nghệ đã nghe qua.",
      category: "cv",
      action: { label: "Xem mẫu CV cho lập trình viên", href: "/cv-mau" },
      sections: [
         {
            id: "nhom-ky-nang",
            heading: "Nhóm kỹ năng kỹ thuật cho dễ đọc",
            blocks: [
               { type: "p", text: "Thay vì một dòng dài hàng chục công nghệ, hãy chia theo nhóm và đặt thứ bạn dùng thành thạo nhất lên trước:" },
               {
                  type: "list",
                  items: [
                     "Ngôn ngữ: Java, TypeScript, Python",
                     "Framework: Spring Boot, React, Next.js",
                     "Dữ liệu: PostgreSQL, Redis",
                     "Hạ tầng và công cụ: Docker, GitHub Actions, AWS",
                  ],
               },
               { type: "tip", text: "Chỉ ghi công nghệ bạn sẵn sàng được hỏi sâu trong phỏng vấn kỹ thuật. Liệt kê quá nhiều dễ bị hỏi đúng chỗ bạn yếu." },
            ],
         },
         {
            id: "mo-ta-du-an",
            heading: "Mô tả dự án theo vai trò của bạn",
            blocks: [
               { type: "p", text: "Nhà tuyển dụng muốn biết phần việc của riêng bạn trong dự án, không phải mô tả cả sản phẩm. Với mỗi dự án, nêu rõ:" },
               {
                  type: "list",
                  items: [
                     "Bài toán: hệ thống làm gì, cho ai dùng, quy mô ra sao.",
                     "Phần bạn phụ trách và công nghệ bạn chọn.",
                     "Kết quả đo được: tốc độ, số người dùng, lỗi giảm, thời gian triển khai.",
                  ],
               },
               {
                  type: "compare",
                  bad: "Tham gia phát triển website thương mại điện tử bằng React và Node.js.",
                  good: "Xây dựng luồng thanh toán bằng React và Node.js, giảm thời gian tải trang giỏ hàng từ 3,2 giây xuống 1,1 giây.",
               },
            ],
         },
         {
            id: "bang-chung",
            heading: "Đưa bằng chứng có thể kiểm tra",
            blocks: [
               { type: "p", text: "Link GitHub, portfolio hoặc sản phẩm đang chạy giúp CV của bạn đáng tin hơn nhiều so với lời tự mô tả. Trước khi gửi, hãy kiểm tra:" },
               {
                  type: "list",
                  items: [
                     "Repository ghim lên đầu có README rõ ràng: dự án làm gì, cách chạy thử.",
                     "Không để lộ mật khẩu, khóa API trong mã nguồn công khai.",
                     "Link demo vẫn hoạt động.",
                  ],
               },
            ],
         },
         {
            id: "moi-ra-truong",
            heading: "Nếu bạn mới ra trường",
            blocks: [
               { type: "p", text: "Đồ án tốt nghiệp, dự án cá nhân, kỳ thực tập và đóng góp mã nguồn mở đều là kinh nghiệm hợp lệ. Hãy viết chúng giống như kinh nghiệm đi làm: bài toán, việc bạn làm, kết quả. Điểm GPA chỉ nên ghi khi từ 3.0/4 trở lên hoặc khi nhà tuyển dụng yêu cầu." },
            ],
         },
      ],
   },
   {
      slug: "chuan-bi-phong-van-dau-tien",
      title: "5 bước chuẩn bị cho buổi phỏng vấn đầu tiên",
      summary: "Phần lớn sự tự tin trong phòng phỏng vấn đến từ việc chuẩn bị trước. Làm lần lượt năm bước này trong vài ngày trước buổi hẹn.",
      category: "phong-van",
      featured: true,
      sections: [
         {
            id: "tim-hieu-cong-ty",
            heading: "1. Tìm hiểu công ty và vị trí",
            blocks: [
               { type: "p", text: "Đọc website, trang tuyển dụng và tin tức gần đây của công ty. Bạn cần trả lời được: công ty bán gì, cho ai, đối thủ là ai, và vị trí này giải quyết vấn đề gì cho họ." },
               { type: "tip", text: "Ghi lại một điều cụ thể khiến bạn muốn làm ở đây. Câu “Vì sao bạn chọn công ty chúng tôi?” gần như luôn xuất hiện." },
            ],
         },
         {
            id: "doi-chieu-jd",
            heading: "2. Đối chiếu hồ sơ với mô tả công việc",
            blocks: [
               { type: "p", text: "Lấy ba yêu cầu quan trọng nhất trong JD, với mỗi yêu cầu chuẩn bị một ví dụ thật cho thấy bạn đáp ứng được. Nếu thiếu một yêu cầu, hãy chuẩn bị cách nói về việc bạn đang học hoặc kinh nghiệm gần nhất có thể chuyển sang." },
            ],
         },
         {
            id: "gioi-thieu-ban-than",
            heading: "3. Luyện phần giới thiệu bản thân",
            blocks: [
               { type: "p", text: "Giữ trong khoảng 60–90 giây theo trình tự hiện tại, quá khứ, tương lai:" },
               {
                  type: "list",
                  ordered: true,
                  items: [
                     "Hiện tại: bạn đang làm gì hoặc vừa học xong ngành gì.",
                     "Quá khứ: một hai kinh nghiệm liên quan nhất tới vị trí này.",
                     "Tương lai: vì sao bạn muốn vị trí này ở công ty này.",
                  ],
               },
               { type: "p", text: "Tập nói thành tiếng vài lần, nhưng đừng học thuộc từng chữ để không bị máy móc." },
            ],
         },
         {
            id: "cau-hoi-nguoc",
            heading: "4. Chuẩn bị câu hỏi dành cho nhà tuyển dụng",
            blocks: [
               { type: "p", text: "Cuối buổi thường có phần “Bạn có câu hỏi gì không?”. Chuẩn bị sẵn hai ba câu cho thấy bạn nghiêm túc với công việc:" },
               {
                  type: "list",
                  items: [
                     "Ba tháng đầu, người ở vị trí này cần đạt được điều gì?",
                     "Một ngày làm việc điển hình của nhóm diễn ra thế nào?",
                     "Quy trình phỏng vấn tiếp theo gồm những vòng nào?",
                  ],
               },
            ],
         },
         {
            id: "hau-can",
            heading: "5. Lo trước phần hậu cần",
            blocks: [
               {
                  type: "list",
                  items: [
                     "Xác nhận lại giờ, địa điểm, người phỏng vấn; tính thời gian di chuyển và đến sớm 10 phút.",
                     "Phỏng vấn online: thử trước camera, micro, đường truyền và phần mềm họp; chọn chỗ yên tĩnh, đủ sáng.",
                     "Mang theo bản CV đã nộp và giấy bút để ghi chú.",
                  ],
               },
               { type: "tip", text: "Sau buổi phỏng vấn, gửi email cảm ơn ngắn trong vòng 24 giờ, nhắc lại một điểm bạn thấy thú vị trong buổi trao đổi." },
            ],
         },
      ],
   },
   {
      slug: "tra-loi-cau-hoi-hanh-vi-star",
      title: "Trả lời câu hỏi hành vi bằng phương pháp STAR",
      summary: "“Kể về một lần bạn xử lý xung đột…” Những câu hỏi như vậy kiểm tra cách bạn hành động thực tế. STAR giúp câu trả lời mạch lạc và có trọng tâm.",
      category: "phong-van",
      sections: [
         {
            id: "star-la-gi",
            heading: "STAR gồm bốn phần",
            blocks: [
               {
                  type: "list",
                  items: [
                     "Situation (Tình huống): bối cảnh ngắn gọn, ở đâu, khi nào.",
                     "Task (Nhiệm vụ): bạn chịu trách nhiệm điều gì, khó khăn nằm ở đâu.",
                     "Action (Hành động): bạn đã làm gì, theo từng bước. Đây là phần quan trọng nhất.",
                     "Result (Kết quả): điều gì thay đổi nhờ hành động của bạn, tốt nhất có con số.",
                  ],
               },
               { type: "p", text: "Phân bổ thời gian hợp lý: Tình huống và Nhiệm vụ chỉ chiếm khoảng một phần tư, phần lớn dành cho Hành động và Kết quả." },
            ],
         },
         {
            id: "vi-du",
            heading: "Một ví dụ hoàn chỉnh",
            blocks: [
               { type: "p", text: "Câu hỏi: “Kể về một lần bạn phải hoàn thành công việc với thời hạn rất gấp.”" },
               {
                  type: "list",
                  items: [
                     "Tình huống: Khách hàng lớn đổi yêu cầu báo cáo quý ba ngày trước hạn nộp.",
                     "Nhiệm vụ: Tôi phụ trách tổng hợp số liệu bán hàng từ năm chi nhánh.",
                     "Hành động: Tôi chia lại việc trong nhóm theo chi nhánh, viết mẫu nhập liệu chung để giảm lỗi, và chốt với khách các chỉ số ưu tiên trước.",
                     "Kết quả: Báo cáo nộp đúng hạn, khách hàng gia hạn hợp đồng; mẫu nhập liệu sau đó được cả phòng dùng cho báo cáo hằng quý.",
                  ],
               },
            ],
         },
         {
            id: "chuan-bi-kho-cau-chuyen",
            heading: "Chuẩn bị sẵn một kho câu chuyện",
            blocks: [
               { type: "p", text: "Viết trước năm sáu câu chuyện theo STAR, mỗi câu chuyện có thể dùng cho nhiều câu hỏi khác nhau. Nên có đủ các chủ đề:" },
               {
                  type: "list",
                  items: [
                     "Một thành công bạn tự hào.",
                     "Một thất bại và điều bạn rút ra.",
                     "Một lần bất đồng với đồng nghiệp hoặc cấp trên.",
                     "Một lần làm việc dưới áp lực thời gian.",
                     "Một lần bạn chủ động cải thiện quy trình.",
                  ],
               },
               { type: "tip", text: "Khi kể về thất bại, dành phần lớn thời gian cho việc bạn đã sửa sai và làm khác đi thế nào sau đó." },
            ],
         },
         {
            id: "loi-thuong-gap",
            heading: "Những lỗi thường gặp",
            blocks: [
               {
                  type: "list",
                  items: [
                     "Nói “chúng tôi” suốt câu chuyện khiến người nghe không biết phần của bạn là gì.",
                     "Kể bối cảnh quá dài, hết thời gian trước khi đến phần hành động.",
                     "Không có kết quả, hoặc kết quả chung chung như “mọi việc ổn”.",
                  ],
               },
            ],
         },
      ],
   },
   {
      slug: "dam-phan-luong",
      title: "Đàm phán lương: chuẩn bị con số và cách nói",
      summary: "Đàm phán lương là trao đổi về giá trị bạn mang lại. Có dữ liệu và một khoảng lương rõ ràng giúp bạn tự tin mà vẫn giữ thiện cảm.",
      category: "luong",
      featured: true,
      action: { label: "Xem mặt bằng lương và tính Gross ⇄ Net", href: "/tien-ich" },
      sections: [
         {
            id: "biet-gia-tri-thi-truong",
            heading: "Biết mặt bằng lương của vị trí",
            blocks: [
               { type: "p", text: "Trước khi nói con số, tìm hiểu mức lương các công ty đang đăng tuyển cho vị trí và cấp bậc tương tự, ở cùng khu vực. Hỏi thêm anh chị trong ngành nếu có thể." },
               { type: "p", text: "Từ đó xác định ba mức: mức mong muốn, mức chấp nhận được, và mức tối thiểu mà dưới đó bạn sẽ từ chối." },
               { type: "tip", text: "Luôn hỏi rõ con số đang nói là lương gross (trước thuế và bảo hiểm) hay net (thực nhận). Chênh lệch có thể lên tới 10–20%." },
            ],
         },
         {
            id: "khi-nao-noi-con-so",
            heading: "Khi được hỏi “Bạn mong muốn mức lương bao nhiêu?”",
            blocks: [
               { type: "p", text: "Đưa ra một khoảng, với mức thấp của khoảng cao hơn một chút so với mức bạn thực sự chấp nhận. Kèm theo lý do ngắn gọn:" },
               {
                  type: "compare",
                  bad: "Em lấy bao nhiêu cũng được ạ.",
                  good: "Với ba năm kinh nghiệm vận hành kho và mặt bằng lương vị trí này hiện nay, em mong muốn khoảng 18–20 triệu gross. Em cũng muốn hiểu thêm về chế độ thưởng của công ty.",
               },
            ],
         },
         {
            id: "khi-offer-thap",
            heading: "Khi offer thấp hơn kỳ vọng",
            blocks: [
               { type: "p", text: "Cảm ơn trước, sau đó nêu khoảng cách và lý do dựa trên giá trị bạn mang lại, không dựa trên hoàn cảnh cá nhân. Nếu công ty không thể tăng lương cơ bản, hãy hỏi các khoản khác:" },
               {
                  type: "list",
                  items: [
                     "Thưởng ký hợp đồng hoặc thưởng hiệu suất.",
                     "Thời điểm xét tăng lương sớm hơn, ví dụ sau khi hết thử việc.",
                     "Phụ cấp, ngày phép, làm việc từ xa, ngân sách đào tạo.",
                  ],
               },
            ],
         },
         {
            id: "chot-bang-van-ban",
            heading: "Chốt mọi thứ bằng văn bản",
            blocks: [
               { type: "p", text: "Khi đã thống nhất, đề nghị nhận thư mời làm việc (offer letter) ghi rõ lương gross, lương thử việc, thời gian thử việc, các khoản phụ cấp và mức đóng bảo hiểm. Lời hứa bằng miệng rất dễ bị quên sau vài tháng." },
            ],
         },
      ],
   },
   {
      slug: "gross-net-va-phieu-luong",
      title: "Gross, net và các khoản bị trừ trên phiếu lương",
      summary: "Từ lương gross đến số tiền về tài khoản, lương của bạn đi qua bảo hiểm bắt buộc và thuế thu nhập cá nhân. Hiểu từng khoản giúp bạn so sánh offer chính xác.",
      category: "luong",
      action: { label: "Tính lương net với số liệu của bạn", href: "/tien-ich#tinh-luong" },
      sections: [
         {
            id: "gross-va-net",
            heading: "Gross và net khác nhau thế nào",
            blocks: [
               { type: "p", text: "Lương gross là tổng thu nhập ghi trong hợp đồng, trước khi trừ bảo hiểm và thuế. Lương net là số tiền bạn thực nhận. Hai offer cùng “20 triệu” có thể chênh nhau vài triệu mỗi tháng nếu một bên là gross, một bên là net." },
            ],
         },
         {
            id: "bao-hiem-bat-buoc",
            heading: "Bảo hiểm bắt buộc: 10,5% phần người lao động đóng",
            blocks: [
               {
                  type: "list",
                  items: [
                     "Bảo hiểm xã hội 8%: dành cho lương hưu, ốm đau, thai sản.",
                     "Bảo hiểm y tế 1,5%: chi trả khi khám chữa bệnh.",
                     "Bảo hiểm thất nghiệp 1%: hỗ trợ khi mất việc.",
                  ],
               },
               { type: "p", text: "Mức lương đóng bảo hiểm có trần: BHXH và BHYT tối đa 20 lần lương cơ sở, BHTN tối đa 20 lần lương tối thiểu vùng. Công ty cũng đóng thêm khoảng 21,5% cho bạn, khoản này không trừ vào lương của bạn." },
               { type: "tip", text: "Một số công ty đóng bảo hiểm trên mức lương tối thiểu thay vì toàn bộ lương. Bạn nhận net nhiều hơn trước mắt, nhưng lương hưu và trợ cấp sau này sẽ thấp hơn." },
            ],
         },
         {
            id: "thue-tncn",
            heading: "Thuế thu nhập cá nhân",
            blocks: [
               { type: "p", text: "Thuế không tính trên toàn bộ lương. Từ lương gross, trừ bảo hiểm và các khoản giảm trừ gia cảnh, phần còn lại mới là thu nhập tính thuế:" },
               {
                  type: "list",
                  items: [
                     "Giảm trừ cho bản thân: 15,5 triệu đồng/tháng.",
                     "Giảm trừ cho mỗi người phụ thuộc đã đăng ký: 6,2 triệu đồng/tháng.",
                  ],
               },
               { type: "p", text: "Thu nhập tính thuế được chia theo 5 bậc lũy tiến từng phần: 5% cho phần đến 10 triệu, 10% cho phần từ 10 đến 30 triệu, 20% từ 30 đến 60 triệu, 30% từ 60 đến 100 triệu và 35% cho phần trên 100 triệu. Mỗi phần chỉ chịu thuế suất của bậc đó." },
            ],
         },
         {
            id: "vi-du",
            heading: "Ví dụ với lương gross 25 triệu",
            blocks: [
               {
                  type: "list",
                  ordered: true,
                  items: [
                     "Bảo hiểm 10,5%: 2.625.000 đồng.",
                     "Thu nhập tính thuế (không có người phụ thuộc): 25.000.000 − 2.625.000 − 15.500.000 = 6.875.000 đồng.",
                     "Thuế ở bậc 5%: 343.750 đồng.",
                     "Lương net: 25.000.000 − 2.625.000 − 343.750 = 22.031.250 đồng.",
                  ],
               },
               { type: "tip", text: "Các mức trên theo quy định áp dụng năm 2026 và có thể thay đổi. Phiếu lương của công ty là căn cứ chính xác nhất cho trường hợp của bạn." },
            ],
         },
      ],
   },
   {
      slug: "nhan-dien-moi-truong-lam-viec-tot",
      title: "Nhận diện môi trường làm việc tốt trước khi nhận offer",
      summary: "Lương có thể thương lượng lại sau, nhưng một môi trường không phù hợp sẽ ảnh hưởng tới bạn mỗi ngày. Đây là những tín hiệu nên để ý trong quá trình tuyển dụng.",
      category: "chon-cong-ty",
      action: { label: "Khám phá danh bạ công ty", href: "/cong-ty" },
      sections: [
         {
            id: "quy-trinh-tuyen-dung",
            heading: "Quy trình tuyển dụng nói lên nhiều điều",
            blocks: [
               { type: "p", text: "Cách công ty đối xử với ứng viên thường phản ánh cách họ đối xử với nhân viên. Những dấu hiệu tốt:" },
               {
                  type: "list",
                  items: [
                     "Lịch hẹn rõ ràng, phản hồi đúng hẹn, kể cả khi kết quả là không đạt.",
                     "Mô tả công việc khớp với những gì được trao đổi trong phỏng vấn.",
                     "Bạn được gặp quản lý trực tiếp hoặc người cùng nhóm.",
                     "Lương và chế độ được nói rõ trước khi bạn phải quyết định.",
                  ],
               },
            ],
         },
         {
            id: "cau-hoi-nen-hoi",
            heading: "Câu hỏi giúp bạn nhìn rõ văn hóa nhóm",
            blocks: [
               {
                  type: "list",
                  items: [
                     "Người ở vị trí này trước đây đã chuyển đi đâu, vì sao vị trí đang tuyển?",
                     "Nhóm đánh giá công việc thế nào, bao lâu có buổi trao đổi một một với quản lý?",
                     "Lần gần nhất nhóm phải làm thêm giờ nhiều là khi nào, vì lý do gì?",
                     "Một người mới cần bao lâu để bắt nhịp, có ai hướng dẫn không?",
                  ],
               },
               { type: "p", text: "Để ý cả cách họ trả lời: cụ thể, thẳng thắn là dấu hiệu tốt; né tránh hoặc trả lời chung chung là điều nên hỏi thêm." },
            ],
         },
         {
            id: "dau-hieu-can-than",
            heading: "Dấu hiệu cần thận trọng",
            blocks: [
               {
                  type: "list",
                  items: [
                     "Yêu cầu nộp tiền, đặt cọc hoặc mua sản phẩm để được nhận việc.",
                     "Hối thúc nhận offer ngay trong ngày, không cho thời gian suy nghĩ.",
                     "Không ký hợp đồng lao động, hoặc hợp đồng khác với những gì đã thỏa thuận.",
                     "Tin tuyển dụng cùng vị trí được đăng lại liên tục trong thời gian ngắn.",
                  ],
               },
               { type: "tip", text: "Nhà tuyển dụng hợp pháp không thu phí của ứng viên. Nếu gặp yêu cầu này, hãy dừng lại và tìm hiểu kỹ trước khi tiếp tục." },
            ],
         },
      ],
   },
   {
      slug: "ky-nang-mem-noi-cong-so",
      title: "Kỹ năng mềm giúp bạn làm tốt ở công sở",
      summary: "Chuyên môn giúp bạn được tuyển, kỹ năng làm việc với người khác giúp bạn được tin tưởng và thăng tiến. Ba kỹ năng dưới đây có thể luyện ngay từ tuần đầu đi làm.",
      category: "ky-nang",
      sections: [
         {
            id: "giao-tiep-ro-rang",
            heading: "Giao tiếp rõ ràng, nhất là bằng văn bản",
            blocks: [
               { type: "p", text: "Phần lớn trao đổi ở công sở diễn ra qua email và tin nhắn. Một tin nhắn tốt giúp người nhận hiểu ngay và trả lời được ngay:" },
               {
                  type: "list",
                  items: [
                     "Đưa điều cần người nhận làm lên câu đầu tiên.",
                     "Nêu rõ thời hạn và người chịu trách nhiệm.",
                     "Gom câu hỏi vào một tin, tránh gửi nhiều tin rời rạc.",
                  ],
               },
               {
                  type: "compare",
                  bad: "Anh ơi, em hỏi chút về báo cáo ạ.",
                  good: "Anh duyệt giúp em báo cáo doanh thu tháng 9 trước 15h mai được không ạ? Em cần gửi cho khách lúc 17h. File em để trong thư mục chung.",
               },
            ],
         },
         {
            id: "quan-ly-thoi-gian",
            heading: "Quản lý thời gian và lời hứa",
            blocks: [
               { type: "p", text: "Người được tin tưởng không phải người làm nhiều nhất, mà là người làm đúng những gì đã hứa. Một vài thói quen đơn giản:" },
               {
                  type: "list",
                  items: [
                     "Đầu ngày chọn ba việc quan trọng nhất, làm chúng trước khi mở hộp thư.",
                     "Khi nhận việc, hỏi rõ kết quả mong đợi và thời hạn.",
                     "Thấy có nguy cơ trễ hạn thì báo sớm kèm phương án, đừng đợi đến phút cuối.",
                  ],
               },
            ],
         },
         {
            id: "nhan-va-dua-phan-hoi",
            heading: "Nhận và đưa phản hồi",
            blocks: [
               { type: "p", text: "Khi nhận góp ý, hãy lắng nghe hết, hỏi lại để hiểu đúng và cảm ơn, kể cả khi bạn chưa đồng ý ngay. Khi góp ý cho người khác, nói về hành động cụ thể và ảnh hưởng của nó, không nhận xét về con người." },
               { type: "tip", text: "Chủ động hỏi quản lý sau mỗi dự án: “Lần tới em nên làm khác đi điều gì?”. Đây là cách nhanh nhất để tiến bộ trong năm đầu đi làm." },
            ],
         },
      ],
   },
];

const blockText = (block: ArticleBlock): string => {
   switch (block.type) {
      case "list": return block.items.join(" ");
      case "compare": return `${block.bad} ${block.good}`;
      default: return block.text;
   }
};

/** Phút đọc ước tính với tốc độ khoảng 200 chữ/phút. */
export const readingMinutes = (article: HandbookArticle): number => {
   const text = [article.summary, ...article.sections.flatMap((section) => [section.heading, ...section.blocks.map(blockText)])].join(" ");
   return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));
};

export const findArticle = (slug: string) => handbookArticles.find((article) => article.slug === slug);

/** Bài cùng chủ đề trước, sau đó tới các bài khác, tối đa `limit` bài. */
export const relatedArticles = (article: HandbookArticle, limit = 3) =>
   [...handbookArticles]
      .filter((item) => item.slug !== article.slug)
      .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category))
      .slice(0, limit);
