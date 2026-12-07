export function formatRupiah(amount: number): string {
  const rounded = Math.trunc(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function parseRupiahInteger(input: string | number): number {
  if (typeof input === "number") {
    return Number.isFinite(input) ? Math.trunc(input) : 0;
  }
  const digits = input.replace(/[^\d-]/g, "");
  const parsed = Number.parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}
