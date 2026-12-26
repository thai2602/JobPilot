'use client';

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { isAuthRoute, isCvEditorRoute, isHandbookRoute } from "../utils/routes";

export default function RouteAwareMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const editorWorkspace = isCvEditorRoute(pathname) || isAuthRoute(pathname);

  // Cẩm nang, CV của tôi và Việc làm đã lưu: nền xám phủ hết chiều ngang để tấm nội dung trắng nổi lên.
  if (isHandbookRoute(pathname) || pathname === "/cv-cua-toi" || pathname === "/viec-lam-da-luu") {
    return (
      <main className="-mt-24 w-full flex-grow bg-slate-100 !pt-24">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6 md:py-10">{children}</div>
      </main>
    );
  }

  return (
    <main className={editorWorkspace
      ? "w-full max-w-none flex-grow p-0"
      : "mx-auto w-full max-w-[1200px] flex-grow px-3 py-8 sm:px-4 md:px-6 md:py-14"
    }>
      {children}
    </main>
  );
}
