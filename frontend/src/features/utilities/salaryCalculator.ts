/**
 * Tính lương Gross ⇄ Net cho người lao động ký hợp đồng từ 3 tháng, cư trú tại Việt Nam.
 * Mọi số tiền tính bằng đồng/tháng.
 *
 * Thông số áp dụng (cập nhật 10/2026):
 * - Giảm trừ gia cảnh 15,5 triệu (bản thân), 6,2 triệu/người phụ thuộc – Nghị quyết 110/2025/UBTVQH15, từ kỳ tính thuế 2026.
 * - Biểu thuế lũy tiến 5 bậc – Luật Thuế TNCN sửa đổi số 109/2025/QH15.
 * - Lương cơ sở 2,53 triệu từ 01/07/2026: trần đóng BHXH, BHYT = 20 lần.
 * - Lương tối thiểu vùng – Nghị định 293/2025/NĐ-CP từ 01/01/2026: trần đóng BHTN = 20 lần mức của vùng.
 */
export const SALARY_RULES = {
   effectiveFrom: "01/07/2026",
   personalDeduction: 15_500_000,
   dependentDeduction: 6_200_000,
   baseSalary: 2_530_000,
   regionalMinimum: { 1: 5_310_000, 2: 4_730_000, 3: 4_140_000, 4: 3_700_000 } as Record<Region, number>,
   employee: { socialInsurance: 0.08, healthInsurance: 0.015, unemployment: 0.01 },
   employer: { socialInsurance: 0.175, healthInsurance: 0.03, unemployment: 0.01 },
   /** Bậc thuế theo thu nhập tính thuế/tháng: đến `upTo` đồng chịu `rate` */
   taxBrackets: [
      { upTo: 10_000_000, rate: 0.05 },
      { upTo: 30_000_000, rate: 0.1 },
      { upTo: 60_000_000, rate: 0.2 },
      { upTo: 100_000_000, rate: 0.3 },
      { upTo: Infinity, rate: 0.35 },
   ],
} as const;

export type Region = 1 | 2 | 3 | 4;
export type InsuranceBasis = "full" | "minimum";

export type SalaryOptions = {
   dependents: number;
   region: Region;
   /** Đóng bảo hiểm trên toàn bộ lương hay trên mức tối thiểu vùng */
   insuranceBasis: InsuranceBasis;
};

export type TaxBracketLine = { from: number; to: number; rate: number; taxable: number; tax: number };

export type SalaryBreakdown = {
   gross: number;
   insuranceSalary: number;
   socialInsurance: number;
   healthInsurance: number;
   unemployment: number;
   totalInsurance: number;
   deductions: number;
   taxableIncome: number;
   tax: number;
   taxLines: TaxBracketLine[];
   net: number;
   employerInsurance: number;
   /** Tổng chi phí công ty trả cho vị trí này: gross + bảo hiểm phần công ty đóng */
   employerCost: number;
};

const roundVnd = (value: number) => Math.round(value);

export function grossToNet(gross: number, options: SalaryOptions): SalaryBreakdown {
   const { personalDeduction, dependentDeduction, baseSalary, regionalMinimum, employee, employer, taxBrackets } = SALARY_RULES;
   const minimum = regionalMinimum[options.region];
   const insuranceSalary = options.insuranceBasis === "minimum" ? Math.min(gross, minimum) : gross;
   const socialCap = Math.min(insuranceSalary, 20 * baseSalary);
   const unemploymentCap = Math.min(insuranceSalary, 20 * minimum);

   const socialInsurance = roundVnd(socialCap * employee.socialInsurance);
   const healthInsurance = roundVnd(socialCap * employee.healthInsurance);
   const unemployment = roundVnd(unemploymentCap * employee.unemployment);
   const totalInsurance = socialInsurance + healthInsurance + unemployment;

   const deductions = personalDeduction + options.dependents * dependentDeduction;
   const taxableIncome = Math.max(0, gross - totalInsurance - deductions);

   const taxLines: TaxBracketLine[] = [];
   let from = 0;
   for (const bracket of taxBrackets) {
      const taxable = Math.max(0, Math.min(taxableIncome, bracket.upTo) - from);
      if (taxable > 0) {
         taxLines.push({ from, to: bracket.upTo, rate: bracket.rate, taxable, tax: roundVnd(taxable * bracket.rate) });
      }
      from = bracket.upTo;
   }
   const tax = taxLines.reduce((sum, line) => sum + line.tax, 0);

   const employerInsurance = roundVnd(
      socialCap * (employer.socialInsurance + employer.healthInsurance) + unemploymentCap * employer.unemployment,
   );

   return {
      gross,
      insuranceSalary,
      socialInsurance,
      healthInsurance,
      unemployment,
      totalInsurance,
      deductions,
      taxableIncome,
      tax,
      taxLines,
      net: gross - totalInsurance - tax,
      employerInsurance,
      employerCost: gross + employerInsurance,
   };
}

/** Net tăng đơn điệu theo gross, nên tìm nhị phân gross cho mức net mong muốn (sai số dưới 1 đồng). */
export function netToGross(net: number, options: SalaryOptions): SalaryBreakdown {
   if (net <= 0) return grossToNet(0, options);
   let low = net;
   let high = net * 2 + 10_000_000;
   for (let i = 0; i < 60 && high - low > 0.5; i++) {
      const mid = (low + high) / 2;
      if (grossToNet(mid, options).net < net) low = mid;
      else high = mid;
   }
   return grossToNet(Math.round(high), options);
}

export const formatVnd = (value: number) => `${Math.round(value).toLocaleString("vi-VN")} đ`;

/** "15.500.000" → "15,5 triệu" để đọc nhanh */
export const formatMillions = (value: number) => {
   const millions = value / 1_000_000;
   return `${millions.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} triệu`;
};
