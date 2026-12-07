import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  buildRentReminderMessage,
  buildRentReminderWaUrl,
  formatDateId,
  formatRupiah,
  type DashboardBerandaResponse,
  type DashboardRoomItem,
} from "@bantukos/shared";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  Modal,
  useToast,
} from "../components/ui";

export interface BerandaPageProps {
  data: DashboardBerandaResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function BerandaPage({ data, loading, error, onRetry }: BerandaPageProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [otherRoomsOpen, setOtherRoomsOpen] = useState(false);
  const [waRoom, setWaRoom] = useState<DashboardRoomItem | null>(null);
  const [payRoom, setPayRoom] = useState<DashboardRoomItem | null>(null);

  const handleCopyWaMessage = useCallback(async () => {
    if (!waRoom || !data || !waRoom.activeTenantName) return;
    const text = buildRentReminderMessage({
      tenantName: waRoom.activeTenantName,
      roomCode: waRoom.code,
      kosName: data.kos.name,
      billingPeriod: data.billingPeriod,
      monthlyRent: waRoom.monthlyRent,
      dueDay: waRoom.dueDay,
    });
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Pesan tagihan Kamar ${waRoom.code} disalin.`, "success");
    } catch {
      showToast("Gagal menyalin otomatis. Silakan tekan Buka WhatsApp.", "warning");
    }
  }, [data, showToast, waRoom]);

  const handleConfirmPaidPreview = useCallback(() => {
    if (!payRoom) return;
    const code = payRoom.code;
    setPayRoom(null);
    showToast(
      `Konfirmasi Kamar ${code} siap. Pencatatan permanen & Kuitansi PDF aktif di Tahap M3.`,
      "info"
    );
  }, [payRoom, showToast]);

  useEffect(() => {
    if (data?.kos.name) {
      document.title = `${data.kos.name} — BantuKos`;
    }
  }, [data?.kos.name]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !data) {
    return (
      <EmptyState
        icon={<RefreshCw className="h-5 w-5" />}
        title={error || "Data beranda kos belum bisa ditampilkan."}
        actionLabel="Coba Muat Ulang"
        onAction={onRetry}
      />
    );
  }

  const { summary, subscription, priorityRooms, otherRooms } = data;
  const showPackageBanner =
    subscription.state === "EXPIRING_SOON" || subscription.state === "EXPIRED";

  const waUrl =
    waRoom && waRoom.activeTenantName && waRoom.activeTenantWhatsapp
      ? buildRentReminderWaUrl(waRoom.activeTenantWhatsapp, {
          tenantName: waRoom.activeTenantName,
          roomCode: waRoom.code,
          kosName: data.kos.name,
          billingPeriod: data.billingPeriod,
          monthlyRent: waRoom.monthlyRent,
          dueDay: waRoom.dueDay,
        })
      : null;

  const waMessage =
    waRoom && waRoom.activeTenantName
      ? buildRentReminderMessage({
          tenantName: waRoom.activeTenantName,
          roomCode: waRoom.code,
          kosName: data.kos.name,
          billingPeriod: data.billingPeriod,
          monthlyRent: waRoom.monthlyRent,
          dueDay: waRoom.dueDay,
        })
      : "";

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Spanduk Paket Kondisional (Hanya Muncul Bila H-7 atau Berakhir) */}
      {showPackageBanner ? (
        <section
          aria-label="Status masa paket"
          className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            subscription.state === "EXPIRED"
              ? "border-status-danger-border bg-status-danger-bg"
              : "border-status-warning-border bg-status-warning-bg"
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              aria-hidden="true"
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                subscription.state === "EXPIRED"
                  ? "text-status-danger"
                  : "text-status-warning"
              }`}
            />
            <div>
              <p
                className={`text-sm font-semibold ${
                  subscription.state === "EXPIRED"
                    ? "text-status-danger"
                    : "text-status-warning"
                }`}
              >
                {subscription.state === "EXPIRED"
                  ? "Masa Paket Berakhir"
                  : `Masa paket berakhir dalam ${subscription.daysRemaining} hari (${formatDateId(subscription.activeUntilIso)})`}
              </p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {subscription.state === "EXPIRED"
                  ? "Data tetap bisa dibaca. Perpanjang paket untuk kembali mencatat pembayaran."
                  : "Perpanjang agar pencatatan tetap aktif tanpa gangguan."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/akun")}
            className="min-h-11 shrink-0 rounded-lg bg-brand-forest px-4 text-sm font-semibold text-white hover:bg-brand-forest-hover"
          >
            Perpanjang Paket
          </button>
        </section>
      ) : null}

      {/* Ringkasan 3 Angka Utama */}
      <section aria-label="Ringkasan kos bulan ini" className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <div className="rounded-xl border border-status-danger-border bg-status-danger-bg p-3.5 md:p-4.5">
          <p className="text-sm font-medium text-status-danger">Perlu Ditagih</p>
          <p className="font-mono-num mt-1 text-[22px] font-semibold leading-tight text-status-danger md:text-2xl">
            {summary.needActionCount} Kamar
          </p>
          <p className="mt-1 text-[13px] font-medium text-status-warning md:text-sm">
            {summary.overdueCount} telat · {summary.dueSoonCount} segera
          </p>
        </div>

        <div className="rounded-xl border border-[#c9dfd6] bg-brand-forest-soft p-3.5 md:p-4.5">
          <p className="text-sm font-medium text-brand-forest">Sudah Lunas</p>
          <p className="font-mono-num mt-1 text-[22px] font-semibold leading-tight text-brand-forest md:text-2xl">
            {summary.paidCount} / {summary.occupiedRooms}
          </p>
          <p className="mt-1 text-[13px] text-ink-secondary md:text-sm">
            {summary.vacantRooms} kamar kosong
          </p>
        </div>

        <div className="col-span-2 flex items-center justify-between rounded-xl bg-bg-dark px-4 py-3.5 md:col-span-1 md:flex-col md:items-start md:justify-center md:p-4.5">
          <p className="text-sm font-medium text-border-ledger">Kas Bulan Ini</p>
          <p className="font-mono-num text-[22px] font-semibold leading-tight text-accent-champagne md:mt-1 md:text-2xl">
            {formatRupiah(summary.netCashThisMonth)}
          </p>
          <p className="mt-1 hidden text-sm text-[#bdb5a9] md:block">
            Terpisah dari belanja harian
          </p>
        </div>
      </section>

      {/* Daftar Prioritas "Perlu Tindakan Bulan Ini" */}
      <section aria-labelledby="heading-prioritas" className="space-y-3 md:space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="heading-prioritas"
            className="font-display text-lg font-semibold text-ink-primary"
          >
            Perlu Tindakan Bulan Ini
          </h2>
          <span className="text-sm font-medium text-ink-secondary">
            {priorityRooms.length} kamar
          </span>
        </div>

        {priorityRooms.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6" />}
            title="Semua kamar bulan ini sudah lunas."
            actionLabel="Lihat Daftar Kamar"
            onAction={() => navigate("/kamar")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
            {priorityRooms.map((room) => (
              <PriorityRoomCard
                key={room.id}
                room={room}
                disabled={subscription.isReadOnly}
                onSendWa={() => setWaRoom(room)}
                onMarkPaid={() => setPayRoom(room)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Bagian Sekunder Tertutup Secara Bawaan (Kamar Lainnya) */}
      {otherRooms.length > 0 ? (
        <section aria-label="Kamar lainnya" className="space-y-3">
          <button
            type="button"
            aria-expanded={otherRoomsOpen}
            onClick={() => setOtherRoomsOpen((prev) => !prev)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-border-ledger bg-bg-surface px-4 py-3 text-left text-sm font-medium text-ink-primary hover:bg-border-ledger/50"
          >
            <span>
              Kamar lainnya ({summary.scheduledCount} terjadwal · {summary.vacantRooms}{" "}
              kosong)
            </span>
            <span className="inline-flex items-center gap-1 text-ink-secondary">
              {otherRoomsOpen ? "Tutup" : "Lihat"}
              {otherRoomsOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {otherRoomsOpen ? (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {otherRooms.map((room) => (
                <div
                  key={room.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-ledger bg-bg-card px-4 py-3 shadow-card"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-semibold text-ink-primary">
                      {room.code}
                      {room.activeTenantName ? ` · ${room.activeTenantName}` : " · Kosong"}
                    </p>
                    <p className="text-sm text-ink-secondary">{room.dueDetailText}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                        room.dueStatus === "PAID"
                          ? "border border-[#c9dfd6] bg-brand-forest-soft text-brand-forest"
                          : "border border-border-ledger bg-bg-surface text-ink-secondary"
                      }`}
                    >
                      {room.dueLabel}
                    </span>
                    <p className="font-mono-num mt-1 text-sm font-semibold text-ink-primary">
                      {formatRupiah(room.monthlyRent)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Modal Pratinjau & Kirim Pesan Tagihan WA */}
      <Modal
        open={Boolean(waRoom)}
        title={
          waRoom ? `Kirim Tagihan WA — ${waRoom.code}` : "Kirim Tagihan WA"
        }
        onClose={() => setWaRoom(null)}
        footer={
          <>
            <button
              type="button"
              onClick={handleCopyWaMessage}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border-strong bg-bg-surface px-4 text-sm font-medium text-ink-primary hover:bg-border-ledger/60"
            >
              <Copy className="h-4 w-4" />
              Salin Pesan
            </button>
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  const code = waRoom?.code ?? "";
                  setWaRoom(null);
                  showToast(`Membuka WhatsApp untuk Kamar ${code}.`, "success");
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover"
              >
                <ExternalLink className="h-4 w-4" />
                Buka WhatsApp
              </a>
            ) : null}
          </>
        }
      >
        {waRoom ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-border-ledger bg-bg-surface p-3.5 text-sm leading-relaxed whitespace-pre-line text-ink-primary">
              {waMessage}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* ConfirmDialog Catat Pembayaran Lunas */}
      <ConfirmDialog
        open={Boolean(payRoom)}
        title="Catat Pembayaran Lunas?"
        confirmLabel="Ya, Catat Lunas"
        cancelLabel="Batal"
        onConfirm={handleConfirmPaidPreview}
        onClose={() => setPayRoom(null)}
      >
        {payRoom ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-border-ledger bg-bg-page p-3.5">
              <p className="text-[15px] font-medium text-ink-primary">
                Kamar {payRoom.code} · {payRoom.activeTenantName}
              </p>
              <p className="font-mono-num mt-1 text-base font-semibold text-brand-forest">
                {data.monthLabel} · {formatRupiah(payRoom.monthlyRent)}
              </p>
            </div>
            <p className="text-sm text-ink-secondary">
              Nomor kuitansi resmi dan catatan kas masuk akan diterbitkan otomatis saat
              pencatatan diaktifkan di Tahap M3.
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

interface PriorityRoomCardProps {
  room: DashboardRoomItem;
  disabled: boolean;
  onSendWa: () => void;
  onMarkPaid: () => void;
}

function PriorityRoomCard({
  room,
  disabled,
  onSendWa,
  onMarkPaid,
}: PriorityRoomCardProps) {
  const isOverdue = room.dueStatus === "OVERDUE";

  return (
    <article
      className={`rounded-xl border bg-bg-card p-3.5 shadow-card md:p-4 ${
        isOverdue ? "border-status-danger-border" : "border-status-warning-border"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-base font-semibold text-ink-primary">
          {room.code} · {room.activeTenantName}
        </h3>
        <span
          className={`shrink-0 rounded-md border px-2 py-1 text-xs font-semibold ${
            isOverdue
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : "border-status-warning-border bg-status-warning-bg text-status-warning"
          }`}
        >
          {room.dueLabel}
        </span>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <p className="text-sm text-ink-secondary">{room.dueDetailText}</p>
        <p className="font-mono-num shrink-0 text-[17px] font-semibold text-ink-primary">
          {formatRupiah(room.monthlyRent)}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onSendWa}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-brand-forest-border bg-brand-forest-soft px-3 text-sm font-semibold text-brand-forest transition-colors hover:bg-brand-forest hover:text-white"
        >
          <Send className="h-4 w-4 shrink-0" />
          <span>Kirim WA</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onMarkPaid}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-forest px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Catat Lunas
        </button>
      </div>
    </article>
  );
}
