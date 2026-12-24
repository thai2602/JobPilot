export const isCvEditorRoute = (pathname: string) =>
  pathname === "/cv-editor" || pathname.startsWith("/cv-cua-toi/chinh-sua/");

export const isHandbookRoute = (pathname: string) =>
  pathname === "/cam-nang" || pathname.startsWith("/cam-nang/");

export const isAuthRoute = (pathname: string) =>
  pathname === "/dang-nhap" || pathname === "/dang-ky";
