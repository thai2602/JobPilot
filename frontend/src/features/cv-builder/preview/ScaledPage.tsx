import { useEffect, useRef, useState } from "react";
import type { CvData } from "../CvContext";
import CvPreview from "./CvPreview";

/** Khổ A4 ở 96 dpi: mẫu CV được vẽ ở kích thước này rồi thu nhỏ cho vừa khung. */
const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;

/** Ảnh thu nhỏ của một CV. `crop` là phần chiều cao trang được giữ lại, tính từ trên xuống. */
export default function ScaledPage({ cv, crop = 0.72 }: { cv: CvData; crop?: number }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    // Chỉ là hình minh hoạ: liên kết bên trong không được nhận focus hay bấm
    frame.setAttribute("inert", "");
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / PAGE_WIDTH));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={frameRef} className="relative w-full overflow-hidden" style={{ height: PAGE_HEIGHT * crop * scale }} aria-hidden="true">
      <div
        className="cv-preview pointer-events-none absolute left-0 top-0 origin-top-left bg-white"
        style={{ width: PAGE_WIDTH, minHeight: PAGE_HEIGHT, transform: `scale(${scale})` }}
      >
        <CvPreview cvData={cv} />
      </div>
    </div>
  );
}
