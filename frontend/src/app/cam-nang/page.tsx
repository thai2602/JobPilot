import type { Metadata } from "next";
import HandbookPage from "../../features/blog/HandbookPage";

export const metadata: Metadata = {
  title: "Cẩm nang tìm việc | JobPilot",
  description: "Hướng dẫn viết CV, chuẩn bị phỏng vấn, hiểu lương gross/net và chọn nơi làm việc phù hợp.",
};

export default function Page() {
  return <HandbookPage />;
}
