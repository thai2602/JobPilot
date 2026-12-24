import type React from "react";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useCvContext, type CvData } from "../CvContext";

export const inputCls = "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13.5px] font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-500 focus:border-[#0f4c51] focus:ring-2 focus:ring-[#0f4c51]/15";
/** Ô nhập và ô chọn không viền, dùng trong hàng gộp của `ItemList columns` (viền nằm ở cả hàng). */
export const bareInputCls = "w-full min-w-0 flex-1 rounded-l-lg bg-transparent px-3 py-2.5 text-[13.5px] font-medium text-slate-900 outline-none placeholder:text-slate-500";
export const bareSelectCls = "shrink-0 cursor-pointer rounded border-l border-slate-200 bg-transparent py-1 pl-1.5 text-[12.5px] font-medium text-slate-600 outline-none focus-visible:bg-slate-100";
const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-slate-600";
const addBtnCls = "mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-[13px] font-bold text-slate-800 transition-colors hover:bg-slate-50";

/** Textarea tự giãn chiều cao theo nội dung, kể cả khi nội dung được nạp sẵn. */
export function AutoGrowTextarea({ onValueChange, className, ...props }: Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & {
  onValueChange: (value: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const fit = useCallback(() => {
    const el = ref.current;
    // Đang bị ẩn (cột còn lại trên màn hẹp) thì không đo được
    if (!el || !el.offsetParent) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, []);

  useLayoutEffect(fit, [fit, props.value]);

  // Đổi bề rộng (hiện lại, đổi cỡ cửa sổ) thì chữ xuống dòng khác đi
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  return (
    <textarea
      {...props}
      ref={ref}
      className={`${inputCls} resize-none overflow-hidden leading-relaxed ${className ?? ""}`}
      onChange={(e) => onValueChange(e.target.value)}
    />
  );
}

type ListKey = "skills" | "experiences" | "educations" | "projects" | "attachments" | "socials";
type ItemOf<K extends ListKey> = CvData[K][number];

/** Thêm / sửa / xoá phần tử của một mục dạng danh sách trong CV. */
export function useCvList<K extends ListKey>(key: K, blank: () => ItemOf<K>) {
  const { cvData, setCvData } = useCvContext();
  const items = (cvData[key] || []) as ItemOf<K>[];
  const replace = (next: ItemOf<K>[]) => ({ [key]: next }) as Partial<CvData>;

  return {
    items,
    add: () => setCvData((p) => ({ ...p, ...replace([...((p[key] || []) as ItemOf<K>[]), blank()]) })),
    update: <F extends keyof ItemOf<K>>(index: number, field: F, value: ItemOf<K>[F]) =>
      setCvData((p) => {
        const next = [...((p[key] || []) as ItemOf<K>[])];
        next[index] = { ...next[index], [field]: value };
        return { ...p, ...replace(next) };
      }),
    remove: (index: number) =>
      setCvData((p) => ({ ...p, ...replace(((p[key] || []) as ItemOf<K>[]).filter((_, j) => j !== index)) })),
  };
}

/** Một mục gập mở được của biểu mẫu. `count` là số phần tử của mục dạng danh sách. */
export function FormSection({ id, title, count, open, onToggle, children }: {
  id: string;
  title: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const Icon = open ? ChevronUp : count === 0 ? Plus : ChevronDown;

  return (
    <section className="border-b border-slate-200 last:border-b-0">
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`cv-section-${id}`}
          className="flex w-full cursor-pointer items-center justify-between gap-3 py-4 text-left text-[15px] font-bold text-slate-900"
        >
          {title}
          <span className="flex items-center gap-2 text-[13px] font-medium text-slate-500">
            {count ? count : null}
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
      </h2>
      {open && <div id={`cv-section-${id}`} className="pb-5">{children}</div>}
    </section>
  );
}

/** Danh sách phần tử của một mục. `inline` dành cho phần tử chỉ có một hàng ô nhập, `columns` xếp các hàng ngắn thành hai cột. */
export function ItemList<T>({ items, itemName, addLabel, emptyText, inline = false, columns = false, onAdd, onRemove, renderItem }: {
  items: T[];
  itemName: string;
  addLabel: string;
  emptyText: string;
  inline?: boolean;
  columns?: boolean;
  onAdd: () => void;
  onRemove: (index: number) => void;
  renderItem: (item: T, index: number) => React.ReactNode;
}) {
  const t = useTranslations("cvEditor.list");
  const removeButton = (index: number) => (
    <button
      type="button"
      onClick={() => onRemove(index)}
      aria-label={t("removeItem", { item: itemName.toLowerCase(), index: index + 1 })}
      title={t("remove")}
      className="shrink-0 cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );

  return (
    <>
      {items.length === 0 && <p className="text-[13.5px] text-slate-500">{emptyText}</p>}
      <div className={columns ? "grid grid-cols-1 gap-2 sm:grid-cols-2" : inline ? "space-y-2" : "space-y-3"}>
        {items.map((item, index) => (
          // Các mục không có id ổn định; dùng index
          columns ? (
            <div key={index} className="flex min-w-0 items-center gap-1 rounded-lg border border-slate-200 bg-white pr-1 transition-colors focus-within:border-[#0f4c51] focus-within:ring-2 focus-within:ring-[#0f4c51]/15">
              {renderItem(item, index)}
              {removeButton(index)}
            </div>
          ) : inline ? (
            <div key={index} className="flex items-center gap-2">
              {renderItem(item, index)}
              {removeButton(index)}
            </div>
          ) : (
            <div key={index} className="rounded-xl border border-slate-200 p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[13px] font-bold text-slate-900">{itemName} {index + 1}</p>
                {removeButton(index)}
              </div>
              {renderItem(item, index)}
            </div>
          )
        ))}
      </div>
      <button type="button" className={addBtnCls} onClick={onAdd}>
        <Plus className="h-4 w-4" aria-hidden="true" /> {addLabel}
      </button>
    </>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}
