'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { ArrowLeft, Bell, Briefcase, CalendarClock, Check, CheckCheck, CircleSlash, Settings, X } from "lucide-react";
import { useJobText } from "../../i18n/useJobText";
import { useNotifications, type NotificationKind } from "./useNotifications";

const ICONS: Record<NotificationKind, { icon: typeof Bell; tone: string }> = {
   new: { icon: Briefcase, tone: "bg-[#0f4c51]/10 text-[#0f4c51]" },
   closing: { icon: CalendarClock, tone: "bg-amber-50 text-amber-700" },
   closed: { icon: CircleSlash, tone: "bg-slate-100 text-slate-500" },
};

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
   ["year", 31_536_000], ["month", 2_592_000], ["day", 86_400], ["hour", 3600], ["minute", 60],
];

const relativeTime = (value: string | undefined, locale: string) => {
   const time = value ? new Date(value).getTime() : NaN;
   if (Number.isNaN(time)) return "";
   const seconds = Math.round((time - Date.now()) / 1000);
   const [unit, size] = UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? ["minute", 60];
   return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(Math.round(seconds / size), unit);
};

const iconButton = "grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900";

export default function NotificationBell({ onOpen }: { onOpen?: () => void }) {
   const t = useTranslations("notifications");
   const text = useJobText();
   const pathname = usePathname();
   const [open, setOpen] = useState(false);
   const [tab, setTab] = useState<"all" | "unread">("all");
   const [showSettings, setShowSettings] = useState(false);
   const buttonRef = useRef<HTMLButtonElement>(null);
   const panelRef = useRef<HTMLDivElement>(null);
   const { items, unreadCount, prefs, hasDismissed, isGuest, loading, failed, refresh, markRead, dismiss, restoreDismissed, setPref } = useNotifications();
   const shown = tab === "unread" ? items.filter((item) => item.unread) : items;

   useEffect(() => setOpen(false), [pathname]);

   useEffect(() => {
      if (!open) return;
      panelRef.current?.focus();
      const handlePointer = (event: MouseEvent) => {
         const target = event.target as Node;
         if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
      };
      const handleKey = (event: KeyboardEvent) => {
         if (event.key !== "Escape") return;
         setOpen(false);
         buttonRef.current?.focus();
      };
      document.addEventListener("mousedown", handlePointer);
      document.addEventListener("keydown", handleKey);
      return () => {
         document.removeEventListener("mousedown", handlePointer);
         document.removeEventListener("keydown", handleKey);
      };
   }, [open]);

   const toggle = () => {
      if (!open) {
         setShowSettings(false);
         onOpen?.();
         void refresh();
      }
      setOpen(!open);
   };

   const label = unreadCount ? t("openUnread", { count: unreadCount }) : t("open");

   return (
      <>
         <button
            ref={buttonRef}
            type="button"
            onClick={toggle}
            aria-label={label}
            title={t("title")}
            aria-expanded={open}
            aria-haspopup="dialog"
            className={`relative grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border transition-colors ${open ? "border-[#0f4c51] bg-[#0f4c51] text-white" : "border-slate-200 bg-white/90 text-[#0f4c51] hover:bg-slate-100"}`}
         >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadCount > 0 && (
               <span aria-hidden="true" className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
               </span>
            )}
         </button>

         {/* Portal: khung navbar có backdrop-filter nên phần tử fixed bên trong sẽ bị định vị theo nó */}
         {open && createPortal(
            <div
               ref={panelRef}
               role="dialog"
               aria-label={t("title")}
               tabIndex={-1}
               className="fixed left-3 right-3 top-[80px] z-[1200] flex max-h-[min(560px,calc(100dvh-92px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.16)] outline-none sm:left-auto sm:w-[380px] lg:top-[96px] lg:right-[max(24px,calc((100vw-1200px)/2+40px))]"
            >
               <div className="flex items-center gap-1 border-b border-slate-100 py-2 pl-4 pr-2">
                  {showSettings && (
                     <button type="button" onClick={() => setShowSettings(false)} aria-label={t("back")} title={t("back")} className={`${iconButton} -ml-2`}>
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                     </button>
                  )}
                  <h2 className="mr-auto text-[15px] font-bold text-slate-950">{showSettings ? t("settings") : t("title")}</h2>
                  {!showSettings && (
                     <>
                        <button type="button" onClick={() => markRead(...items.map((item) => item.id))} disabled={!unreadCount} aria-label={t("markAll")} title={t("markAll")} className={`${iconButton} disabled:cursor-default disabled:opacity-40`}>
                           <CheckCheck className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => setShowSettings(true)} aria-label={t("settings")} title={t("settings")} className={iconButton}>
                           <Settings className="h-4 w-4" aria-hidden="true" />
                        </button>
                     </>
                  )}
                  <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} title={t("close")} className={iconButton}>
                     <X className="h-4 w-4" aria-hidden="true" />
                  </button>
               </div>

               {showSettings ? (
                  <div className="overflow-y-auto p-2">
                     {(["new", "saved"] as const).map((name) => (
                        <label key={name} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-slate-50">
                           <span className="mr-auto">
                              <span className="block text-[13.5px] font-semibold text-slate-900">{t(`prefs.${name}`)}</span>
                              <span className="block text-[12px] leading-5 text-slate-500">{t(`prefs.${name}Hint`)}</span>
                           </span>
                           <input type="checkbox" checked={prefs[name]} onChange={(event) => setPref(name, event.target.checked)} className="h-4 w-4 shrink-0 accent-[#0f4c51]" />
                        </label>
                     ))}
                     {hasDismissed && (
                        <button type="button" onClick={restoreDismissed} className="mt-1 w-full cursor-pointer rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-[#0f4c51] hover:bg-slate-50">
                           {t("restore")}
                        </button>
                     )}
                  </div>
               ) : (
                  <>
                     <div className="flex gap-1 px-3 py-2">
                        {(["all", "unread"] as const).map((value) => (
                           <button
                              key={value}
                              type="button"
                              onClick={() => setTab(value)}
                              aria-pressed={tab === value}
                              className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-bold transition-colors ${tab === value ? "bg-[#0f4c51] text-white" : "text-slate-600 hover:bg-slate-100"}`}
                           >
                              {t(`tabs.${value}`)}{value === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
                           </button>
                        ))}
                     </div>

                     {failed && (
                        <div role="alert" className="flex items-center justify-between gap-3 bg-rose-50 px-4 py-2 text-[12px] font-semibold text-rose-700">
                           {t("error")}
                           <button type="button" onClick={() => void refresh()} className="cursor-pointer font-bold underline">{t("retry")}</button>
                        </div>
                     )}

                     <div className="min-h-0 overflow-y-auto">
                        {loading && items.length === 0 ? (
                           <div role="status" className="space-y-3 p-4">
                              <span className="sr-only">{t("loading")}</span>
                              {[0, 1, 2].map((row) => <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-100" />)}
                           </div>
                        ) : shown.length === 0 ? (
                           <p className="px-4 py-10 text-center text-[13px] text-slate-500">{tab === "unread" ? t("emptyUnread") : t("empty")}</p>
                        ) : (
                           <ul className="divide-y divide-slate-100">
                              {shown.map((item) => {
                                 const { icon: Icon, tone } = ICONS[item.kind];
                                 return (
                                    <li key={item.id} className={`flex items-start gap-1 pr-2 ${item.unread ? "bg-[#0f4c51]/[0.04]" : ""}`}>
                                       <Link
                                          href={`/tim-viec/${item.job.slug}`}
                                          onClick={() => { markRead(item.id); setOpen(false); }}
                                          className="flex min-w-0 flex-1 gap-3 py-2.5 pl-4"
                                       >
                                          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${tone}`}>
                                             <Icon className="h-4 w-4" aria-hidden="true" />
                                          </span>
                                          <span className="min-w-0">
                                             <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                                {item.unread && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" aria-hidden="true" />}
                                                {t(`kind.${item.kind}`)}
                                             </span>
                                             <span className={`line-clamp-2 text-[13.5px] leading-5 text-slate-900 ${item.unread ? "font-bold" : "font-medium"}`}>{text.title(item.job.title)}</span>
                                             <span className="block truncate text-[12px] leading-5 text-slate-500">{item.job.company?.name || t("unknownCompany")}</span>
                                             <span className="block text-[11px] text-slate-400">{relativeTime(item.time, text.locale)}</span>
                                          </span>
                                       </Link>
                                       <div className="flex shrink-0 flex-col pt-1.5">
                                          <button type="button" onClick={() => dismiss(item.id)} aria-label={t("dismiss")} title={t("dismiss")} className={iconButton}>
                                             <X className="h-3.5 w-3.5" aria-hidden="true" />
                                          </button>
                                          {item.unread && (
                                             <button type="button" onClick={() => markRead(item.id)} aria-label={t("markRead")} title={t("markRead")} className={iconButton}>
                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                             </button>
                                          )}
                                       </div>
                                    </li>
                                 );
                              })}
                           </ul>
                        )}
                     </div>

                     {isGuest && (
                        <p className="border-t border-slate-100 px-4 py-2.5 text-[12px] leading-5 text-slate-600">
                           {t("guest")}{" "}
                           <Link href="/dang-nhap" className="font-bold text-[#0f4c51] underline underline-offset-2">{t("signIn")}</Link>
                        </p>
                     )}
                  </>
               )}
            </div>,
            document.body,
         )}
      </>
   );
}
