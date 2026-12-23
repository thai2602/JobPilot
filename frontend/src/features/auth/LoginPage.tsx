'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { type FormEvent, useState, useEffect } from "react";
import { clearAuthUser, readAuthUser, setAuthSession, type AuthUser } from "../../utils/auth";
import { loginUser, loginWithGoogle } from "../../services/authApi";
import AuthShell, {
   AuthDivider,
   GoogleIcon,
   authInputClass,
   authLabelClass,
   authLinkClass,
   authPrimaryButtonClass,
   authSecondaryButtonClass,
   authToggleClass,
} from "./AuthShell";
import { GOOGLE_CLIENT_ID } from "../../config/env";

interface GoogleCredentialResponse {
   credential?: string;
}

interface GooglePromptMomentNotification {
   isNotDisplayed?: () => boolean;
   isSkippedMoment?: () => boolean;
   isDismissedMoment?: () => boolean;
   getNotDisplayedReason?: () => string;
   getSkippedReason?: () => string;
   getDismissedReason?: () => string;
}

declare global {
   interface Window {
      google?: {
         accounts: {
            id: {
               initialize: (options: {
                  client_id: string;
                  callback: (response: GoogleCredentialResponse) => void;
               }) => void;
               prompt: (listener?: (notification: GooglePromptMomentNotification) => void) => void;
            };
         };
      };
   }
}

function mapGooglePromptReason(reason: string): string {
   const mapping: Record<string, string> = {
      invalid_client: "Google Client ID không hợp lệ",
      missing_client_id: "Thiếu Google Client ID",
      unregistered_origin: "Domain hiện tại chưa được khai báo trong Google Console",
      secure_http_required: "Google Sign-In yêu cầu HTTPS (localhost là ngoại lệ)",
      browser_not_supported: "Trình duyệt hiện tại không hỗ trợ Google Sign-In",
      opt_out_or_no_session: "Trình duyệt không có phiên đăng nhập Google hợp lệ",
      suppressed_by_user: "Google prompt đã bị người dùng tắt trước đó",
      unknown_reason: "Google prompt không thể hiển thị",
   };

   return mapping[reason] ?? `Google prompt bị bỏ qua (${reason})`;
}

function buildNameFromEmail(email: string) {
   const localPart = email.split("@")[0] ?? "user";
   return localPart
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
}

function decodeGoogleProfile(idToken: string): { email: string; name?: string; picture?: string } | null {
   try {
      const payloadSegment = idToken.split(".")[1];
      if (!payloadSegment) {
         return null;
      }

      const normalized = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
      const decoded = new TextDecoder().decode(Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)));
      const payload = JSON.parse(decoded) as { email?: string; name?: string; picture?: string };

      if (typeof payload.email === "string" && payload.email.trim()) {
         return {
            email: payload.email.trim().toLowerCase(),
            name: typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : undefined,
            picture: typeof payload.picture === "string" && payload.picture.trim() ? payload.picture : undefined,
         };
      }

      return null;
   } catch {
      return null;
   }
}

function getSafeNextPath() {
   if (typeof window === "undefined") return "/";
   const requestedPath = new URLSearchParams(window.location.search).get("next");
   if (!requestedPath?.startsWith("/") || requestedPath.startsWith("//")) return "/";
   try {
      const resolved = new URL(requestedPath, window.location.origin);
      return resolved.origin === window.location.origin
         ? `${resolved.pathname}${resolved.search}${resolved.hash}`
         : "/";
   } catch {
      return "/";
   }
}

export default function LoginPage() {
   const router = useRouter();
   const [showPassword, setShowPassword] = useState(false);
   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [errorMessage, setErrorMessage] = useState("");
   const [isSubmitting, setIsSubmitting] = useState(false);
   const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
   const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
   const [isCheckingSession, setIsCheckingSession] = useState(true);

   useEffect(() => {
      setCurrentUser(readAuthUser());
      const suggestedEmail = new URLSearchParams(window.location.search).get("email")?.trim().toLowerCase();
      if (suggestedEmail) setEmail(suggestedEmail);
      setIsCheckingSession(false);
   }, []);

   const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !password) {
         setErrorMessage("Vui lòng nhập email và mật khẩu để đăng nhập.");
         return;
      }

      setIsSubmitting(true);
      setErrorMessage("");

      try {
         const loginRes = await loginUser({
            email: trimmedEmail,
            password,
         });

         const now = new Date().toISOString();
         setAuthSession({
            name: buildNameFromEmail(trimmedEmail),
            email: trimmedEmail,
            authProvider: "LOCAL",
            lastLoginAt: now,
         }, loginRes.accessToken);

         setCurrentUser(readAuthUser());
         router.replace(getSafeNextPath());
      } catch (error) {
         if (error instanceof Error && error.message.trim()) {
            setErrorMessage(error.message);
         } else {
            setErrorMessage("Đăng nhập thất bại. Vui lòng kiểm tra lại email hoặc mật khẩu.");
         }
      } finally {
         setIsSubmitting(false);
      }
   };

   const handleGoogleLogin = async () => {
      setErrorMessage("");

      if (!GOOGLE_CLIENT_ID) {
         setErrorMessage("Thiếu cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID ở frontend.");
         return;
      }

      if (!window.google?.accounts?.id) {
         setErrorMessage("Google SDK chưa sẵn sàng. Vui lòng tải lại trang.");
         return;
      }

      setIsGoogleSubmitting(true);
      let callbackTriggered = false;
      const timeoutId = window.setTimeout(() => {
         if (!callbackTriggered) {
            setIsGoogleSubmitting(false);
            setErrorMessage("Google chưa phản hồi. Hãy kiểm tra popup/FedCM, cấu hình Google Client ID và Authorized JavaScript origins.");
         }
      }, 15000);

      window.google.accounts.id.initialize({
         client_id: GOOGLE_CLIENT_ID,
         callback: async (response: GoogleCredentialResponse) => {
               callbackTriggered = true;
               window.clearTimeout(timeoutId);

               try {
                  if (!response.credential) {
                     throw new Error("Không lấy được Google ID token.");
                  }

                  const loginRes = await loginWithGoogle({ idToken: response.credential });

                  const googleProfile = decodeGoogleProfile(response.credential);
                  if (!googleProfile) {
                     throw new Error("Không lấy được email từ tài khoản Google.");
                  }

                  const now = new Date().toISOString();
                  setAuthSession({
                     name: googleProfile.name ?? buildNameFromEmail(googleProfile.email),
                     email: googleProfile.email,
                     avatarDataUrl: googleProfile.picture,
                     authProvider: "GOOGLE",
                     lastLoginAt: now,
                  }, loginRes.accessToken);

                  setCurrentUser(readAuthUser());
                  router.replace(getSafeNextPath());
               } catch (error) {
                  if (error instanceof Error && error.message.trim()) {
                     setErrorMessage(error.message);
                  } else {
                     setErrorMessage("Đăng nhập Google thất bại.");
                  }
               } finally {
                  setIsGoogleSubmitting(false);
               }
         },
      });

      window.google.accounts.id.prompt((notification) => {
         if (callbackTriggered) {
            return;
         }

         if (notification.isNotDisplayed?.()) {
            window.clearTimeout(timeoutId);
            setIsGoogleSubmitting(false);
            const reason = notification.getNotDisplayedReason?.() ?? "unknown_reason";
            setErrorMessage(`Google Sign-In chưa thể hiển thị: ${mapGooglePromptReason(reason)}.`);
            return;
         }

         if (notification.isSkippedMoment?.()) {
            window.clearTimeout(timeoutId);
            setIsGoogleSubmitting(false);
            const reason = notification.getSkippedReason?.() ?? "unknown_reason";
            setErrorMessage(`Google Sign-In bị bỏ qua: ${mapGooglePromptReason(reason)}.`);
            return;
         }

         if (notification.isDismissedMoment?.()) {
            const dismissedReason = notification.getDismissedReason?.() ?? "unknown_reason";
            if (dismissedReason !== "credential_returned") {
               window.clearTimeout(timeoutId);
               setIsGoogleSubmitting(false);
               setErrorMessage(`Google Sign-In đã đóng: ${mapGooglePromptReason(dismissedReason)}.`);
            }
         }
      });
   };

   const userInitial = currentUser?.name?.trim().charAt(0).toUpperCase() ?? "U";

   const aside = (
      <>
         <div>
            <h2 className="mb-4 text-[28px] font-extrabold leading-tight tracking-tight text-slate-900">
               Chào mừng trở lại! 👋
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
               Đăng nhập để tiếp tục hành trình nghề nghiệp của bạn cùng JobPilot.
            </p>
         </div>

         <div className="rounded-2xl border border-slate-400/20 bg-white/90 p-5 backdrop-blur">
            <p className="mb-2.5 text-[13px] font-bold text-slate-900">Sau khi đăng nhập, bạn có thể:</p>
            {/* Tính năng thật của tài khoản, thay cho lời chứng thực giả trước đây */}
            <ul className="grid gap-2 text-[13px] leading-normal text-slate-700">
               {[
                  "Tạo và chỉnh sửa CV theo mẫu, nhờ AI chấm điểm",
                  "Lưu việc làm để xem lại và so sánh",
                  "Nhận gợi ý việc làm phù hợp với CV",
               ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                     <span aria-hidden="true" className="font-extrabold text-emerald-700">✓</span>
                     {item}
                  </li>
               ))}
            </ul>
         </div>
      </>
   );

   if (isCheckingSession) {
      return (
         <AuthShell aside={aside}>
            <div role="status" className="h-80 animate-pulse rounded-3xl bg-slate-100" aria-label="Đang kiểm tra phiên đăng nhập" />
         </AuthShell>
      );
   }

   return (
      <AuthShell aside={aside}>
         {currentUser ? (
            <div className="text-center">
               <h1 className="mb-2 text-[26px] font-bold tracking-tight text-slate-900">Bạn đã đăng nhập</h1>
               <p className="mb-6 text-sm text-slate-500">Profile người dùng đang hoạt động trên JobPilot.</p>

               <div className="mb-5 flex items-center gap-3.5 rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-left">
                  <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-emerald-700 font-extrabold text-white">
                     {userInitial}
                  </div>
                  <div className="min-w-0">
                     <p className="truncate text-[15px] font-extrabold text-slate-900">{currentUser.name}</p>
                     <p className="mt-1 truncate text-[13px] text-slate-700">{currentUser.email}</p>
                  </div>
               </div>

               <div className="flex flex-col gap-3">
                  <button type="button" className={authPrimaryButtonClass} onClick={() => router.push("/")}>
                     Về trang chủ
                  </button>
                  <button
                     type="button"
                     className={authSecondaryButtonClass}
                     onClick={() => {
                        clearAuthUser();
                        setCurrentUser(null);
                     }}
                  >
                     Đăng xuất
                  </button>
               </div>
            </div>
         ) : (
            <>
               <h1 className="mb-8 text-center text-[26px] font-bold tracking-tight text-slate-900">Đăng nhập</h1>

               <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                  <div>
                     <label htmlFor="login-email" className={authLabelClass}>Email</label>
                     <input
                        id="login-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        aria-invalid={Boolean(errorMessage)}
                        aria-describedby={errorMessage ? "login-error" : undefined}
                        placeholder="ban@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className={authInputClass}
                     />
                  </div>

                  <div>
                     <label htmlFor="login-password" className={authLabelClass}>Mật khẩu</label>
                     <div className="relative">
                        <input
                           id="login-password"
                           name="password"
                           type={showPassword ? "text" : "password"}
                           autoComplete="current-password"
                           required
                           aria-invalid={Boolean(errorMessage)}
                           aria-describedby={errorMessage ? "login-error" : undefined}
                           placeholder="••••••••"
                           value={password}
                           onChange={(event) => setPassword(event.target.value)}
                           className={`${authInputClass} pr-12`}
                        />
                        <button
                           type="button"
                           onClick={() => setShowPassword(!showPassword)}
                           aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                           aria-pressed={showPassword}
                           className={authToggleClass}
                        >
                           {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                     </div>
                     <div className="mt-3 flex justify-end">
                        <button
                           type="button"
                           onClick={() => setErrorMessage("Tính năng đặt lại mật khẩu chưa được hỗ trợ. Vui lòng liên hệ quản trị viên hệ thống.")}
                           className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
                        >
                           Quên mật khẩu?
                        </button>
                     </div>
                  </div>

                  {errorMessage && (
                     <p id="login-error" role="alert" className="text-[13px] font-semibold text-red-600">{errorMessage}</p>
                  )}

                  <button type="submit" disabled={isSubmitting || isGoogleSubmitting} className={authPrimaryButtonClass}>
                     {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"} <ArrowRight className="h-4 w-4" />
                  </button>

                  <AuthDivider />

                  <button
                     type="button"
                     disabled={isSubmitting || isGoogleSubmitting}
                     onClick={handleGoogleLogin}
                     className={authSecondaryButtonClass}
                  >
                     <GoogleIcon />
                     {isGoogleSubmitting ? "Đang mở Google..." : "Tiếp tục với Google"}
                  </button>
               </form>

               <p className="mt-8 text-center text-[13px] text-slate-500">
                  Chưa có tài khoản?{" "}
                  <Link href="/dang-ky" className={authLinkClass}>Đăng ký miễn phí</Link>
               </p>
            </>
         )}
      </AuthShell>
   );
}
