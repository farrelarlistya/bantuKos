import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  formatDateId,
  formatRupiah,
  getUtilityReceiptNote,
  type PublicReceiptDetail,
} from "@bantukos/shared";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSearch,
} from "lucide-react";
import { EmptyState, SkeletonBlock, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { fetchPublicReceipt, getPublicReceiptPdfUrl } from "../lib/api";

export function KuitansiPublicPage() {
  const { kode } = useParams<{ kode: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [receipt, setReceipt] = useState<PublicReceiptDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReceipt = useCallback(async () => {
    if (!kode) {
      setError("Nomor kuitansi tidak valid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicReceipt(kode);
      setReceipt(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nomor kuitansi tidak ditemukan. Periksa kembali tautan yang Anda terima."
      );
    } finally {
      setLoading(false);
    }
  }, [kode]);

  useEffect(() => {
    void loadReceipt();
  }, [loadReceipt]);

  useEffect(() => {
    document.title = receipt
      ? `Kuitansi ${receipt.receiptCode} — ${receipt.kosName}`
      : "Kuitansi Resmi — BantuKos";
  }, [receipt]);

  return (
    <div className="min-h-dvh px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-md space-y-5">
        {/* Baris Merek Minimal */}
        <header className="flex items-center justify-between gap-3 px-1">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-7 w-auto object-contain"
          />

          {user ? (
            <button
              type="button"
              onClick={() => navigate(user.role === "ADMIN" ? "/admin" : "/")}
              className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-card"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </button>
          ) : null}
        </header>

        {loading ? (
          <div
            aria-busy="true"
            aria-label="Memuat kuitansi resmi"
            className="glass-card space-y-4 rounded-[28px] p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <SkeletonBlock className="h-7 w-44" />
                <SkeletonBlock className="h-4 w-56" />
              </div>
              <SkeletonBlock className="h-8 w-20 rounded-full" />
            </div>
            <SkeletonBlock className="h-px w-full" />
            <div className="space-y-3">
              <SkeletonBlock className="h-5 w-full" />
              <SkeletonBlock className="h-5 w-full" />
              <SkeletonBlock className="h-5 w-full" />
              <SkeletonBlock className="h-5 w-full" />
            </div>
            <SkeletonBlock className="h-20 w-full rounded-2xl" />
            <SkeletonBlock className="h-12 w-full rounded-full" />
          </div>
        ) : error || !receipt ? (
          <EmptyState
            icon={<FileSearch className="h-6 w-6" />}
            title={
              error ||
              "Nomor kuitansi tidak ditemukan. Periksa kembali tautan yang Anda terima."
            }
            actionLabel={user ? "Kembali ke Beranda" : "Muat Ulang"}
            onAction={() => {
              if (user) {
                navigate(user.role === "ADMIN" ? "/admin" : "/");
              } else {
                void loadReceipt();
              }
            }}
          />
        ) : (
          <main className="space-y-4">
            <article className="glass-card overflow-hidden rounded-[28px]">
              {/* Garis Aksen Atas */}
              <div
                aria-hidden="true"
                className={`h-2 w-full ${
                  receipt.status === "VOIDED"
                    ? "bg-status-danger"
                    : "bg-brand-forest"
                }`}
              />

              <div className="space-y-5 p-6">
                {/* Kepala Kuitansi */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl font-bold leading-tight tracking-[-0.02em] text-ink-primary">
                      {receipt.kosName}
                    </h1>
                    {receipt.kosAddress ? (
                      <p className="mt-1 text-sm text-ink-secondary">
                        {receipt.kosAddress}
                      </p>
                    ) : null}
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold tracking-[0.02em] ${
                      receipt.status === "VOIDED"
                        ? "bg-status-danger-bg text-status-danger ring-1 ring-status-danger-border"
                        : "bg-brand-forest-soft text-brand-forest ring-1 ring-brand-forest-border"
                    }`}
                  >
                    {receipt.status === "VOIDED" ? (
                      <AlertCircle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {receipt.status === "VOIDED" ? "DIBATALKAN" : "LUNAS"}
                  </span>
                </div>

                <div
                  className={`border-b border-border-ledger pb-4 ${
                    receipt.status === "VOIDED"
                      ? "text-status-danger"
                      : "text-brand-forest"
                  }`}
                >
                  <p className="text-sm font-bold">
                    Tanda Terima Pembayaran Sewa
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink-secondary">
                    {getUtilityReceiptNote(receipt.utilityModel)}
                  </p>
                </div>

                {/* Rincian Pembayaran */}
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Nomor Kuitansi</dt>
                    <dd className="font-num font-bold text-ink-primary">
                      {receipt.receiptCode}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Nama Penghuni</dt>
                    <dd className="text-right font-semibold text-ink-primary">
                      {receipt.tenantName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Nomor Kamar</dt>
                    <dd className="font-num font-semibold text-ink-primary">
                      Kamar {receipt.roomCode}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Periode Sewa</dt>
                    <dd className="font-semibold text-ink-primary">
                      {receipt.monthLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Tanggal Catat</dt>
                    <dd className="font-semibold text-ink-primary">
                      {formatDateId(receipt.paidAtIso)}
                    </dd>
                  </div>
                </dl>

                {/* Kotak Total Diterima */}
                <div
                  className={`rounded-2xl p-4 ${
                    receipt.status === "VOIDED"
                      ? "bg-status-danger-bg ring-1 ring-status-danger-border"
                      : "bg-hero-ledger text-ink-on-dark"
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      receipt.status === "VOIDED"
                        ? "text-status-danger"
                        : "text-[#c8c0b4]"
                    }`}
                  >
                    {receipt.status === "VOIDED"
                      ? "Nominal Tercatat (Dibatalkan)"
                      : "Total Diterima"}
                  </p>
                  <p
                    className={`font-num mt-1 text-right text-[28px] font-bold leading-tight tracking-[-0.02em] ${
                      receipt.status === "VOIDED"
                        ? "text-status-danger line-through"
                        : "text-accent-champagne"
                    }`}
                  >
                    {formatRupiah(receipt.amount)}
                  </p>
                </div>

                {/* Catatan Pembatalan (khusus VOIDED) */}
                {receipt.status === "VOIDED" ? (
                  <div className="rounded-2xl bg-status-danger-bg p-4 text-sm ring-1 ring-status-danger-border">
                    <p className="font-bold text-status-danger">
                      Kuitansi Dibatalkan
                      {receipt.voidedAtIso
                        ? ` · ${formatDateId(receipt.voidedAtIso)}`
                        : ""}
                    </p>
                    {receipt.voidReason ? (
                      <p className="mt-1 text-ink-primary">
                        Alasan: {receipt.voidReason}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {/* Tombol Utama Unduh PDF */}
                <a
                  href={getPublicReceiptPdfUrl(receipt.receiptCode, true)}
                  download={`Kuitansi-${receipt.receiptCode}.pdf`}
                  onClick={() =>
                    showToast(
                      `Mengunduh Kuitansi-${receipt.receiptCode}.pdf`,
                      "success"
                    )
                  }
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-6 text-base font-semibold text-white shadow-card transition-colors hover:bg-brand-forest-hover"
                >
                  <Download className="h-5 w-5 shrink-0" />
                  Unduh Kuitansi PDF
                </a>

                <p className="border-t border-border-ledger pt-3 text-center text-xs font-medium text-ink-secondary">
                  Dicatat lewat BantuKos
                </p>
              </div>
            </article>
          </main>
        )}
      </div>
    </div>
  );
}
