'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, User, Mail, Lock, CheckCircle2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import AuthShell, {
   AuthDivider,
   GoogleIcon,
   authIconClass,
   authInputClass,
   authLabelClass,
   authLinkClass,
   authPrimaryButtonClass,
   authSecondaryButtonClass,
   authToggleClass,
} from "./AuthShell";
import { loginWithGoogle, registerUser } from "../../services/authApi";
import { readAuthUser, saveAccountProfile, setAuthSession } from "../../utils/auth";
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

interface PasswordStrength {
   label: "Yếu" | "Trung bình" | "Mạnh";
   bars: number;
   color: string;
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

function getPasswordStrength(password: string): PasswordStrength {
   if (!password) {
      return { label: "Yếu", bars: 1, color: "#ef4444" };
   }

   const score = [
      password.length >= 8,
      /[a-z]/.test(password) && /[A-Z]/.test(password),
      /\d/.test(password),
      /[^A-Za-z0-9]/.test(password),
   ].filter(Boolean).length;

   if (password.length < 8 || score <= 1) {
      return { label: "Yếu", bars: 1, color: "#ef4444" };
   }

   if (score <= 3) {
      return { label: "Trung bình", bars: 2, color: "#f59e0b" };
   }

   return { label: "Mạnh", bars: 4, color: "#0f4c51" };
}

const perks = [
   "Lưu và quản lý nhiều mẫu CV",
   "Nhận gợi ý việc làm phù hợp",
   "Lưu việc làm để xem lại và so sánh",
   "Hỏi trợ lý AI về thị trường và mức lương",
];

export default function RegisterPage() {
   const router = useRouter();
   const [showPassword, setShowPassword] = useState(false);
   const [showConfirmPassword, setShowConfirmPassword] = useState(false);
   const [fullName, setFullName] = useState("");
   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [confirmPassword, setConfirmPassword] = useState("");
   const [acceptedTerms, setAcceptedTerms] = useState(false);
   const [isSubmitting, setIsSubmitting] = useState(false);
   const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
   const [errorMessage, setErrorMessage] = useState("");
   const [successMessage, setSuccessMessage] = useState("");
   const [isCheckingSession, setIsCheckingSession] = useState(true);
   const passwordStrength = getPasswordStrength(password);

   useEffect(() => {
      if (readAuthUser()) {
         router.replace("/ho-so-nguoi-dung");
         return;
      }
      setIsCheckingSession(false);
   }, [router]);

   const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      const trimmedEmail = email.trim().toLowerCase();
      const normalizedName = fullName.trim().replace(/\s+/g, " ");

      if (normalizedName.length < 2 || normalizedName.length > 80) {
         setErrorMessage("Họ và tên cần có từ 2 đến 80 ký tự.");
         return;
      }

      if (!trimmedEmail) {
         setErrorMessage("Vui lòng nhập email.");
         return;
      }

      if (password.length < 8) {
         setErrorMessage("Mật khẩu phải có ít nhất 8 ký tự.");
         return;
      }

      if (password !== confirmPassword) {
         setErrorMessage("Mật khẩu xác nhận chưa khớp.");
         return;
      }

      if (!acceptedTerms) {
         setErrorMessage("Vui lòng đồng ý điều khoản để tiếp tục.");
         return;
      }

      setIsSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");

      try {
         await registerUser({
            email: trimmedEmail,
            password,
         });

         const createdAt = new Date().toISOString();
         saveAccountProfile(trimmedEmail, { name: normalizedName, createdAt });

         setSuccessMessage("Đăng ký thành công. Bạn sẽ được chuyển sang trang đăng nhập.");
         setTimeout(() => {
            router.replace(`/dang-nhap?email=${encodeURIComponent(trimmedEmail)}`);
         }, 1200);
      } catch (error) {
         if (error instanceof Error && error.message.trim()) {
            setErrorMessage(error.message);
         } else {
            setErrorMessage("Đăng ký thất bại. Vui lòng thử lại.");
         }
      } finally {
         setIsSubmitting(false);
      }
   };

   const handleGoogleRegister = async () => {
      setErrorMessage("");
      setSuccessMessage("");

      if (!acceptedTerms) {
         setErrorMessage("Vui lòng đồng ý điều khoản để tiếp tục với Google.");
         return;
      }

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

                  const loginResult = await loginWithGoogle({ idToken: response.credential });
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
                     createdAt: now,
                     lastLoginAt: now,
                  }, loginResult.accessToken);

                  router.push("/");
               } catch (error) {
                  if (error instanceof Error && error.message.trim()) {
                     setErrorMessage(error.message);
                  } else {
                     setErrorMessage("Đăng ký bằng Google thất bại.");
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

   const aside = (
      <>
         <div>
            <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-slate-900">Mở khóa toàn bộ tính năng</h2>
            <p className="mb-8 text-sm leading-relaxed text-slate-700">
               Tạo tài khoản miễn phí và bắt đầu hành trình sự nghiệp ngay hôm nay.
            </p>

            <div className="flex flex-col gap-4">
               {perks.map((perk) => (
                  <div key={perk} className="flex items-start gap-3">
                     <div className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-emerald-500/20 bg-white/90">
                        <CheckCircle2 className="h-[13px] w-[13px] text-emerald-700" />
                     </div>
                     <span className="text-sm leading-normal text-slate-900">{perk}</span>
                  </div>
               ))}
            </div>
         </div>

         <p className="border-t border-slate-400/20 pt-7 text-xs leading-relaxed text-slate-600">
            Miễn phí, không cần thẻ thanh toán. Bạn có thể xoá dữ liệu trên thiết bị bất cứ lúc nào trong trang hồ sơ.
         </p>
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
         <div className="mx-auto mb-6 flex w-32 gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((step) => (
               <div
                  key={step}
                  className={`h-1 flex-1 rounded-full ${step === 1 ? "bg-emerald-500" : step === 2 ? "bg-emerald-200" : "bg-slate-300"}`}
               />
            ))}
         </div>

         <h1 className="mb-8 text-center text-[26px] font-bold tracking-tight text-slate-900">Tạo tài khoản</h1>

         <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
               <label htmlFor="register-name" className={authLabelClass}>Họ và tên</label>
               <div className="relative">
                  <User className={authIconClass} />
                  <input
                     id="register-name"
                     name="name"
                     type="text"
                     autoComplete="name"
                     required
                     maxLength={80}
                     placeholder="Nguyễn Văn A"
                     value={fullName}
                     onChange={(event) => setFullName(event.target.value)}
                     className={`${authInputClass} pl-11`}
                  />
               </div>
            </div>

            <div>
               <label htmlFor="register-email" className={authLabelClass}>Email</label>
               <div className="relative">
                  <Mail className={authIconClass} />
                  <input
                     id="register-email"
                     name="email"
                     type="email"
                     autoComplete="email"
                     required
                     placeholder="ban@example.com"
                     value={email}
                     onChange={(event) => setEmail(event.target.value)}
                     className={`${authInputClass} pl-11`}
                  />
               </div>
            </div>

            <div>
               <label htmlFor="register-password" className={authLabelClass}>Mật khẩu</label>
               <div className="relative">
                  <Lock className={authIconClass} />
                  <input
                     id="register-password"
                     name="password"
                     type={showPassword ? "text" : "password"}
                     autoComplete="new-password"
                     required
                     minLength={8}
                     aria-describedby="password-strength"
                     placeholder="Tối thiểu 8 ký tự"
                     value={password}
                     onChange={(event) => setPassword(event.target.value)}
                     className={`${authInputClass} pl-11 pr-12`}
                  />
                  <button
                     type="button"
                     onClick={() => setShowPassword(!showPassword)}
                     aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                     aria-pressed={showPassword}
                     className={authToggleClass}
                  >
                     {showPassword ? <EyeOff className="h-[15px] w-[15px]" /> : <Eye className="h-[15px] w-[15px]" />}
                  </button>
               </div>
               <div className="mt-2 flex gap-1 px-4">
                  {[1, 2, 3, 4].map((i) => (
                     <div
                        key={i}
                        className="h-[3px] flex-1 rounded-full"
                        style={{ background: i <= passwordStrength.bars ? passwordStrength.color : "#f1f5f9" }}
                     />
                  ))}
               </div>
               <p id="password-strength" aria-live="polite" className="mt-1 px-4 text-[11px] text-slate-500">
                  Độ mạnh: <span className="font-bold" style={{ color: passwordStrength.color }}>{passwordStrength.label}</span>
               </p>
            </div>

            <div>
               <label htmlFor="register-confirm-password" className={authLabelClass}>Xác nhận mật khẩu</label>
               <div className="relative">
                  <Lock className={authIconClass} />
                  <input
                     id="register-confirm-password"
                     name="confirmPassword"
                     type={showConfirmPassword ? "text" : "password"}
                     autoComplete="new-password"
                     required
                     placeholder="Nhập lại mật khẩu"
                     value={confirmPassword}
                     onChange={(event) => setConfirmPassword(event.target.value)}
                     className={`${authInputClass} pl-11 pr-12`}
                  />
                  <button
                     type="button"
                     onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                     aria-label={showConfirmPassword ? "Ẩn mật khẩu xác nhận" : "Hiện mật khẩu xác nhận"}
                     aria-pressed={showConfirmPassword}
                     className={authToggleClass}
                  >
                     {showConfirmPassword ? <EyeOff className="h-[15px] w-[15px]" /> : <Eye className="h-[15px] w-[15px]" />}
                  </button>
               </div>
            </div>

            <div className="flex items-start gap-2.5">
               <input
                  id="register-terms"
                  name="acceptedTerms"
                  type="checkbox"
                  required
                  aria-describedby="register-terms-description"
                  checked={acceptedTerms}
                  onChange={(event) => setAcceptedTerms(event.target.checked)}
                  className="mt-0.5 accent-emerald-500"
               />
               <span id="register-terms-description" className="text-xs leading-relaxed text-slate-500">
                  <label htmlFor="register-terms" className="cursor-pointer">Tôi đồng ý với</label>{" "}
                  <button
                     type="button"
                     onClick={() => setErrorMessage("Tài liệu Điều khoản dịch vụ chưa được cung cấp trong dự án và cần hoàn thiện trước khi phát hành production.")}
                     className="font-semibold text-emerald-700 underline underline-offset-2"
                  >
                     Điều khoản dịch vụ
                  </button>
                  {" "}và{" "}
                  <button
                     type="button"
                     onClick={() => setErrorMessage("Tài liệu Chính sách bảo mật chưa được cung cấp trong dự án và cần hoàn thiện trước khi phát hành production.")}
                     className="font-semibold text-emerald-700 underline underline-offset-2"
                  >
                     Chính sách bảo mật
                  </button>
               </span>
            </div>

            {errorMessage && (
               <p role="alert" className="text-[13px] font-semibold text-red-600">{errorMessage}</p>
            )}

            {successMessage && (
               <p role="status" aria-live="polite" className="text-[13px] font-semibold text-emerald-600">{successMessage}</p>
            )}

            <button type="submit" disabled={isSubmitting || isGoogleSubmitting} className={authPrimaryButtonClass}>
               {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản ngay"}
            </button>

            <AuthDivider />

            <button
               type="button"
               disabled={isSubmitting || isGoogleSubmitting}
               onClick={handleGoogleRegister}
               className={authSecondaryButtonClass}
            >
               <GoogleIcon />
               {isGoogleSubmitting ? "Đang mở Google..." : "Đăng ký bằng Google"}
            </button>
         </form>

         <p className="mt-8 text-center text-[13px] text-slate-500">
            Đã có tài khoản?{" "}
            <Link href="/dang-nhap" className={authLinkClass}>Đăng nhập</Link>
         </p>
      </AuthShell>
   );
}
