import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  buildReceiptShareMessage,
  buildReceiptShareWaUrl,
  formatDateId,
  formatRupiah,
  getUtilityReceiptNote,
  type ReceiptDetail,
} from "@bantukos/shared";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  RotateCcw,
  Send,
  Share2,
} from "lucide-react";
import { Modal, useToast } from "./ui";
import { getOwnerReceiptPdfUrl } from "../lib/api";

export interface ReceiptActionModalProps {
  receipt: ReceiptDetail | null;
  justRecorded?: boolean;
  canVoid?: boolean;
  onRequestVoid?: (receipt: ReceiptDetail) => void;
  onClose: () => void;
}

export function ReceiptActionModal({
  receipt,
  justRecorded = false,
  canVoid = false,
  onRequestVoid,
  onClose,
}: ReceiptActionModalProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [sharingPdf, setSharingPdf] = useState(false);

  const canAttemptFileShare = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return typeof navigator.share === "function" && typeof navigator.canShare === "function";
  }, []);

  if (!receipt) return null;

  const publicUrl = `${window.location.origin}/kuitansi/${receipt.receiptCode}`;
  const downloadPdfUrl = getOwnerReceiptPdfUrl(receipt.receiptCode, true);
  const isVoided = receipt.status === "VOIDED";

  const waShareUrl = receipt.tenantWhatsapp
    ? buildReceiptShareWaUrl(receipt.tenantWhatsapp, {
        tenantName: receipt.tenantName,
        roomCode: receipt.roomCode,
        kosName: receipt.kosName,
        billingPeriod: receipt.billingPeriod,
        amount: receipt.amount,
        receiptCode: receipt.receiptCode,
        receiptUrl: publicUrl,
      })
    : null;

  const handleSharePdf = async () => {
    setSharingPdf(true);
    try {
      const response = await fetch(getOwnerReceiptPdfUrl(receipt.receiptCode, false), {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("File Kuitansi PDF belum dapat diambil. Silakan coba lagi.");
      }

      const blob = await response.blob();
      const fileName = `Kuitansi-${receipt.receiptCode}.pdf`;
      const pdfFile = new File([blob], fileName, { type: "application/pdf" });

      const shareText = buildReceiptShareMessage({
        tenantName: receipt.tenantName,
        roomCode: receipt.roomCode,
        kosName: receipt.kosName,
        billingPeriod: receipt.billingPeriod,
        amount: receipt.amount,
        receiptCode: receipt.receiptCode,
        receiptUrl: publicUrl,
      });

      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        await navigator.share({
          files: [pdfFile],
          title: `Kuitansi ${receipt.receiptCode}`,
          text: shareText,
        });
        showToast(`Kuitansi ${receipt.receiptCode} siap dikirim.`, "success");
        return;
      }

      // Fallback otomatis bila perangkat/browser belum mendukung kirim file langsung
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      if (waShareUrl) {
        window.open(waShareUrl, "_blank", "noopener,noreferrer");
        showToast(
          "PDF diunduh dan WhatsApp dibuka dengan tautan kuitansi resmi.",
          "success"
        );
      } else {
        showToast(`File ${fileName} berhasil diunduh.`, "success");
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      showToast(
        err instanceof Error
          ? err.message
          : "Gagal menyiapkan Kuitansi PDF. Gunakan tombol Unduh PDF.",
        "warning"
      );
    } finally {
      setSharingPdf(false);
    }
  };

  return (
    <Modal
      open={Boolean(receipt)}
      title={justRecorded ? "Pembayaran Tercatat Lunas" : `Kuitansi ${receipt.receiptCode}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Kartu Ringkas Kuitansi */}
        <div className="rounded-2xl bg-bg-page p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  isVoided
                    ? "bg-status-danger-bg text-status-danger"
                    : "bg-brand-forest-soft text-brand-forest"
                }`}
              >
                {isVoided ? (
                  <FileText className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
              </span>
              <div>
                <p className="font-num text-base font-bold text-ink-primary">
                  {receipt.receiptCode}
                </p>
                <p className="text-xs font-medium text-ink-secondary">
                  {receipt.monthLabel} · {formatDateId(receipt.paidAtIso)}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                isVoided
                  ? "bg-status-danger-bg text-status-danger ring-1 ring-status-danger-border"
                  : "bg-brand-forest-soft text-brand-forest ring-1 ring-brand-forest-border"
              }`}
            >
              {isVoided ? "DIBATALKAN" : "LUNAS"}
            </span>
          </div>

          <dl className="mt-3.5 space-y-1.5 border-t border-border-ledger pt-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-secondary">Kamar & Penghuni</dt>
              <dd className="text-right font-semibold text-ink-primary">
                {receipt.roomCode} · {receipt.tenantName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-secondary">Keterangan</dt>
              <dd className="text-right font-medium text-ink-primary">
                {getUtilityReceiptNote(receipt.utilityModel)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-secondary">
                {isVoided ? "Nominal Tercatat" : "Total Diterima"}
              </dt>
              <dd
                className={`font-num text-right text-base font-bold ${
                  isVoided ? "text-status-danger line-through" : "text-brand-forest"
                }`}
              >
                {formatRupiah(receipt.amount)}
              </dd>
            </div>
          </dl>

          {isVoided ? (
            <div className="mt-3 rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger ring-1 ring-status-danger-border">
              <p className="font-bold">
                Kuitansi Dibatalkan
                {receipt.voidedAtIso ? ` · ${formatDateId(receipt.voidedAtIso)}` : ""}
              </p>
              {receipt.voidReason ? (
                <p className="mt-0.5 text-ink-primary">Alasan: {receipt.voidReason}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Tombol Utama: Kirim Kuitansi PDF ke WA */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={sharingPdf}
            onClick={() => void handleSharePdf()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:opacity-60"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>
              {sharingPdf
                ? "Menyiapkan Kuitansi PDF..."
                : canAttemptFileShare
                  ? "Kirim Kuitansi PDF ke WA"
                  : "Unduh PDF & Kirim ke WA"}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={downloadPdfUrl}
              download={`Kuitansi-${receipt.receiptCode}.pdf`}
              onClick={() =>
                showToast(`Mengunduh Kuitansi-${receipt.receiptCode}.pdf`, "success")
              }
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-surface"
            >
              <Download className="h-4 w-4 shrink-0" />
              Unduh PDF
            </a>

            {waShareUrl ? (
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  showToast(`Membuka WhatsApp untuk ${receipt.tenantName}.`, "success")
                }
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand-forest-soft px-4 text-sm font-semibold text-brand-forest transition-colors hover:bg-brand-forest hover:text-white"
              >
                <Send className="h-3.5 w-3.5 shrink-0" />
                Tautan WA
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/kuitansi/${receipt.receiptCode}`);
                }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-surface"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                Lihat Kuitansi
              </button>
            )}
          </div>

          {waShareUrl ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/kuitansi/${receipt.receiptCode}`);
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-border-strong bg-bg-card px-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-page"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              Lihat Halaman Kuitansi
            </button>
          ) : null}

          {!isVoided && canVoid && onRequestVoid ? (
            <div className="border-t border-border-ledger pt-2.5">
              <button
                type="button"
                onClick={() => onRequestVoid(receipt)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-status-danger-bg px-4 text-sm font-semibold text-status-danger transition-colors hover:bg-status-danger hover:text-white"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                Batalkan Catatan (Salah Catat)
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
