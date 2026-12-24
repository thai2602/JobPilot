import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useJobText } from "../../../i18n/useJobText";
import {
   SALARY_RULES,
   grossToNet,
   netToGross,
   type InsuranceBasis,
   type Region,
} from "../salaryCalculator";

type Mode = "gross" | "net";

const PRESETS = [10, 15, 20, 30, 50];
const REGION_NUMERALS: Record<Region, string> = { 1: "I", 2: "II", 3: "III", 4: "IV" };

const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 12);

type Props = {
   /** Báo lương gross hiện tại cho các khối khác (đặt mốc trên thang lương) */
   onGrossChange?: (gross: number) => void;
};

export default function SalaryCalculator({ onGrossChange }: Props) {
   const [mode, setMode] = useState<Mode>("gross");
   const [amount, setAmount] = useState("25000000");
   const [dependents, setDependents] = useState(0);
   const [region, setRegion] = useState<Region>(1);
   const [insuranceBasis, setInsuranceBasis] = useState<InsuranceBasis>("full");

   const t = useTranslations("tools.calculator");
   const text = useJobText();
   const formatRate = (rate: number) => `${text.number(rate * 100)}%`;
   const groupDigits = (digits: string) => (digits ? text.number(Number(digits)) : "");

   const value = Number(amount) || 0;
   const result = useMemo(() => {
      if (value <= 0) return null;
      const options = { dependents, region, insuranceBasis };
      return mode === "gross" ? grossToNet(value, options) : netToGross(value, options);
   }, [value, mode, dependents, region, insuranceBasis]);

   const currentGross = result?.gross ?? 0;
   useEffect(() => {
      onGrossChange?.(currentGross);
   }, [currentGross, onGrossChange]);

   const shares = result && result.gross > 0
      ? [
         { label: t("takeHome"), value: result.net, className: "bg-emerald-600" },
         { label: t("insurance"), value: result.totalInsurance, className: "bg-amber-500" },
         { label: t("incomeTax"), value: result.tax, className: "bg-rose-500" },
      ]
      : [];

   return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
         {/* Nhập liệu */}
         <form className="min-w-0 space-y-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" onSubmit={(event) => event.preventDefault()}>
            <div role="radiogroup" aria-label={t("direction")} className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
               {([["gross", "Gross → Net"], ["net", "Net → Gross"]] as const).map(([key, label]) => (
                  <button
                     key={key}
                     type="button"
                     role="radio"
                     aria-checked={mode === key}
                     onClick={() => setMode(key)}
                     className={`rounded-xl px-3 py-2.5 text-sm font-bold transition-colors cursor-pointer ${mode === key ? "bg-white text-emerald-800 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                  >
                     {label}
                  </button>
               ))}
            </div>

            <div>
               <label htmlFor="salary-amount" className="text-sm font-bold text-slate-800">
                  {mode === "gross" ? t("grossLabel") : t("netLabel")}
               </label>
               <div className="mt-2 flex items-center rounded-2xl border border-slate-300 bg-white focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20">
                  <input
                     id="salary-amount"
                     inputMode="numeric"
                     autoComplete="off"
                     value={groupDigits(amount)}
                     onChange={(event) => setAmount(digitsOnly(event.target.value))}
                     placeholder={t("placeholder")}
                     className="w-full min-w-0 flex-1 bg-transparent px-4 py-3 text-lg font-bold text-slate-900 outline-none"
                  />
                  <span className="shrink-0 pr-4 text-sm font-semibold text-slate-500">{t("perMonthUnit")}</span>
               </div>
               <div className="mt-2.5 flex flex-wrap gap-2" aria-label={t("presets")}>
                  {PRESETS.map((millions) => {
                     const preset = String(millions * 1_000_000);
                     return (
                        <button
                           key={millions}
                           type="button"
                           onClick={() => setAmount(preset)}
                           aria-pressed={amount === preset}
                           className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${amount === preset ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-700 hover:bg-slate-50"}`}
                        >
                           {text.millions(millions * 1_000_000)}
                        </button>
                     );
                  })}
               </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
               <div>
                  <span id="dependents-label" className="text-sm font-bold text-slate-800">{t("dependents")}</span>
                  <div className="mt-2 flex items-center justify-between rounded-2xl border border-slate-300 px-2 py-1.5" role="group" aria-labelledby="dependents-label">
                     <button
                        type="button"
                        onClick={() => setDependents((count) => Math.max(0, count - 1))}
                        disabled={dependents === 0}
                        aria-label={t("removeDependent")}
                        className="grid h-9 w-9 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                     >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                     </button>
                     <span className="text-base font-bold text-slate-900" aria-live="polite">{t("people", { count: dependents })}</span>
                     <button
                        type="button"
                        onClick={() => setDependents((count) => Math.min(9, count + 1))}
                        aria-label={t("addDependent")}
                        className="grid h-9 w-9 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
                     >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                     </button>
                  </div>
               </div>

               <div>
                  <label htmlFor="salary-region" className="text-sm font-bold text-slate-800">{t("regionLabel")}</label>
                  <select
                     id="salary-region"
                     value={region}
                     onChange={(event) => setRegion(Number(event.target.value) as Region)}
                     className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-600 cursor-pointer"
                  >
                     {([1, 2, 3, 4] as Region[]).map((key) => (
                        <option key={key} value={key}>
                           {t("regionOption", { numeral: REGION_NUMERALS[key], amount: text.millions(SALARY_RULES.regionalMinimum[key]) })}
                        </option>
                     ))}
                  </select>
               </div>
            </div>

            <fieldset>
               <legend className="text-sm font-bold text-slate-800">{t("insuranceBasis")}</legend>
               <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {([
                     ["full", t("basisFull"), t("basisFullHint")],
                     ["minimum", t("basisMinimum"), t("basisMinimumHint")],
                  ] as const).map(([key, title, hint]) => (
                     <label
                        key={key}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 transition-colors ${insuranceBasis === key ? "border-emerald-600 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}
                     >
                        <input
                           type="radio"
                           name="insurance-basis"
                           value={key}
                           checked={insuranceBasis === key}
                           onChange={() => setInsuranceBasis(key)}
                           className="mt-0.5 h-4 w-4 accent-emerald-700"
                        />
                        <span>
                           <span className="block text-[13px] font-bold text-slate-900">{title}</span>
                           <span className="block text-[12px] text-slate-600">{hint}</span>
                        </span>
                     </label>
                  ))}
               </div>
            </fieldset>
         </form>

         {/* Kết quả */}
         <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-live="polite">
            {result ? (
               <div className="space-y-5">
                  <div className="rounded-2xl bg-emerald-800 p-5 text-white">
                     <p className="text-[13px] font-semibold text-emerald-100">
                        {mode === "gross" ? t("netResult") : t("grossResult")}
                     </p>
                     <p className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
                        {text.vnd(mode === "gross" ? result.net : result.gross)}
                     </p>
                     <p className="mt-1 text-[13px] text-emerald-100">
                        {mode === "gross" ? t("fromGross", { amount: text.vnd(result.gross) }) : t("toNet", { amount: text.vnd(result.net) })} · {t("monthly")}
                     </p>
                  </div>

                  {shares.length > 0 && (
                     <div>
                        <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                           {shares.map((share) => (
                              <div key={share.label} className={share.className} style={{ width: `${(share.value / result.gross) * 100}%` }} />
                           ))}
                        </div>
                        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-700">
                           {shares.map((share) => (
                              <li key={share.label} className="flex items-center gap-1.5">
                                 <span className={`h-2.5 w-2.5 rounded-full ${share.className}`} aria-hidden="true" />
                                 {share.label} {Math.round((share.value / result.gross) * 100)}%
                              </li>
                           ))}
                        </ul>
                     </div>
                  )}

                  <dl className="divide-y divide-slate-100 text-sm">
                     <Row label={t("gross")} value={text.vnd(result.gross)} strong />
                     <Row label={t("social", { rate: formatRate(SALARY_RULES.employee.socialInsurance) })} value={`− ${text.vnd(result.socialInsurance)}`} indent />
                     <Row label={t("health", { rate: formatRate(SALARY_RULES.employee.healthInsurance) })} value={`− ${text.vnd(result.healthInsurance)}`} indent />
                     <Row label={t("unemployment", { rate: formatRate(SALARY_RULES.employee.unemployment) })} value={`− ${text.vnd(result.unemployment)}`} indent />
                     <Row label={t("personalTax")} value={result.tax > 0 ? `− ${text.vnd(result.tax)}` : t("noTax")} />
                     <Row label={t("net")} value={text.vnd(result.net)} strong accent />
                  </dl>

                  <details className="group rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                     <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-slate-800">
                        {t("howTax")}
                        <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                     </summary>
                     <dl className="mt-3 space-y-1.5 text-[13px] text-slate-700">
                        <Row label={t("selfDeduction")} value={text.vnd(SALARY_RULES.personalDeduction)} compact />
                        {dependents > 0 && (
                           <Row label={t("dependentDeduction", { count: dependents })} value={text.vnd(dependents * SALARY_RULES.dependentDeduction)} compact />
                        )}
                        <Row label={t("taxable")} value={text.vnd(result.taxableIncome)} compact strong />
                        {result.taxLines.map((line) => (
                           <Row
                              key={line.from}
                              label={t("bracket", { rate: formatRate(line.rate), amount: text.millions(line.taxable) })}
                              value={text.vnd(line.tax)}
                              compact
                              indent
                           />
                        ))}
                     </dl>
                  </details>

                  <p className="rounded-2xl bg-slate-50 px-4 py-3 text-[13px] text-slate-700">
                     {t.rich("employerCost", {
                        insurance: text.vnd(result.employerInsurance),
                        total: text.vnd(result.employerCost),
                        strong: (chunks) => <strong className="text-slate-900">{chunks}</strong>,
                     })}
                  </p>
               </div>
            ) : (
               <p className="py-16 text-center text-sm text-slate-600">{t("enter")}</p>
            )}
         </div>
      </div>
   );
}

function Row({ label, value, strong, accent, indent, compact }: {
   label: string;
   value: string;
   strong?: boolean;
   accent?: boolean;
   indent?: boolean;
   compact?: boolean;
}) {
   return (
      <div className={`flex items-baseline justify-between gap-4 ${compact ? "" : "py-2.5"}`}>
         <dt className={`${indent ? "pl-4 text-slate-600" : "text-slate-700"} ${strong ? "font-bold text-slate-900" : ""}`}>{label}</dt>
         <dd className={`text-right tabular-nums ${strong ? "font-bold" : "font-medium"} ${accent ? "text-emerald-700" : "text-slate-900"}`}>{value}</dd>
      </div>
   );
}
