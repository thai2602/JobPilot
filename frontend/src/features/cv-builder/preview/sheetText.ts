/**
 * Chữ in trên tờ CV. Ngôn ngữ này chọn riêng cho từng CV, không theo ngôn ngữ giao diện:
 * người dùng web tiếng Việt vẫn có thể cần một CV tiếng Anh, và ngược lại.
 */
export type CvLanguage = "vi" | "en";

export const toCvLanguage = (value: unknown): CvLanguage => (value === "en" ? "en" : "vi");

const vi = {
   fullName: "Họ và tên",
   jobTitle: "Vị trí ứng tuyển",
   contact: "Liên hệ",
   summary: "Giới thiệu",
   experience: "Kinh nghiệm làm việc",
   projects: "Dự án",
   education: "Học vấn",
   skills: "Kỹ năng",
   attachments: "Chứng chỉ & Giải thưởng",
   position: "Vị trí",
   school: "Tên trường",
   projectName: "Tên dự án",
   attachmentName: "Tên chứng chỉ / giải thưởng",
};

export type SheetText = typeof vi;

export const SHEET_TEXT: Record<CvLanguage, SheetText> = {
   vi,
   en: {
      fullName: "Full name",
      jobTitle: "Target position",
      contact: "Contact",
      summary: "Profile",
      experience: "Work experience",
      projects: "Projects",
      education: "Education",
      skills: "Skills",
      attachments: "Certificates & awards",
      position: "Position",
      school: "School name",
      projectName: "Project name",
      attachmentName: "Certificate / award name",
   },
};
