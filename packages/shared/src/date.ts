export const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const INDONESIAN_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export function getBillingPeriod(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatMonthYearId(billingPeriod: string): string {
  const [yearStr, monthStr] = billingPeriod.split("-");
  const monthIdx = Number.parseInt(monthStr ?? "1", 10) - 1;
  const monthName = INDONESIAN_MONTHS[monthIdx] ?? INDONESIAN_MONTHS[0];
  return `${monthName} ${yearStr}`;
}

export function formatShortMonthYearId(billingPeriod: string): string {
  const [yearStr, monthStr] = billingPeriod.split("-");
  const monthIdx = Number.parseInt(monthStr ?? "1", 10) - 1;
  const monthName = INDONESIAN_MONTHS_SHORT[monthIdx] ?? INDONESIAN_MONTHS_SHORT[0];
  return `${monthName} ${yearStr}`;
}

export function formatDateId(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const day = String(date.getDate()).padStart(2, "0");
  const monthName = INDONESIAN_MONTHS_SHORT[date.getMonth()] ?? INDONESIAN_MONTHS_SHORT[0];
  return `${day} ${monthName} ${date.getFullYear()}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function isValidBillingPeriod(period: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
}

export function shiftBillingPeriod(billingPeriod: string, deltaMonths: number): string {
  const [yearStr, monthStr] = billingPeriod.split("-");
  const year = Number.parseInt(yearStr ?? "2026", 10);
  const monthIdx = Number.parseInt(monthStr ?? "1", 10) - 1;
  const shifted = new Date(year, monthIdx + deltaMonths, 1);
  return getBillingPeriod(shifted);
}

export function formatIsoDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
