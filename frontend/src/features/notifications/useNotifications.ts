import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jobsApi, type ApiJob } from "../../services/jobsApi";
import { savedJobsApi } from "../../services/savedJobsApi";
import { readAuthUser, subscribeAuthUserChange, type AuthUser } from "../../utils/auth";
import { cacheSavedJobs } from "../../utils/savedJobsCache";

export type NotificationKind = "new" | "closing" | "closed";

export interface AppNotification {
   id: string;
   kind: NotificationKind;
   job: ApiJob;
   /** Thời điểm sự việc xảy ra (ISO) */
   time?: string;
}

export interface NotificationPrefs {
   new: boolean;
   saved: boolean;
}

interface StoredState {
   read: string[];
   dismissed: string[];
   prefs: NotificationPrefs;
}

const EMPTY_STATE: StoredState = { read: [], dismissed: [], prefs: { new: true, saved: true } };
const CLOSING_SOON_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_MS = 5 * 60 * 1000;
const NEW_JOBS_LIMIT = 8;
const HISTORY_LIMIT = 200;

const storageKey = (user: AuthUser | null) => `jobpilot.notifications.${user?.email ?? "guest"}`;

const readState = (key: string): StoredState => {
   try {
      const parsed = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<StoredState> | null;
      return {
         read: Array.isArray(parsed?.read) ? parsed.read : [],
         dismissed: Array.isArray(parsed?.dismissed) ? parsed.dismissed : [],
         prefs: { ...EMPTY_STATE.prefs, ...parsed?.prefs },
      };
   } catch {
      return EMPTY_STATE;
   }
};

const savedJobNotification = (job: ApiJob, now: number): AppNotification | null => {
   const expiresAt = job.expiredAt ? new Date(job.expiredAt).getTime() : NaN;
   if (job.expired) {
      return { id: `closed-${job.id}`, kind: "closed", job, time: expiresAt <= now ? job.expiredAt : job.updatedAt };
   }
   if (expiresAt - now <= CLOSING_SOON_MS) {
      return { id: `closing-${job.id}`, kind: "closing", job, time: new Date(expiresAt - CLOSING_SOON_MS).toISOString() };
   }
   return null;
};

/**
 * Backend chưa có bảng thông báo: danh sách được suy ra từ tin mới và tin đã lưu,
 * còn trạng thái đã đọc / đã xóa / cài đặt nằm trong localStorage theo từng tài khoản.
 */
export function useNotifications() {
   const [user, setUser] = useState<AuthUser | null>(null);
   const [ready, setReady] = useState(false);
   const [items, setItems] = useState<AppNotification[]>([]);
   const [state, setState] = useState<StoredState>(EMPTY_STATE);
   const [loading, setLoading] = useState(true);
   const [failed, setFailed] = useState(false);
   const requestRef = useRef(0);

   useEffect(() => {
      setUser(readAuthUser());
      setReady(true);
      return subscribeAuthUserChange(setUser);
   }, []);

   const email = user?.email ?? null;

   const refresh = useCallback(async () => {
      const request = ++requestRef.current;
      setFailed(false);
      const [latest, saved] = await Promise.allSettled([
         jobsApi.list({ limit: NEW_JOBS_LIMIT }),
         email ? savedJobsApi.listMine() : Promise.resolve([]),
      ]);
      if (request !== requestRef.current) return;

      const now = Date.now();
      const next: AppNotification[] = [];
      if (saved.status === "fulfilled") {
         if (email) cacheSavedJobs(saved.value);
         saved.value.forEach((item) => {
            const notification = savedJobNotification(item.job, now);
            if (notification) next.push(notification);
         });
      }
      if (latest.status === "fulfilled") {
         latest.value
            .filter((job) => !job.expired)
            .forEach((job) => next.push({ id: `new-${job.id}`, kind: "new", job, time: job.createdAt }));
      }
      const timeOf = (item: AppNotification) => item.time ? new Date(item.time).getTime() || 0 : 0;
      setItems(next.sort((a, b) => timeOf(b) - timeOf(a)));
      setFailed(latest.status === "rejected" || saved.status === "rejected");
      setLoading(false);
   }, [email]);

   useEffect(() => {
      if (!ready) return;
      setState(readState(storageKey(user)));
      setItems([]);
      setLoading(true);
      void refresh();
      const intervalId = window.setInterval(() => void refresh(), REFRESH_MS);
      return () => window.clearInterval(intervalId);
      // Chỉ tải lại khi đổi tài khoản, không phải khi sửa hồ sơ
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [ready, email, refresh]);

   // Đồng bộ trạng thái đã đọc giữa các tab
   useEffect(() => {
      const handleStorage = (event: StorageEvent) => {
         const key = storageKey(readAuthUser());
         if (event.key === key) setState(readState(key));
      };
      window.addEventListener("storage", handleStorage);
      return () => window.removeEventListener("storage", handleStorage);
   }, []);

   const update = useCallback((change: (current: StoredState) => StoredState) => {
      const key = storageKey(readAuthUser());
      const next = change(readState(key));
      next.read = next.read.slice(-HISTORY_LIMIT);
      next.dismissed = next.dismissed.slice(-HISTORY_LIMIT);
      localStorage.setItem(key, JSON.stringify(next));
      setState(next);
   }, []);

   const visible = useMemo(() => items
      .filter((item) => !state.dismissed.includes(item.id) && state.prefs[item.kind === "new" ? "new" : "saved"])
      .map((item) => ({ ...item, unread: !state.read.includes(item.id) })), [items, state]);

   return {
      isGuest: ready && !user,
      items: visible,
      unreadCount: visible.filter((item) => item.unread).length,
      prefs: state.prefs,
      hasDismissed: state.dismissed.length > 0,
      loading,
      failed,
      refresh,
      markRead: (...ids: string[]) => update((current) => ({ ...current, read: Array.from(new Set([...current.read, ...ids])) })),
      dismiss: (id: string) => update((current) => ({ ...current, dismissed: [...current.dismissed, id] })),
      restoreDismissed: () => update((current) => ({ ...current, dismissed: [] })),
      setPref: (name: keyof NotificationPrefs, value: boolean) =>
         update((current) => ({ ...current, prefs: { ...current.prefs, [name]: value } })),
   };
}
