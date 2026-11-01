import type { Metadata } from "next";
import LoginPage from "../../features/auth/LoginPage";

export const metadata: Metadata = {
  title: "Đăng nhập | JobPilot",
  description: "Đăng nhập JobPilot để quản lý CV, việc làm đã lưu và hỏi trợ lý AI.",
};

export default function Page() {
  return <LoginPage />;
}
