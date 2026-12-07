export type CashEntryDirection = "IN" | "OUT";
export type CashEntryType = "INCOME" | "EXPENSE";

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
