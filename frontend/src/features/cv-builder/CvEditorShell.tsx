'use client';

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Building2,
  FileText,
  Folder,
  Home,
  LogOut,
  Menu,
  Pencil,
  Search,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { type MouseEvent as ReactMouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import LanguageToggle from "../../components/LanguageToggle";
import logoImg from "../../assets/logo/Screenshot_2026-05-07_133557-removebg-preview.png";
import {
  logoutByUser,
  readAuthUser,
  subscribeAuthUserChange,
  type AuthUser,
} from "../../utils/auth";
import { isCvEditorRoute } from "../../utils/routes";
import { useCvContext } from "./CvContext";

type NavItem = {
  key: "overview" | "jobs" | "companies" | "editor" | "myCvs" | "templates" | "saved" | "tools" | "handbook";
  href: string;
  icon: typeof Home;
  editorRoute?: boolean;
};

const navGroups: Array<{ key: "explore" | "career" | "resources"; items: NavItem[] }> = [
  {
    key: "explore",
    items: [
      { key: "overview", href: "/", icon: Home },
      { key: "jobs", href: "/tim-viec", icon: Search },
      { key: "companies", href: "/cong-ty", icon: Building2 },
    ],
  },
  {
    key: "career",
    items: [
      { key: "editor", href: "/cv-editor", icon: Pencil, editorRoute: true },
      { key: "myCvs", href: "/cv-cua-toi", icon: Folder },
      { key: "templates", href: "/cv-mau", icon: FileText },
      { key: "saved", href: "/viec-lam-da-luu", icon: Bookmark },
    ],
  },
  {
    key: "resources",
    items: [
      { key: "tools", href: "/tien-ich", icon: Sparkles },
      { key: "handbook", href: "/cam-nang", icon: BookOpen },
    ],
  },
];

export default function CvEditorShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isDirty, dirtyRef } = useCvContext();
  const t = useTranslations("cvEditor.shell");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const logoSrc = typeof logoImg === "string" ? logoImg : (logoImg as { src: string }).src;

  useEffect(() => {
    setCurrentUser(readAuthUser());
    return subscribeAuthUserChange(setCurrentUser);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const closeDrawerOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileOpen(false);
    };
    desktopQuery.addEventListener("change", closeDrawerOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeDrawerOnDesktop);
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => drawerRef.current?.querySelector<HTMLElement>("a")?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        window.requestAnimationFrame(() => menuButtonRef.current?.focus());
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>('a, button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const isItemActive = (item: NavItem) => {
    if (item.editorRoute) return isCvEditorRoute(pathname);
    // /cv-cua-toi/chinh-sua/:id là trang chỉnh sửa, đã được mục "Chỉnh sửa CV" đánh dấu
    if (isCvEditorRoute(pathname)) return false;
    if (item.href === "/") return pathname === "/";
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const confirmLeaveEditor = () =>
    !dirtyRef.current || window.confirm(t("leaveConfirm"));

  const handleNavigation = (event: ReactMouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (href === "/cv-editor" && isCvEditorRoute(pathname)) {
      event.preventDefault();
      setMobileOpen(false);
      window.requestAnimationFrame(() => menuButtonRef.current?.focus());
      return;
    }

    if (!confirmLeaveEditor()) {
      event.preventDefault();
      return;
    }
    setMobileOpen(false);
  };

  const handleLogout = () => {
    if (!confirmLeaveEditor()) return;
    logoutByUser();
    setMobileOpen(false);
    router.replace("/dang-nhap");
  };

  const renderSidebarContent = (mobile = false) => (
    <>
      <div className={`flex h-[72px] items-center border-b border-slate-100 ${mobile ? "justify-between px-4" : "justify-center"}`}>
        <Link href="/" onClick={(event) => handleNavigation(event, "/")} className="flex min-w-0 items-center gap-2.5" aria-label={t("homeLabel")}>
          <img src={logoSrc} alt="" className="h-10 w-10 shrink-0 object-contain" />
          <div className={`${mobile ? "block" : "hidden"} min-w-0`}>
            <p className="truncate text-[15px] font-black tracking-tight text-slate-950">JobPilot</p>
            <p className="truncate text-[11px] font-bold uppercase tracking-[0.16em] text-[#0f4c51]">CV Studio</p>
          </div>
        </Link>
        {mobile && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              window.requestAnimationFrame(() => menuButtonRef.current?.focus());
            }}
            aria-label={t("closeNav")}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label={t("navLabel")} className="cv-editor-sidebar-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {navGroups.map((group, groupIndex) => (
          <div key={group.key} className={groupIndex ? (mobile ? "mt-5" : "mt-3 border-t border-slate-100 pt-3") : ""}>
            <p className={`${mobile ? "block" : "hidden"} mb-2 px-3 text-[11px] font-black uppercase tracking-[0.18em] text-slate-500`}>
              {t(`groups.${group.key}`)}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isItemActive(item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={t(`nav.${item.key}`)}
                    aria-current={active ? "page" : undefined}
                    title={!mobile ? t(`nav.${item.key}`) : undefined}
                    onClick={(event) => handleNavigation(event, item.href)}
                    className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-bold transition-colors ${mobile ? "gap-3" : "justify-center"} ${active
                      ? "bg-[#0f4c51] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                      }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className={mobile ? "block" : "hidden"}>{t(`nav.${item.key}`)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className={`flex ${mobile ? "pb-3" : "justify-center pb-2"}`}>
          <LanguageToggle className={mobile ? "" : "flex-col !rounded-2xl"} />
        </div>
        <div className={`flex items-center ${mobile ? "gap-3 rounded-xl border border-slate-200 p-2" : "flex-col gap-2"}`}>
          <Link href="/ho-so-nguoi-dung" onClick={(event) => handleNavigation(event, "/ho-so-nguoi-dung")} className={`flex min-w-0 items-center gap-2.5 ${mobile ? "flex-1" : ""}`} aria-label={t("accountLabel")}>
            {currentUser?.avatarDataUrl ? (
              <img src={currentUser.avatarDataUrl} alt="" className="h-9 w-9 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700">
                <UserRound className="h-4 w-4" />
              </span>
            )}
            <span className={mobile ? "min-w-0" : "hidden"}>
              <span className="block truncate text-xs font-black text-slate-800">{currentUser?.name || t("account")}</span>
              <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500">{currentUser?.email}</span>
            </span>
          </Link>
          <button type="button" onClick={handleLogout} aria-label={t("logout")} title={t("logout")} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="cv-editor-workspace-shell min-h-[calc(100vh-24px)] rounded-[28px] bg-slate-100 p-2 lg:grid lg:grid-cols-[72px_minmax(0,1fr)] lg:gap-3">
      <div aria-hidden={mobileOpen ? true : undefined} inert={mobileOpen ? true : undefined} className="mb-3 flex h-16 items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 shadow-sm lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src={logoSrc} alt="" className="h-9 w-9 shrink-0 object-contain" />
          <div className="min-w-0">
            <p className="truncate text-sm font-black text-slate-900">JobPilot CV Studio</p>
            <p className="truncate text-[11px] font-semibold text-slate-500">{t("workspace")}</p>
          </div>
        </div>
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label={t("openNav")}
          aria-expanded={mobileOpen}
          aria-controls="cv-editor-mobile-navigation"
          className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 text-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <aside className="sticky top-3 hidden h-[calc(100vh-24px)] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:flex">
        {renderSidebarContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[1200] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
            onClick={() => {
              setMobileOpen(false);
              window.requestAnimationFrame(() => menuButtonRef.current?.focus());
            }}
            aria-label={t("closeNav")}
          />
          <aside id="cv-editor-mobile-navigation" ref={drawerRef} role="dialog" aria-modal="true" aria-label={t("studioNav")} className="relative flex h-full w-[min(86vw,320px)] flex-col overflow-hidden bg-white shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      <div aria-hidden={mobileOpen ? true : undefined} inert={mobileOpen ? true : undefined} className="min-w-0">{children}</div>
    </div>
  );
}
