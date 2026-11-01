'use client';

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Bot, CheckCircle2, Eye, FileUp, Layers, X, XCircle } from "lucide-react";
import CvPreview from "./preview/CvPreview";
import { templateGallery } from "./cvTemplateSamples";
import { readAuthUser } from "../../utils/auth";

/** Khổ A4 ở 96 dpi: mẫu CV được vẽ ở kích thước này rồi thu nhỏ cho vừa khung. */
const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;
/** Ảnh thu nhỏ chỉ cắt phần trên của trang, nơi có nội dung */
const THUMBNAIL_HEIGHT = PAGE_HEIGHT * 0.72;

type GalleryItem = (typeof templateGallery)[number];

const editorHref = (templateId: string) => `/cv-editor?mau=${templateId}`;

const features = [
   { icon: FileUp, title: "Nhập từ CV có sẵn", desc: "Tải lên CV dạng PDF, hệ thống trích xuất thông tin vào biểu mẫu để bạn chỉnh tiếp." },
   { icon: Layers, title: "Đổi mẫu, đổi màu bất kỳ lúc nào", desc: "Nội dung giữ nguyên khi bạn chuyển giữa các mẫu, xem trước ngay bên cạnh." },
   { icon: Bot, title: "Trợ lý AI nhận xét CV", desc: "Chấm điểm và gợi ý những phần nên viết lại cho rõ ràng, có số liệu hơn." },
   { icon: CheckCircle2, title: "Lưu nhiều phiên bản CV", desc: "Giữ nhiều bản CV và chọn bản phù hợp cho từng vị trí bạn nhắm tới." },
];

const tips = [
   {
      title: "Kinh nghiệm",
      bad: "Phụ trách chăm sóc khách hàng.",
      good: "Xử lý trung bình 40 yêu cầu/ngày, giữ tỷ lệ hài lòng 95%.",
   },
   {
      title: "Mục tiêu",
      bad: "Mong muốn học hỏi trong môi trường chuyên nghiệp.",
      good: "Muốn phát triển ở vai trò kế toán thuế, hướng tới kế toán trưởng trong 3 năm.",
   },
   {
      title: "Kỹ năng",
      bad: "Liệt kê 20 phần mềm, kể cả những thứ mới dùng thử.",
      good: "Chọn 5–8 kỹ năng đúng với mô tả công việc, ghi rõ mức thành thạo.",
   },
];

export default function CvTemplatesPage() {
   const [previewIndex, setPreviewIndex] = useState<number | null>(null);
   const [loggedIn, setLoggedIn] = useState(false);

   useEffect(() => setLoggedIn(Boolean(readAuthUser())), []);

   return (
      <div className="space-y-14 pb-16">
         <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
               <p className="text-sm font-bold uppercase tracking-wider text-emerald-700">Mẫu CV</p>
               <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Chọn mẫu, điền thông tin, hoàn thiện CV</h1>
               <p className="mt-3 text-base leading-relaxed text-slate-700">
                  Bốn mẫu CV miễn phí cho các nhóm ngành khác nhau. Mỗi mẫu dưới đây là bản xem trước thật của trình soạn CV, với nội dung minh hoạ.
               </p>
            </div>
            <div className="flex flex-wrap gap-3">
               <Link href="/cv-editor" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
                  Tạo CV trống <ArrowRight className="h-4 w-4" aria-hidden="true" />
               </Link>
               {loggedIn && (
                  <Link href="/cv-cua-toi" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
                     CV của tôi
                  </Link>
               )}
            </div>
         </header>

         <section aria-labelledby="templates-title" className="space-y-5">
            <h2 id="templates-title" className="sr-only">Các mẫu CV</h2>
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
               {templateGallery.map((template, index) => (
                  <li key={template.id} className="flex min-w-0 flex-col rounded-3xl border border-slate-200 bg-white p-3">
                     <button
                        type="button"
                        onClick={() => setPreviewIndex(index)}
                        className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 cursor-zoom-in"
                        aria-label={`Xem trước mẫu ${template.name}`}
                     >
                        <ScaledPage cv={template.sample} />
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 opacity-0 transition group-hover:bg-slate-900/40 group-hover:opacity-100 group-focus-visible:bg-slate-900/40 group-focus-visible:opacity-100">
                           <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-900">
                              <Eye className="h-4 w-4" aria-hidden="true" /> Xem trước
                           </span>
                        </span>
                     </button>
                     <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
                        <div className="flex items-center gap-2">
                           <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: template.color }} aria-hidden="true" />
                           <h3 className="text-base font-black text-slate-900">{template.name}</h3>
                        </div>
                        <p className="mb-4 mt-1.5 text-sm leading-relaxed text-slate-700">{template.desc}</p>
                        <Link
                           href={editorHref(template.id)}
                           className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
                        >
                           Dùng mẫu này <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                     </div>
                  </li>
               ))}
            </ul>
            <p className="text-[13px] text-slate-600">Nhân vật và công ty trong các mẫu là minh hoạ. Bạn có thể đổi mẫu và màu nhấn ngay trong trình soạn CV.</p>
         </section>

         <section aria-labelledby="features-title" className="space-y-5">
            <h2 id="features-title" className="text-2xl font-black tracking-tight text-slate-900">Trình soạn CV giúp bạn những gì</h2>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
               {features.map(({ icon: Icon, title, desc }) => (
                  <li key={title} className="rounded-3xl border border-slate-200 bg-white p-5">
                     <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                     </span>
                     <h3 className="mt-4 text-base font-black text-slate-900">{title}</h3>
                     <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{desc}</p>
                  </li>
               ))}
            </ul>
         </section>

         <section aria-labelledby="tips-title" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
               <div>
                  <h2 id="tips-title" className="text-2xl font-black tracking-tight text-slate-900">Viết sao cho nhà tuyển dụng đọc tiếp</h2>
                  <p className="mt-1.5 text-[15px] text-slate-700">Ba chỗ thường làm CV kém thuyết phục, và cách sửa.</p>
               </div>
               <Link href="/cam-nang/viet-cv-vuot-vong-loc-ats" className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800">
                  Đọc hướng dẫn viết CV đầy đủ <ArrowRight className="h-4 w-4" aria-hidden="true" />
               </Link>
            </div>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
               {tips.map((tip) => (
                  <li key={tip.title} className="rounded-3xl border border-slate-200 bg-white p-5">
                     <h3 className="text-base font-black text-slate-900">{tip.title}</h3>
                     <p className="mt-3 flex gap-2 text-sm leading-relaxed text-slate-700">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-label="Chưa tốt" />
                        <span>{tip.bad}</span>
                     </p>
                     <p className="mt-2 flex gap-2 text-sm leading-relaxed text-slate-900">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-label="Nên viết" />
                        <span>{tip.good}</span>
                     </p>
                  </li>
               ))}
            </ul>
         </section>

         <PreviewDialog
            index={previewIndex}
            onClose={() => setPreviewIndex(null)}
            onNavigate={setPreviewIndex}
         />
      </div>
   );
}

/** Vẽ mẫu CV ở khổ A4 rồi thu nhỏ theo chiều rộng khung chứa. */
function ScaledPage({ cv }: { cv: GalleryItem["sample"] }) {
   const frameRef = useRef<HTMLDivElement>(null);
   const [scale, setScale] = useState(0.3);

   useEffect(() => {
      const frame = frameRef.current;
      if (!frame) return;
      const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / PAGE_WIDTH));
      observer.observe(frame);
      return () => observer.disconnect();
   }, []);

   return (
      <div ref={frameRef} className="relative w-full overflow-hidden" style={{ height: THUMBNAIL_HEIGHT * scale }} aria-hidden="true">
         <div
            className="cv-preview pointer-events-none absolute left-0 top-0 origin-top-left bg-white"
            style={{ width: PAGE_WIDTH, minHeight: PAGE_HEIGHT, transform: `scale(${scale})` }}
         >
            <CvPreview cvData={cv} />
         </div>
      </div>
   );
}

function PreviewDialog({ index, onClose, onNavigate }: {
   index: number | null;
   onClose: () => void;
   onNavigate: (index: number) => void;
}) {
   const dialogRef = useRef<HTMLDialogElement>(null);
   const template = index === null ? null : templateGallery[index];

   // <dialog> có sẵn bẫy focus và đóng bằng Esc
   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (template && !dialog.open) dialog.showModal();
      if (!template && dialog.open) dialog.close();
   }, [template]);

   const step = (delta: number) => {
      if (index === null) return;
      onNavigate((index + delta + templateGallery.length) % templateGallery.length);
   };

   return (
      <dialog
         ref={dialogRef}
         onClose={onClose}
         onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
         aria-labelledby="template-preview-title"
         className="m-auto h-[min(92vh,1000px)] w-[min(94vw,880px)] max-w-none overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 p-0 backdrop:bg-slate-950/60"
      >
         {template && (
            <div className="flex h-full flex-col">
               <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2">
                     <button type="button" onClick={() => step(-1)} aria-label="Mẫu trước" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                     </button>
                     <h2 id="template-preview-title" className="truncate text-base font-black text-slate-900">{template.name}</h2>
                     <button type="button" onClick={() => step(1)} aria-label="Mẫu tiếp theo" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                     </button>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                     <Link href={editorHref(template.id)} className="hidden items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 sm:inline-flex">
                        Dùng mẫu này <ArrowRight className="h-4 w-4" aria-hidden="true" />
                     </Link>
                     <button type="button" onClick={onClose} aria-label="Đóng bản xem trước" className="grid h-9 w-9 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <X className="h-5 w-5" aria-hidden="true" />
                     </button>
                  </div>
               </div>
               <div className="flex-1 overflow-y-auto p-3 sm:p-6">
                  <div className="cv-preview mx-auto max-w-[794px] overflow-hidden rounded-2xl bg-white shadow-sm">
                     <CvPreview cvData={template.sample} />
                  </div>
               </div>
               <div className="border-t border-slate-200 bg-white p-3 sm:hidden">
                  <Link href={editorHref(template.id)} className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white">
                     Dùng mẫu này <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
               </div>
            </div>
         )}
      </dialog>
   );
}
