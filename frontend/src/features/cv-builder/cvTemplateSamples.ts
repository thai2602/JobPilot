import type { CvData } from "./CvContext";
import { TEMPLATE_OPTIONS, type TemplateId } from "./editor/cvEditorData";
import type { CvLanguage } from "./preview/sheetText";

/**
 * Nội dung minh hoạ cho trang Mẫu CV. Nhân vật và công ty đều là giả định,
 * email dùng tên miền example.com dành riêng cho ví dụ.
 */
const base = {
   socials: [],
   projects: [],
   attachments: [],
};

const samplesVi: Record<TemplateId, CvData> = {
   chuan: {
      ...base,
      fullName: "Nguyễn Thu Trang",
      jobTitle: "Chuyên viên Kế toán tổng hợp",
      email: "trang.nguyen@example.com",
      phone: "0901 234 567",
      location: "Hà Nội",
      summary: "Bốn năm kinh nghiệm kế toán tổng hợp tại doanh nghiệp thương mại. Thành thạo lập báo cáo tài chính, quyết toán thuế và làm việc với phần mềm MISA.",
      color: "#111827",
      template: "chuan",
      skills: [
         { skillName: "Báo cáo tài chính", level: "Advanced" },
         { skillName: "Thuế GTGT, TNDN, TNCN", level: "Advanced" },
         { skillName: "MISA SME", level: "Expert" },
         { skillName: "Excel (Pivot, Power Query)", level: "Advanced" },
      ],
      experiences: [
         {
            company: "Công ty Thương mại (mẫu)",
            position: "Kế toán tổng hợp",
            startDate: "03/2022",
            endDate: "Hiện tại",
            description: "Lập báo cáo tài chính tháng, quý cho 2 pháp nhân.\nRút ngắn thời gian chốt sổ cuối tháng từ 7 xuống 4 ngày nhờ chuẩn hoá mẫu đối chiếu công nợ.",
         },
         {
            company: "Công ty Dịch vụ Kế toán (mẫu)",
            position: "Kế toán viên",
            startDate: "07/2020",
            endDate: "02/2022",
            description: "Phụ trách sổ sách và kê khai thuế cho 12 doanh nghiệp nhỏ.",
         },
      ],
      educations: [
         { school: "Trường Đại học (mẫu)", major: "Kế toán – Kiểm toán", startDate: "2016", endDate: "2020" },
      ],
      attachments: [
         { type: "CERTIFICATE", name: "Chứng chỉ Kế toán trưởng", organization: "Đơn vị đào tạo (mẫu)", yearOrLevel: "2023", description: "" },
      ],
   },
   "cong-nghe": {
      ...base,
      fullName: "Trần Minh Quân",
      jobTitle: "Backend Developer",
      email: "quan.tran@example.com",
      phone: "0912 345 678",
      location: "TP. Hồ Chí Minh",
      summary: "Lập trình viên backend 3 năm kinh nghiệm với Java và Spring Boot, quen thiết kế API và tối ưu truy vấn cơ sở dữ liệu cho hệ thống có lưu lượng lớn.",
      color: "#111827",
      template: "cong-nghe",
      skills: [
         { skillName: "Java, Spring Boot", level: "Advanced" },
         { skillName: "PostgreSQL", level: "Advanced" },
         { skillName: "Docker", level: "Intermediate" },
         { skillName: "Redis", level: "Intermediate" },
      ],
      socials: [{ platform: "GitHub", url: "https://github.com/" }],
      experiences: [
         {
            company: "Công ty Thương mại điện tử (mẫu)",
            position: "Backend Developer",
            startDate: "06/2023",
            endDate: "Hiện tại",
            description: "Xây dựng dịch vụ quản lý đơn hàng bằng Spring Boot.\nGiảm thời gian phản hồi API tìm kiếm từ 1,2 giây xuống 300 ms nhờ thêm chỉ mục và bộ nhớ đệm.",
         },
      ],
      projects: [
         {
            name: "Hệ thống đặt lịch khám",
            description: "Dự án cá nhân: API đặt lịch, gửi nhắc lịch qua email, có kiểm thử tự động.",
            technologies: "Spring Boot, PostgreSQL, Docker",
            link: "",
         },
      ],
      educations: [
         { school: "Trường Đại học (mẫu)", major: "Kỹ thuật phần mềm", startDate: "2018", endDate: "2022" },
      ],
   },
   "sang-tao": {
      ...base,
      fullName: "Lê Hoài An",
      jobTitle: "Content Marketing Executive",
      email: "an.le@example.com",
      phone: "0987 654 321",
      location: "Đà Nẵng",
      summary: "Người viết nội dung cho thương hiệu tiêu dùng, mạnh về lên kế hoạch nội dung theo dữ liệu và phối hợp với đội thiết kế để ra chiến dịch đúng hạn.",
      color: "#111827",
      template: "sang-tao",
      skills: [
         { skillName: "Lên kế hoạch nội dung", level: "Advanced" },
         { skillName: "Copywriting", level: "Advanced" },
         { skillName: "Google Analytics 4", level: "Intermediate" },
         { skillName: "Canva, Figma", level: "Intermediate" },
      ],
      experiences: [
         {
            company: "Công ty Mỹ phẩm (mẫu)",
            position: "Content Marketing Executive",
            startDate: "01/2023",
            endDate: "Hiện tại",
            description: "Phụ trách nội dung fanpage và blog cho 2 dòng sản phẩm.\nTăng lượt truy cập tự nhiên vào blog 40% sau 6 tháng nhờ viết lại 30 bài theo từ khóa.",
         },
      ],
      educations: [
         { school: "Trường Đại học (mẫu)", major: "Báo chí – Truyền thông", startDate: "2018", endDate: "2022" },
      ],
   },
   "quan-ly": {
      ...base,
      fullName: "Phạm Đức Long",
      jobTitle: "Trưởng phòng Kinh doanh",
      email: "long.pham@example.com",
      phone: "0903 111 222",
      location: "Hà Nội",
      summary: "Tám năm trong kinh doanh B2B, trong đó 4 năm quản lý đội 12 người. Có kinh nghiệm mở rộng kênh đại lý và xây dựng quy trình chăm sóc khách hàng doanh nghiệp.",
      color: "#111827",
      template: "quan-ly",
      skills: [
         { skillName: "Quản lý đội kinh doanh", level: "Expert" },
         { skillName: "Đàm phán hợp đồng B2B", level: "Advanced" },
         { skillName: "CRM (HubSpot)", level: "Advanced" },
      ],
      experiences: [
         {
            company: "Công ty Thiết bị công nghiệp (mẫu)",
            position: "Trưởng phòng Kinh doanh",
            startDate: "02/2021",
            endDate: "Hiện tại",
            description: "Quản lý đội 12 nhân viên kinh doanh khu vực miền Bắc.\nTăng doanh thu năm 2024 thêm 28% so với năm trước, mở mới 35 đại lý.",
         },
         {
            company: "Công ty Phân phối (mẫu)",
            position: "Trưởng nhóm Kinh doanh",
            startDate: "05/2017",
            endDate: "01/2021",
            description: "Dẫn dắt nhóm 5 người phụ trách khách hàng doanh nghiệp.",
         },
      ],
      educations: [
         { school: "Trường Đại học (mẫu)", major: "Quản trị kinh doanh", startDate: "2012", endDate: "2016" },
      ],
   },
};

const work = (company: string, position: string, startDate: string, endDate: string, description: string) =>
   ({ company, position, startDate, endDate, description });

/** Bản tiếng Anh giữ nguyên bố cục của bản tiếng Việt, chỉ thay phần chữ. */
const samplesEn: Record<TemplateId, CvData> = {
   chuan: {
      ...samplesVi.chuan,
      fullName: "Nguyen Thu Trang",
      jobTitle: "General Accountant",
      location: "Hanoi",
      summary: "Four years as a general accountant at trading companies. Skilled in financial statements, tax finalization and MISA software.",
      skills: [
         { skillName: "Financial reporting", level: "Advanced" },
         { skillName: "VAT, corporate and personal income tax", level: "Advanced" },
         { skillName: "MISA SME", level: "Expert" },
         { skillName: "Excel (Pivot, Power Query)", level: "Advanced" },
      ],
      experiences: [
         work("Trading company (sample)", "General Accountant", "03/2022", "Present",
            "Prepared monthly and quarterly financial statements for 2 legal entities.\nCut month-end closing from 7 to 4 days by standardizing debt reconciliation templates."),
         work("Accounting services company (sample)", "Accountant", "07/2020", "02/2022",
            "Handled bookkeeping and tax filing for 12 small businesses."),
      ],
      educations: [{ school: "University (sample)", major: "Accounting and Auditing", startDate: "2016", endDate: "2020" }],
      attachments: [{ type: "CERTIFICATE", name: "Chief Accountant Certificate", organization: "Training provider (sample)", yearOrLevel: "2023", description: "" }],
   },
   "cong-nghe": {
      ...samplesVi["cong-nghe"],
      fullName: "Tran Minh Quan",
      location: "Ho Chi Minh City",
      summary: "Backend developer with 3 years of Java and Spring Boot, used to designing APIs and tuning database queries for high-traffic systems.",
      experiences: [
         work("E-commerce company (sample)", "Backend Developer", "06/2023", "Present",
            "Built the order management service with Spring Boot.\nCut search API response time from 1.2 s to 300 ms by adding indexes and caching."),
      ],
      projects: [{ name: "Clinic booking system", description: "Personal project: booking API with email reminders and automated tests.", technologies: "Spring Boot, PostgreSQL, Docker", link: "" }],
      educations: [{ school: "University (sample)", major: "Software Engineering", startDate: "2018", endDate: "2022" }],
   },
   "sang-tao": {
      ...samplesVi["sang-tao"],
      fullName: "Le Hoai An",
      location: "Da Nang",
      summary: "Content writer for consumer brands, strong in data-driven content planning and working with designers to ship campaigns on time.",
      skills: [
         { skillName: "Content planning", level: "Advanced" },
         { skillName: "Copywriting", level: "Advanced" },
         { skillName: "Google Analytics 4", level: "Intermediate" },
         { skillName: "Canva, Figma", level: "Intermediate" },
      ],
      experiences: [
         work("Cosmetics company (sample)", "Content Marketing Executive", "01/2023", "Present",
            "Ran fan page and blog content for 2 product lines.\nGrew organic blog traffic 40% in 6 months by rewriting 30 posts around keywords."),
      ],
      educations: [{ school: "University (sample)", major: "Journalism and Communication", startDate: "2018", endDate: "2022" }],
   },
   "quan-ly": {
      ...samplesVi["quan-ly"],
      fullName: "Pham Duc Long",
      jobTitle: "Sales Manager",
      location: "Hanoi",
      summary: "Eight years in B2B sales, 4 of them leading a team of 12. Experienced in growing dealer channels and building account care processes.",
      skills: [
         { skillName: "Sales team management", level: "Expert" },
         { skillName: "B2B contract negotiation", level: "Advanced" },
         { skillName: "CRM (HubSpot)", level: "Advanced" },
      ],
      experiences: [
         work("Industrial equipment company (sample)", "Sales Manager", "02/2021", "Present",
            "Managed 12 sales staff in the northern region.\nGrew 2024 revenue 28% year on year and signed 35 new dealers."),
         work("Distribution company (sample)", "Sales Team Lead", "05/2017", "01/2021",
            "Led a team of 5 serving business customers."),
      ],
      educations: [{ school: "University (sample)", major: "Business Administration", startDate: "2012", endDate: "2016" }],
   },
};

export const templateGallery = TEMPLATE_OPTIONS.map((option) => ({
   ...option,
   sample: {
      vi: { ...samplesVi[option.id], language: "vi" },
      en: { ...samplesEn[option.id], language: "en" },
   } satisfies Record<CvLanguage, CvData>,
}));
