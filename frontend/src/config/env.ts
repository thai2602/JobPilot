export const API_URL = (
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
  'http://localhost:8080'
).trim();

// Tạm ngưng đăng nhập Google; đổi thành false để bật lại
export const GOOGLE_LOGIN_PAUSED: boolean = true;

export const GOOGLE_CLIENT_ID = (
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_GOOGLE_CLIENT_ID) ||
  ''
).trim();
