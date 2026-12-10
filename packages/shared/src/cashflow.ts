export type CashEntryDirection = "IN" | "OUT";
export type CashEntryType = "INCOME" | "EXPENSE";

export type ExpenseCategory =
  | "SERVIS_PERBAIKAN"
  | "LISTRIK_UMUM"
  | "KEBERSIHAN_SAMPAH"
  | "LAINNYA";

export type CashCategory = "SEWA_KAMAR" | ExpenseCategory | "KOREKSI_BATAL";

export const EXPENSE_CATEGORY_OPTIONS: ReadonlyArray<{
  value: ExpenseCategory;
  label: string;
}> = [
  { value: "SERVIS_PERBAIKAN", label: "Servis & Perbaikan" },
  { value: "LISTRIK_UMUM", label: "Listrik Umum" },
  { value: "KEBERSIHAN_SAMPAH", label: "Kebersihan / Sampah" },
  { value: "LAINNYA", label: "Lainnya" },
];

export const CASH_CATEGORY_LABELS: Record<CashCategory, string> = {
  SEWA_KAMAR: "Sewa Kamar",
  SERVIS_PERBAIKAN: "Servis & Perbaikan",
  LISTRIK_UMUM: "Listrik Umum",
  KEBERSIHAN_SAMPAH: "Kebersihan / Sampah",
  LAINNYA: "Lainnya",
  KOREKSI_BATAL: "Koreksi Pembatalan",
};

export function getCashCategoryLabel(
  category: CashCategory,
  utilityModel?: "TOKEN_MANDIRI" | "MASUK_SEWA"
): string {
  if (category === "LISTRIK_UMUM") {
    return utilityModel === "MASUK_SEWA"
      ? "Tagihan Listrik Kos (PLN)"
      : "Listrik Lorong / Umum";
  }
  return CASH_CATEGORY_LABELS[category];
}

export function getExpenseCategoryOptions(
  utilityModel?: "TOKEN_MANDIRI" | "MASUK_SEWA"
): ReadonlyArray<{ value: ExpenseCategory; label: string }> {
  return EXPENSE_CATEGORY_OPTIONS.map((opt) => ({
    value: opt.value,
    label: getCashCategoryLabel(opt.value, utilityModel),
  }));
}

export interface CashEntryLike {
  type: CashEntryType;
  direction: CashEntryDirection;
  amount: number;
  reversesEntryId?: string | null;
}

export interface MonthlyCashSummary {
  rentIncome: number;
  totalExpense: number;
  netProfit: number;
  totalIn: number;
  totalOut: number;
}

/**
 * Menghitung ringkasan kas bulanan secara murni dari buku kas permanen (append-only).
 * Untung bersih selalu = SUM(IN) - SUM(OUT).
 */
export function calculateCashSummary(entries: readonly CashEntryLike[]): MonthlyCashSummary {
  let totalIn = 0;
  let totalOut = 0;
  let rentIncome = 0;
  let totalExpense = 0;

  for (const entry of entries) {
    const amount = Math.max(0, Math.trunc(entry.amount));
    if (entry.direction === "IN") {
      totalIn += amount;
      if (entry.type === "INCOME" && !entry.reversesEntryId) {
        rentIncome += amount;
      } else if (entry.type === "EXPENSE" && entry.reversesEntryId) {
        // Koreksi pembatalan pengeluaran mengurangi total pengeluaran bersih
        totalExpense -= amount;
      }
    } else {
      totalOut += amount;
      if (entry.type === "EXPENSE" && !entry.reversesEntryId) {
        totalExpense += amount;
      } else if (entry.type === "INCOME" && entry.reversesEntryId) {
        // Koreksi pembatalan pembayaran sewa mengurangi total sewa masuk bersih
        rentIncome -= amount;
      }
    }
  }

  return {
    rentIncome,
    totalExpense,
    netProfit: totalIn - totalOut,
    totalIn,
    totalOut,
  };
}
