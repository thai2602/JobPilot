import type React from "react";

type Props<T extends string> = {
  idPrefix: string;
  label: string;
  tabs: Array<{ id: T; label: string; busy?: boolean }>;
  value: T;
  onChange: (id: T) => void;
};

/**
 * Dãy tab gạch chân, chuyển bằng chuột hoặc phím mũi tên.
 * Nơi dùng tự đặt khung nội dung: id="{idPrefix}-panel", role="tabpanel".
 */
export default function Tabs<T extends string>({ idPrefix, label, tabs, value, onChange }: Props<T>) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.id === value);
    const next = tabs[(index + step + tabs.length) % tabs.length];
    onChange(next.id);
    document.getElementById(`${idPrefix}-tab-${next.id}`)?.focus();
  };

  return (
    <div role="tablist" aria-label={label} onKeyDown={handleKeyDown} className="flex shrink-0 gap-6 border-b border-slate-200">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            id={`${idPrefix}-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`${idPrefix}-panel`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 py-3.5 text-[14px] font-bold transition-colors ${
              active ? "border-[#0f4c51] text-slate-950" : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            {tab.label}
            {tab.busy && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0f4c51]" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
