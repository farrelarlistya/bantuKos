import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CreateExpenseRequestSchema,
  formatDateId,
  formatIsoDateInput,
  formatRupiah,
  getCashCategoryLabel,
  getExpenseCategoryOptions,
  parseRupiahInteger,
  shiftBillingPeriod,
  VoidCashEntryRequestSchema,
  type CashLedgerEntryItem,
  type CashLedgerMonthlyResponse,
  type ExpenseCategory,
  type UtilityModel,
} from "@bantukos/shared";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  History,
  Plus,
  ReceiptText,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  RoomCardSkeleton,
  SkeletonBlock,
  useToast,
} from "../components/ui";
import { ReadOnlyBanner } from "../components/ReadOnlyBanner";
import {
  ApiError,
  createCashExpense,
  fetchMonthlyCash,
  voidCashEntry,
} from "../lib/api";

export interface KasPageProps {
  onCashChanged?: () => void;
}

export function KasPage({ onCashChanged }: KasPageProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [selectedPeriod, setSelectedPeriod] = useState<string | undefined>(undefined);
  const [data, setData] = useState<CashLedgerMonthlyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>("SERVIS_PERBAIKAN");
  const [amountInput, setAmountInput] = useState("");
  const [description, setDescription] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Pembatalan salah catat (koreksi append-only, FR-12)
  const [voidTarget, setVoidTarget] = useState<CashLedgerEntryItem | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidError, setVoidError] = useState<string | undefined>(undefined);
  const [voidSubmitting, setVoidSubmitting] = useState(false);
  // Rincian catatan batal/koreksi tertutup secara bawaan (design.md), otomatis terbuka sesaat setelah pembatalan
  const [correctionOpen, setCorrectionOpen] = useState(false);

  const loadCash = useCallback(
    async (period?: string, silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetchMonthlyCash(period);
        setData(res);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memuat Buku Kas Kos."
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    document.title = "Buku Kas Kos — BantuKos";
  }, []);

  useEffect(() => {
    void loadCash(selectedPeriod);
  }, [loadCash, selectedPeriod]);

  const openExpenseModal = () => {
    setCategory("SERVIS_PERBAIKAN");
    setAmountInput("");
    setDescription("");
    setFieldErrors({});
    if (data?.serverDateIso) {
      setEntryDate(formatIsoDateInput(new Date(data.serverDateIso)));
    } else {
      setEntryDate("");
    }
    setExpenseModalOpen(true);
  };

  const handleShiftMonth = (delta: number) => {
    const basePeriod = selectedPeriod ?? data?.billingPeriod;
    if (!basePeriod) return;
    setSelectedPeriod(shiftBillingPeriod(basePeriod, delta));
  };

  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsedAmount = parseRupiahInteger(amountInput);
    const candidate = {
      category,
      amount: parsedAmount,
      description: description.trim(),
      entryDate: entryDate.trim() || undefined,
    };

    const validated = CreateExpenseRequestSchema.safeParse(candidate);
    if (!validated.success) {
      const errors: Record<string, string> = {};
      for (const issue of validated.error.issues) {
        const key = issue.path[0]?.toString();
        if (key && !errors[key]) {
          errors[key] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await createCashExpense(validated.data);
      setExpenseModalOpen(false);
      showToast(res.message, "success");

      // Pindahkan bulan tampilan ke bulan tanggal pengeluaran agar langsung terlihat
      const entryPeriod = validated.data.entryDate
        ? validated.data.entryDate.slice(0, 7)
        : data?.currentBillingPeriod;

      if (entryPeriod && entryPeriod !== (selectedPeriod ?? data?.billingPeriod)) {
        setSelectedPeriod(entryPeriod);
      } else {
        await loadCash(selectedPeriod, true);
      }
      onCashChanged?.();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal menyimpan pengeluaran kas.",
        "warning"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenVoid = (entry: CashLedgerEntryItem) => {
    setVoidTarget(entry);
    setVoidReason("");
    setVoidError(undefined);
  };

  const handleConfirmVoid = async () => {
    if (!voidTarget) return;
    const parsed = VoidCashEntryRequestSchema.safeParse({ reason: voidReason });
    if (!parsed.success) {
      setVoidError(
        parsed.error.issues[0]?.message ?? "Tuliskan alasan pembatalan minimal 3 karakter."
      );
      return;
    }

    setVoidSubmitting(true);
    try {
      const res = await voidCashEntry(voidTarget.id, parsed.data.reason);
      setVoidTarget(null);
      setVoidReason("");
      setVoidError(undefined);
      setCorrectionOpen(true);
      showToast(res.message, "success");
      await loadCash(selectedPeriod, true);
      onCashChanged?.();
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal membatalkan catatan kas. Silakan coba lagi.",
        "warning"
      );
    } finally {
      setVoidSubmitting(false);
    }
  };

  const summary = data?.summary;
  const entries = data?.entries ?? [];
  const activeEntries = entries.filter(
    (entry) => !entry.isReversed && entry.reversesEntryId === null
  );
  const correctionEntries = entries.filter(
    (entry) => entry.isReversed || entry.reversesEntryId !== null
  );
  const activePeriod = selectedPeriod ?? data?.billingPeriod;
  const isCurrentMonth =
    Boolean(data) && activePeriod === data?.currentBillingPeriod;

  return (
    <div className="space-y-4 md:space-y-5">
      {/* One UI 8 Viewing Area Header */}
      <header className="flex flex-col items-center justify-between gap-3 px-2 pt-4 pb-1 text-center md:flex-row md:px-1 md:pt-1 md:text-left">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
            Buku Kas Kos
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-secondary">
            {data
              ? `${entries.length} catatan pada ${data.monthLabel}`
              : "Ringkasan sewa masuk dan pengeluaran kos"}
          </p>
        </div>

        <button
          type="button"
          disabled={data?.isReadOnly}
          onClick={openExpenseModal}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white shadow-card transition-colors hover:bg-brand-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          Catat Pengeluaran
        </button>
      </header>

      {data?.isReadOnly ? <ReadOnlyBanner /> : null}

      {/* Pemilih Bulan Kapsul */}
      <section
        aria-label="Pilih bulan buku kas"
        className="flex items-center justify-between gap-2"
      >
        <div className="glass-pill inline-flex w-full items-center justify-between gap-2 rounded-full p-1 sm:w-auto">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={() => handleShiftMonth(-1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-primary transition-colors hover:bg-bg-page"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <span className="font-display min-w-36 text-center text-base font-bold text-ink-primary">
            {data?.monthLabel ?? "Memuat..."}
          </span>

          <button
            type="button"
            aria-label="Bulan berikutnya"
            onClick={() => handleShiftMonth(1)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-primary transition-colors hover:bg-bg-page"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {data && !isCurrentMonth ? (
          <button
            type="button"
            onClick={() => setSelectedPeriod(data.currentBillingPeriod)}
            className="glass-pill min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold text-brand-forest transition-colors hover:bg-brand-forest-soft"
          >
            Bulan Ini
          </button>
        ) : null}
      </section>

      {loading ? (
        <div aria-busy="true" aria-label="Memuat buku kas kos" className="space-y-4">
          <div className="bg-hero-ledger space-y-4 rounded-[28px] p-6 shadow-hero">
            <SkeletonBlock className="h-4 w-32 bg-white/15" />
            <SkeletonBlock className="h-11 w-52 bg-white/20" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <SkeletonBlock className="h-16 w-full rounded-2xl bg-white/10" />
              <SkeletonBlock className="h-16 w-full rounded-2xl bg-white/10" />
            </div>
          </div>
          <div className="divide-y divide-border-ledger overflow-hidden rounded-[26px] bg-bg-card shadow-card">
            <RoomCardSkeleton />
            <RoomCardSkeleton />
          </div>
        </div>
      ) : error || !data || !summary ? (
        <EmptyState
          icon={<RefreshCw className="h-5 w-5" />}
          title={error || "Buku Kas Kos belum bisa ditampilkan."}
          actionLabel="Coba Muat Ulang"
          onAction={() => void loadCash(selectedPeriod)}
        />
      ) : (
        <>
          {/* Kartu Ringkasan Gelap Elegan (Untung Bersih, Sewa Masuk, Pengeluaran) */}
          <section
            aria-label="Ringkasan kas bulan dipilih"
            className="bg-hero-ledger rounded-[28px] p-5 text-ink-on-dark shadow-hero md:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold tracking-[0.015em] text-[#c8c0b4]">
                Untung Bersih Kos
              </p>
              <span className="glass-on-dark rounded-full px-3 py-1 text-xs font-semibold tracking-[0.015em] text-[#e8e3da]">
                {data.monthLabel}
              </span>
            </div>

            <p className="font-num mt-2.5 flex items-baseline gap-1.5 leading-none text-accent-champagne">
              <span className="text-2xl font-semibold opacity-90">
                {summary.netProfit < 0 ? "-Rp" : "Rp"}
              </span>
              <span className="text-[40px] font-bold tracking-[-0.02em] md:text-[42px]">
                {formatRupiah(Math.abs(summary.netProfit)).replace(/^Rp/, "")}
              </span>
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 md:gap-3">
              <div className="glass-on-dark rounded-2xl p-3.5 md:p-4">
                <p className="text-xs font-medium text-[#c8c0b4]">Sewa Masuk</p>
                <p className="font-num mt-1 text-lg font-bold tracking-[-0.015em] text-[#8cd1b5] md:text-xl">
                  {formatRupiah(summary.rentIncome)}
                </p>
              </div>
              <div className="glass-on-dark rounded-2xl p-3.5 md:p-4">
                <p className="text-xs font-medium text-[#c8c0b4]">Pengeluaran Kos</p>
                <p className="font-num mt-1 text-lg font-bold tracking-[-0.015em] text-[#f4b6a4] md:text-xl">
                  {formatRupiah(summary.totalExpense)}
                </p>
              </div>
            </div>
          </section>

          {/* Daftar Kronologis Catatan Kas */}
          {entries.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title={`Belum ada catatan kas pada ${data.monthLabel}.`}
              actionLabel={
                data.isReadOnly ? "Kembali ke Beranda" : "Catat Pengeluaran"
              }
              onAction={() => {
                if (data.isReadOnly) {
                  navigate("/");
                } else {
                  openExpenseModal();
                }
              }}
            />
          ) : (
            <div className="space-y-4">
              {activeEntries.length > 0 ? (
                <section aria-labelledby="heading-riwayat-kas" className="space-y-2">
                  <div className="flex items-center justify-between px-3 pt-1">
                    <h2
                      id="heading-riwayat-kas"
                      className="text-[13px] font-bold tracking-[0.025em] text-ink-secondary"
                    >
                      Catatan Kas Aktif
                    </h2>
                    <span className="font-num text-[13px] font-semibold text-ink-secondary">
                      {activeEntries.length} catatan
                    </span>
                  </div>

                  <div className="glass-card overflow-hidden rounded-[26px]">
                    {activeEntries.map((entry, index) => (
                      <div key={entry.id}>
                        {index > 0 ? (
                          <div
                            aria-hidden="true"
                            className="mr-4 ml-[72px] h-px bg-border-ledger md:mr-5 md:ml-[76px]"
                          />
                        ) : null}
                        <CashEntryRow
                          entry={entry}
                          utilityModel={data.utilityModel}
                          isReadOnly={data.isReadOnly}
                          onOpenReceipt={(code) => navigate(`/kuitansi/${code}`)}
                          onRequestVoid={handleOpenVoid}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              ) : (
                <div className="glass-card rounded-[24px] px-5 py-4 text-sm font-medium text-ink-secondary">
                  Belum ada catatan kas aktif pada {data.monthLabel}. Seluruh catatan
                  sebelumnya sudah dikoreksi di bawah.
                </div>
              )}

              {/* Daftar Sekunder Catatan Koreksi & Batal (Tertutup bawaan sesuai design.md) */}
              {correctionEntries.length > 0 ? (
                <section
                  aria-label="Catatan koreksi dan pembatalan"
                  className="space-y-2.5"
                >
                  <button
                    type="button"
                    aria-expanded={correctionOpen}
                    onClick={() => setCorrectionOpen((prev) => !prev)}
                    className="glass-card flex min-h-14 w-full items-center justify-between gap-3 rounded-[24px] px-5 py-3.5 text-left transition-colors hover:bg-white/75"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-page text-ink-secondary">
                        <History className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[15px] font-bold tracking-[-0.01em] text-ink-primary">
                          Catatan Koreksi &amp; Batal
                        </p>
                        <p className="text-[13px] font-medium text-ink-secondary">
                          {correctionEntries.length} riwayat permanen tersimpan
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="hidden text-[13px] font-semibold text-ink-secondary md:inline">
                        {correctionOpen ? "Tutup" : "Lihat riwayat"}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-page text-ink-primary"
                      >
                        {correctionOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </div>
                  </button>

                  {correctionOpen ? (
                    <div className="glass-card overflow-hidden rounded-[26px]">
                      {correctionEntries.map((entry, index) => (
                        <div key={entry.id}>
                          {index > 0 ? (
                            <div
                              aria-hidden="true"
                              className="mr-4 ml-[72px] h-px bg-border-ledger md:mr-5 md:ml-[76px]"
                            />
                          ) : null}
                          <CashEntryRow
                            entry={entry}
                            utilityModel={data.utilityModel}
                            isReadOnly={data.isReadOnly}
                            onOpenReceipt={(code) => navigate(`/kuitansi/${code}`)}
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </section>
              ) : null}
            </div>
          )}
        </>
      )}

      {/* Modal Catat Pengeluaran Kas Kos */}
      <Modal
        open={expenseModalOpen}
        title="Catat Pengeluaran Kas"
        onClose={() => setExpenseModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSubmitExpense(e)} className="space-y-4">
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-ink-primary">
              Kategori Pengeluaran
            </span>
            <div
              role="group"
              aria-label="Pilih kategori pengeluaran"
              className="grid grid-cols-2 gap-2"
            >
              {getExpenseCategoryOptions(data?.utilityModel).map((opt) => {
                const active = category === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(opt.value)}
                    className={`min-h-11 rounded-2xl px-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-brand-forest text-white shadow-card"
                        : "border border-border-strong bg-bg-card text-ink-primary hover:bg-bg-page"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Field
            label="Nominal (Rp)"
            hint="Angka bulat Rupiah, misal: 150000"
            error={fieldErrors.amount}
          >
            {(props) => (
              <input
                {...props}
                required
                type="text"
                inputMode="numeric"
                placeholder="150000"
                value={amountInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "");
                  setAmountInput(digits);
                }}
                className="font-num min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base font-semibold text-ink-primary"
              />
            )}
          </Field>

          <Field
            label="Catatan Singkat"
            hint="Contoh: Servis keran kamar mandi lantai 1"
            error={fieldErrors.description}
          >
            {(props) => (
              <input
                {...props}
                required
                type="text"
                maxLength={160}
                placeholder="Contoh: Servis keran kamar mandi"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
              />
            )}
          </Field>

          <Field label="Tanggal Catat" error={fieldErrors.entryDate}>
            {(props) => (
              <input
                {...props}
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
              />
            )}
          </Field>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setExpenseModalOpen(false)}
              className="min-h-11 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Simpan Pengeluaran"}
            </button>
          </div>
        </form>
      </Modal>

      {/* ConfirmDialog Pembatalan Salah Catat (FR-12, append-only) */}
      <ConfirmDialog
        open={Boolean(voidTarget)}
        title="Batalkan Catatan Kas?"
        confirmLabel="Ya, Batalkan Catatan"
        cancelLabel="Kembali"
        tone="danger"
        loading={voidSubmitting}
        onConfirm={() => void handleConfirmVoid()}
        onClose={() => setVoidTarget(null)}
      >
        {voidTarget ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-status-danger-bg p-4 ring-1 ring-status-danger-border">
              <p className="text-[15px] font-semibold text-ink-primary">
                {voidTarget.description}
              </p>
              <p className="font-num mt-1 text-base font-bold text-status-danger">
                {formatRupiah(voidTarget.amount)} ·{" "}
                {formatDateId(voidTarget.entryDateIso)}
              </p>
            </div>

            <p className="text-sm text-ink-secondary">
              {voidTarget.relatedReceiptCode
                ? `Catatan lama tidak dihapus. Sistem akan menambah catatan koreksi pembalik, menandai Kuitansi ${voidTarget.relatedReceiptCode} sebagai DIBATALKAN, dan mengembalikan kamar ke status belum lunas.`
                : "Catatan lama tidak dihapus. Sistem akan menambah catatan koreksi pembalik agar saldo kas kembali akurat."}
            </p>

            <Field
              label="Alasan Pembatalan"
              hint="Contoh: Salah ketik nominal atau salah pilih kamar"
              error={voidError}
            >
              {(props) => (
                <input
                  {...props}
                  type="text"
                  required
                  maxLength={160}
                  placeholder="Tuliskan alasan singkat"
                  value={voidReason}
                  onChange={(e) => {
                    setVoidReason(e.target.value);
                    if (voidError) setVoidError(undefined);
                  }}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                />
              )}
            </Field>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function CashEntryRow({
  entry,
  utilityModel,
  isReadOnly,
  onOpenReceipt,
  onRequestVoid,
}: {
  entry: CashLedgerEntryItem;
  utilityModel?: UtilityModel;
  isReadOnly: boolean;
  onOpenReceipt: (receiptCode: string) => void;
  onRequestVoid?: (entry: CashLedgerEntryItem) => void;
}) {
  const isIn = entry.direction === "IN";
  const isCorrection = entry.reversesEntryId !== null;
  const isVoidedOriginal = entry.isReversed;
  const canVoid = !isCorrection && !isVoidedOriginal && Boolean(onRequestVoid);
  const categoryLabel = getCashCategoryLabel(entry.category, utilityModel);

  return (
    <article
      className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between md:px-5 ${
        isVoidedOriginal ? "opacity-75" : ""
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <span
          aria-hidden="true"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            isCorrection
              ? "bg-status-warning-bg text-status-warning"
              : isIn
                ? "bg-brand-forest-soft text-brand-forest"
                : "bg-status-danger-bg text-status-danger"
          }`}
        >
          {isCorrection ? (
            <RotateCcw className="h-5 w-5" strokeWidth={2} />
          ) : isIn ? (
            <ArrowDownLeft className="h-5 w-5" strokeWidth={2} />
          ) : (
            <ArrowUpRight className="h-5 w-5" strokeWidth={2} />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p
            className={`text-base font-semibold leading-snug tracking-[-0.01em] text-ink-primary ${
              isVoidedOriginal ? "line-through" : ""
            }`}
          >
            {entry.description}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-medium text-ink-secondary">
            <span>{categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateId(entry.entryDateIso)}</span>
            {isVoidedOriginal ? (
              <span className="rounded-full bg-status-danger-bg px-2.5 py-0.5 text-xs font-bold text-status-danger">
                Dibatalkan
              </span>
            ) : null}
            {isCorrection ? (
              <span className="rounded-full bg-status-warning-bg px-2.5 py-0.5 text-xs font-bold text-status-warning">
                Koreksi
              </span>
            ) : null}
            {entry.relatedReceiptCode ? (
              <button
                type="button"
                onClick={() => onOpenReceipt(entry.relatedReceiptCode!)}
                className="inline-flex items-center gap-1 rounded-full bg-brand-forest-soft px-2.5 py-0.5 text-xs font-semibold text-brand-forest transition-colors hover:bg-brand-forest hover:text-white"
              >
                <ReceiptText className="h-3 w-3" />
                {entry.relatedReceiptCode}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pl-14 sm:justify-end sm:pl-0">
        <p
          className={`font-num shrink-0 text-right text-base font-bold tracking-[-0.015em] ${
            isVoidedOriginal
              ? "text-ink-secondary line-through"
              : isIn
                ? "text-brand-forest"
                : "text-status-danger"
          }`}
        >
          {isIn ? "+" : "-"}
          {formatRupiah(entry.amount)}
        </p>

        {canVoid ? (
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => onRequestVoid?.(entry)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-status-danger-bg px-3.5 text-xs font-semibold text-status-danger transition-colors hover:bg-status-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Batalkan
          </button>
        ) : null}
      </div>
    </article>
  );
}
