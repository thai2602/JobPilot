'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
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
import { useGooglePromptReason } from "./useGooglePromptReason";
import { loginWithGoogle, registerUser } from "../../services/authApi";
import { readAuthUser, saveAccountProfile, setAuthSession } from "../../utils/auth";
import { GOOGLE_CLIENT_ID, GOOGLE_LOGIN_PAUSED } from "../../config/env";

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
   label: "weak" | "medium" | "strong";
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
      return { label: "weak", bars: 1, color: "#ef4444" };
   }

   const score = [
      password.length >= 8,
      /[a-z]/.test(password) && /[A-Z]/.test(password),
      /\d/.test(password),
      /[^A-Za-z0-9]/.test(password),
   ].filter(Boolean).length;

   if (password.length < 8 || score <= 1) {
      return { label: "weak", bars: 1, color: "#ef4444" };
   }

   if (score <= 3) {
      return { label: "medium", bars: 2, color: "#f59e0b" };
   }

   return { label: "strong", bars: 4, color: "#0f4c51" };
}

const perks = ["perkCv", "perkSuggest", "perkSave", "perkAssistant"] as const;

export default function RegisterPage() {
   const t = useTranslations("auth");
   const tPage = useTranslations("auth.register");
   const tGoogle = useTranslations("auth.google");
   const googleReason = useGooglePromptReason();
   const tNav = useTranslations("nav");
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
         setErrorMessage(tPage("nameLength"));
         return;
      }

      if (!trimmedEmail) {
         setErrorMessage(tPage("emailRequired"));
         return;
      }

      if (password.length < 8) {
         setErrorMessage(tPage("passwordShort"));
         return;
      }

      if (password !== confirmPassword) {
         setErrorMessage(tPage("passwordMismatch"));
         return;
      }

      if (!acceptedTerms) {
         setErrorMessage(tPage("termsRequired"));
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

         setSuccessMessage(tPage("success"));
         setTimeout(() => {
            router.replace(`/dang-nhap?email=${encodeURIComponent(trimmedEmail)}`);
         }, 1200);
      } catch (error) {
         if (error instanceof Error && error.message.trim()) {
            setErrorMessage(error.message);
         } else {
            setErrorMessage(tPage("failed"));
         }
      } finally {
         setIsSubmitting(false);
      }
   };

   const handleGoogleRegister = async () => {
      setErrorMessage("");
      setSuccessMessage("");

      if (GOOGLE_LOGIN_PAUSED) {
         setErrorMessage(tGoogle("paused"));
         return;
      }

      if (!acceptedTerms) {
         setErrorMessage(tPage("termsRequiredGoogle"));
         return;
      }

      if (!GOOGLE_CLIENT_ID) {
         setErrorMessage(tGoogle("missingClientId"));
         return;
      }

      if (!window.google?.accounts?.id) {
         setErrorMessage(tGoogle("sdkNotReady"));
         return;
      }

      setIsGoogleSubmitting(true);
      let callbackTriggered = false;
      const timeoutId = window.setTimeout(() => {
         if (!callbackTriggered) {
            setIsGoogleSubmitting(false);
            setErrorMessage(tGoogle("noResponse"));
         }
      }, 15000);

      window.google.accounts.id.initialize({
         client_id: GOOGLE_CLIENT_ID,
         callback: async (response: GoogleCredentialResponse) => {
               callbackTriggered = true;
               window.clearTimeout(timeoutId);

               try {
                  if (!response.credential) {
                     throw new Error(tGoogle("noIdToken"));
                  }

                  const loginResult = await loginWithGoogle({ idToken: response.credential });
                  const googleProfile = decodeGoogleProfile(response.credential);
                  if (!googleProfile) {
                     throw new Error(tGoogle("noEmail"));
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
                     setErrorMessage(tPage("googleFailed"));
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
            setErrorMessage(tGoogle("notDisplayed", { reason: googleReason(reason) }));
            return;
         }

         if (notification.isSkippedMoment?.()) {
            window.clearTimeout(timeoutId);
            setIsGoogleSubmitting(false);
            const reason = notification.getSkippedReason?.() ?? "unknown_reason";
            setErrorMessage(tGoogle("skipped", { reason: googleReason(reason) }));
            return;
         }

         if (notification.isDismissedMoment?.()) {
            const dismissedReason = notification.getDismissedReason?.() ?? "unknown_reason";
            if (dismissedReason !== "credential_returned") {
               window.clearTimeout(timeoutId);
               setIsGoogleSubmitting(false);
               setErrorMessage(tGoogle("dismissed", { reason: googleReason(dismissedReason) }));
            }
         }
      });
   };

   const aside = (
      <>
         <div>
            <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-slate-900">{tPage("asideTitle")}</h2>
            <p className="mb-8 text-sm leading-relaxed text-slate-700">
               {tPage("asideText")}
            </p>

            <div className="flex flex-col gap-4">
               {perks.map((perk) => (
                  <div key={perk} className="flex items-start gap-3">
                     <div className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-emerald-500/20 bg-white/90">
                        <CheckCircle2 className="h-[13px] w-[13px] text-emerald-700" />
                     </div>
                     <span className="text-sm leading-normal text-slate-900">{tPage(perk)}</span>
                  </div>
               ))}
            </div>
         </div>

         <p className="border-t border-slate-400/20 pt-7 text-xs leading-relaxed text-slate-600">
            {tPage("asideNote")}
         </p>
      </>
   );

   if (isCheckingSession) {
      return (
         <AuthShell aside={aside}>
            <div role="status" className="h-80 animate-pulse rounded-3xl bg-slate-100" aria-label={t("checkingSession")} />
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

         <h1 className="mb-8 text-center text-[26px] font-bold tracking-tight text-slate-900">{tPage("title")}</h1>

         <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
               <label htmlFor="register-name" className={authLabelClass}>{tPage("fullName")}</label>
               <div className="relative">
                  <User className={authIconClass} />
                  <input
                     id="register-name"
                     name="name"
                     type="text"
                     autoComplete="name"
                     required
                     maxLength={80}
                     placeholder={tPage("fullNamePlaceholder")}
                     value={fullName}
                     onChange={(event) => setFullName(event.target.value)}
                     className={`${authInputClass} pl-11`}
                  />
               </div>
            </div>

            <div>
               <label htmlFor="register-email" className={authLabelClass}>{t("email")}</label>
               <div className="relative">
                  <Mail className={authIconClass} />
                  <input
                     id="register-email"
                     name="email"
                     type="email"
                     autoComplete="email"
                     required
                     placeholder={t("emailPlaceholder")}
                     value={email}
                     onChange={(event) => setEmail(event.target.value)}
                     className={`${authInputClass} pl-11`}
                  />
               </div>
            </div>

            <div>
               <label htmlFor="register-password" className={authLabelClass}>{t("password")}</label>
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
                     placeholder={tPage("passwordPlaceholder")}
                     value={password}
                     onChange={(event) => setPassword(event.target.value)}
                     className={`${authInputClass} pl-11 pr-12`}
                  />
                  <button
                     type="button"
                     onClick={() => setShowPassword(!showPassword)}
                     aria-label={showPassword ? t("hidePassword") : t("showPassword")}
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
                  {tPage("strength")} <span className="font-bold" style={{ color: passwordStrength.color }}>{tPage(passwordStrength.label)}</span>
               </p>
            </div>

            <div>
               <label htmlFor="register-confirm-password" className={authLabelClass}>{tPage("confirmPassword")}</label>
               <div className="relative">
                  <Lock className={authIconClass} />
                  <input
                     id="register-confirm-password"
                     name="confirmPassword"
                     type={showConfirmPassword ? "text" : "password"}
                     autoComplete="new-password"
                     required
                     placeholder={tPage("confirmPlaceholder")}
                     value={confirmPassword}
                     onChange={(event) => setConfirmPassword(event.target.value)}
                     className={`${authInputClass} pl-11 pr-12`}
                  />
                  <button
                     type="button"
                     onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                     aria-label={showConfirmPassword ? tPage("hideConfirm") : tPage("showConfirm")}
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
                  <label htmlFor="register-terms" className="cursor-pointer">{tPage("agree")}</label>{" "}
                  <button
                     type="button"
                     onClick={() => setErrorMessage(tPage("termsMissing"))}
                     className="font-semibold text-emerald-700 underline underline-offset-2"
                  >
                     {tPage("terms")}
                  </button>
                  {" "}{tPage("and")}{" "}
                  <button
                     type="button"
                     onClick={() => setErrorMessage(tPage("privacyMissing"))}
                     className="font-semibold text-emerald-700 underline underline-offset-2"
                  >
                     {tPage("privacy")}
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
               {isSubmitting ? tPage("submitting") : tPage("submit")}
            </button>

            <AuthDivider />

            <button
               type="button"
               disabled={isSubmitting || isGoogleSubmitting}
               onClick={handleGoogleRegister}
               className={authSecondaryButtonClass}
            >
               <GoogleIcon />
               {isGoogleSubmitting ? t("openingGoogle") : tPage("google")}
            </button>
         </form>

         <p className="mt-8 text-center text-[13px] text-slate-500">
            {tPage("hasAccount")}{" "}
            <Link href="/dang-nhap" className={authLinkClass}>{tNav("login")}</Link>
         </p>
      </AuthShell>
   );
}
