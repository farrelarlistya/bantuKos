import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  buildRentReminderMessage,
  buildRentReminderWaUrl,
  formatDateId,
  formatRupiah,
  type DashboardBerandaResponse,
  type DashboardRoomItem,
  type ReceiptDetail,
} from "@bantukos/shared";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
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
import { ReceiptActionModal } from "../components/ReceiptActionModal";
import { ApiError, recordRoomPayment } from "../lib/api";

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
  const [payLoading, setPayLoading] = useState(false);
  const [createdReceipt, setCreatedReceipt] = useState<ReceiptDetail | null>(null);

  const handleCopyWaMessage = useCallback(async () => {
    if (!waRoom || !data || !waRoom.activeTenantName) return;
    const text = buildRentReminderMessage({
      tenantName: waRoom.activeTenantName,
      roomCode: waRoom.code,
      kosName: data.kos.name,
      billingPeriod: data.billingPeriod,
      monthlyRent: waRoom.monthlyRent,
      dueDay: waRoom.dueDay,
      utilityModel: data.kos.utilityModel,
    });
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Pesan tagihan Kamar ${waRoom.code} disalin.`, "success");
    } catch {
      showToast("Gagal menyalin otomatis. Silakan tekan Buka WhatsApp.", "warning");
    }
  }, [data, showToast, waRoom]);

  const handleConfirmPaid = useCallback(async () => {
    if (!payRoom || !data) return;
    setPayLoading(true);
    try {
      const result = await recordRoomPayment(payRoom.id, data.billingPeriod);
      setPayRoom(null);
      setCreatedReceipt(result.receipt);
      showToast(result.message, "success");
      onRetry();
    } catch (err) {
      setPayRoom(null);
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal mencatat pembayaran lunas. Silakan coba lagi.",
        "warning"
      );
      if (err instanceof ApiError && err.status === 409) {
        onRetry();
      }
    } finally {
      setPayLoading(false);
    }
  }, [data, onRetry, payRoom, showToast]);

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
  const overdueRooms = priorityRooms.filter((r) => r.dueStatus === "OVERDUE");
  const dueSoonRooms = priorityRooms.filter((r) => r.dueStatus === "DUE_SOON");
  const overdueSum = overdueRooms.reduce((acc, r) => acc + r.monthlyRent, 0);
  const dueSoonSum = dueSoonRooms.reduce((acc, r) => acc + r.monthlyRent, 0);

  const showPackageBanner =
    subscription.state === "EXPIRING_SOON" || subscription.state === "EXPIRED";

  const occupiedBase = Math.max(1, summary.occupiedRooms);
  const paidPct = (summary.paidCount / occupiedBase) * 100;
  const overduePct = (summary.overdueCount / occupiedBase) * 100;
  const dueSoonPct = (summary.dueSoonCount / occupiedBase) * 100;

  const dateLabel = formatDateId(data.serverDateIso);

  const waUrl =
    waRoom && waRoom.activeTenantName && waRoom.activeTenantWhatsapp
      ? buildRentReminderWaUrl(waRoom.activeTenantWhatsapp, {
          tenantName: waRoom.activeTenantName,
          roomCode: waRoom.code,
          kosName: data.kos.name,
          billingPeriod: data.billingPeriod,
          monthlyRent: waRoom.monthlyRent,
          dueDay: waRoom.dueDay,
          utilityModel: data.kos.utilityModel,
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
          utilityModel: data.kos.utilityModel,
        })
      : "";

  const statusHeadline =
    summary.totalRooms === 0
      ? "Belum ada kamar tercatat"
      : summary.needActionCount > 0
        ? `${summary.needActionCount} kamar perlu ditagih`
        : "Semua kamar bulan ini sudah lunas";

  return (
    <div className="space-y-4 md:space-y-5">
      {/* One UI 8 Viewing Area (Mobile Centered) & Adaptive Header (Desktop) */}
      <header className="flex flex-col items-center px-2 pt-4 pb-2 text-center md:flex-row md:items-center md:justify-between md:px-1 md:pt-1 md:pb-1 md:text-left">
        <div>
          <h1 className="font-display text-[34px] font-bold leading-tight tracking-[-0.025em] text-ink-primary md:text-[32px] md:tracking-[-0.022em]">
            {data.kos.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-secondary">
            <span className="md:hidden">
              {statusHeadline} · {data.shortMonthLabel}
            </span>
            <span className="hidden md:inline">{statusHeadline} bulan ini</span>
          </p>
        </div>

        <span className="glass-pill hidden shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold tracking-[0.015em] text-ink-secondary md:inline-flex">
          {dateLabel}
        </span>
      </header>

      {/* Spanduk Paket Kondisional (Hanya Muncul Bila H-7 atau Habis) */}
      {showPackageBanner ? (
        <section
          aria-label="Status masa paket"
          className={`flex flex-col gap-3 rounded-[24px] p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
            subscription.state === "EXPIRED"
              ? "bg-status-danger-bg ring-1 ring-status-danger-border"
              : "bg-status-warning-bg ring-1 ring-status-warning-border"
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
                className={`text-sm font-bold ${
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
            className="min-h-11 shrink-0 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover"
          >
            Perpanjang Paket
          </button>
        </section>
      ) : null}

      {/* One UI 8 Widget Bento Row: Hero Dark Cashbook + 2 Quick-Glance Squircle Tiles */}
      <section
        aria-label="Ringkasan kos bulan ini"
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-12 lg:gap-3.5"
      >
        {/* Hero Dark Cashbook Widget */}
        <div className="bg-hero-ledger col-span-2 flex flex-col justify-between gap-2.5 rounded-[28px] p-5 shadow-hero lg:col-span-6 lg:px-6 lg:py-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold tracking-[0.015em] text-[#c8c0b4]">
              Kas Bulan Ini
            </p>
            <span className="glass-on-dark rounded-full px-3 py-1 text-xs font-semibold tracking-[0.015em] text-[#e8e3da]">
              {data.monthLabel}
            </span>
          </div>

          <p className="font-num flex items-baseline gap-1.5 leading-none text-accent-champagne">
            <span className="text-2xl font-semibold tracking-normal opacity-90">
              {summary.netCashThisMonth < 0 ? "-Rp" : "Rp"}
            </span>
            <span className="text-[42px] font-bold tracking-[-0.02em]">
              {formatRupiah(Math.abs(summary.netCashThisMonth)).replace(/^Rp/, "")}
            </span>
          </p>

          <div className="space-y-2 pt-1">
            <div
              aria-hidden="true"
              className="flex h-1.5 w-full gap-1 overflow-hidden rounded-full"
            >
              {paidPct > 0 ? (
                <div
                  className="h-full rounded-full bg-[#8cd1b5]"
                  style={{ width: `${paidPct}%` }}
                />
              ) : null}
              {overduePct > 0 ? (
                <div
                  className="h-full rounded-full bg-[#d16240]"
                  style={{ width: `${overduePct}%` }}
                />
              ) : null}
              {dueSoonPct > 0 ? (
                <div
                  className="h-full rounded-full bg-[#cca56a]"
                  style={{ width: `${dueSoonPct}%` }}
                />
              ) : null}
              <div className="h-full flex-1 rounded-full bg-[#342f2a]" />
            </div>

            <div className="flex items-center justify-between text-[13px] tracking-[0.01em]">
              <span className="font-semibold text-[#8cd1b5]">
                Sudah lunas {summary.paidCount} / {summary.occupiedRooms} kamar
              </span>
              <span className="font-medium text-[#c4bcb0]">
                {summary.vacantRooms} kosong
              </span>
            </div>
          </div>
        </div>

        {/* Squircle Tile 1: Jatuh Tempo */}
        <div className="glass-card col-span-1 flex flex-col justify-between gap-3 rounded-[24px] p-4 lg:col-span-3 lg:rounded-[26px] lg:p-5">
          <div className="flex items-center justify-between gap-2">
            <span
              aria-hidden="true"
              className="room-badge-overdue flex h-9 w-9 items-center justify-center rounded-full lg:h-10 lg:w-10"
            >
              <AlertCircle className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <span className="font-num text-[30px] font-bold leading-none tracking-[-0.025em] text-status-danger lg:text-[34px]">
              {summary.overdueCount}
            </span>
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-[-0.01em] text-ink-primary lg:text-base">
              Jatuh Tempo
            </p>
            <p className="font-num mt-0.5 text-sm font-semibold tracking-[-0.01em] text-status-danger lg:text-[15px]">
              {formatRupiah(overdueSum)}
            </p>
          </div>
        </div>

        {/* Squircle Tile 2: Segera (H-3) */}
        <div className="glass-card col-span-1 flex flex-col justify-between gap-3 rounded-[24px] p-4 lg:col-span-3 lg:rounded-[26px] lg:p-5">
          <div className="flex items-center justify-between gap-2">
            <span
              aria-hidden="true"
              className="room-badge-due-soon flex h-9 w-9 items-center justify-center rounded-full lg:h-10 lg:w-10"
            >
              <Clock className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <span className="font-num text-[30px] font-bold leading-none tracking-[-0.025em] text-status-warning lg:text-[34px]">
              {summary.dueSoonCount}
            </span>
          </div>
          <div>
            <p className="text-[15px] font-bold tracking-[-0.01em] text-ink-primary lg:text-base">
              Segera (H-3)
            </p>
            <p className="font-num mt-0.5 text-sm font-semibold tracking-[-0.01em] text-status-warning lg:text-[15px]">
              {formatRupiah(dueSoonSum)}
            </p>
          </div>
        </div>
      </section>

      {/* Daftar Prioritas (2 Grup One UI 8: Jatuh Tempo & Segera Jatuh Tempo) */}
      {summary.totalRooms === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="Belum ada kamar di kos Anda. Tambahkan kamar pertama untuk mulai mencatat."
          actionLabel="Tambah Kamar di Menu Kamar"
          onAction={() => navigate("/kamar")}
        />
      ) : priorityRooms.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="Semua kamar bulan ini sudah lunas."
          actionLabel="Lihat Daftar Kamar"
          onAction={() => navigate("/kamar")}
        />
      ) : (
        <div className="space-y-4 md:space-y-5">
          {/* Grup 1: Jatuh Tempo (Tegas, Aksi Primer Solid) */}
          {overdueRooms.length > 0 ? (
            <section aria-labelledby="heading-jatuh-tempo" className="space-y-2">
              <div className="flex items-center justify-between px-3 pt-1">
                <h2
                  id="heading-jatuh-tempo"
                  className="text-[13px] font-bold tracking-[0.025em] text-status-danger"
                >
                  Jatuh Tempo
                </h2>
                <span className="font-num text-[13px] font-semibold text-ink-secondary">
                  <span className="md:hidden">{overdueRooms.length} kamar</span>
                  <span className="hidden md:inline">
                    {overdueRooms.length} kamar · {formatRupiah(overdueSum)}
                  </span>
                </span>
              </div>

              <div className="glass-card overflow-hidden rounded-[26px]">
                {overdueRooms.map((room, index) => (
                  <div key={room.id}>
                    {index > 0 ? (
                      <div
                        aria-hidden="true"
                        className="mr-4 ml-[72px] h-px bg-border-ledger md:mr-5 md:ml-[76px]"
                      />
                    ) : null}
                    <OneUiRoomRow
                      room={room}
                      tier="overdue"
                      disabled={subscription.isReadOnly}
                      onOpenDetail={() => navigate(`/kamar/${room.id}`)}
                      onSendWa={() => setWaRoom(room)}
                      onMarkPaid={() => setPayRoom(room)}
                    />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Grup 2: Segera Jatuh Tempo (Lebih Tenang, Aksi Outlined) */}
          {dueSoonRooms.length > 0 ? (
            <section aria-labelledby="heading-segera" className="space-y-2">
              <div className="flex items-center justify-between px-3 pt-1">
                <h2
                  id="heading-segera"
                  className="text-[13px] font-bold tracking-[0.025em] text-status-warning"
                >
                  Segera Jatuh Tempo (H-3)
                </h2>
                <span className="font-num text-[13px] font-semibold text-ink-secondary">
                  <span className="md:hidden">{dueSoonRooms.length} kamar</span>
                  <span className="hidden md:inline">
                    {dueSoonRooms.length} kamar · {formatRupiah(dueSoonSum)}
                  </span>
                </span>
              </div>

              <div className="glass-card overflow-hidden rounded-[26px]">
                {dueSoonRooms.map((room, index) => (
                  <div key={room.id}>
                    {index > 0 ? (
                      <div
                        aria-hidden="true"
                        className="mr-4 ml-[72px] h-px bg-border-ledger md:mr-5 md:ml-[76px]"
                      />
                    ) : null}
                    <OneUiRoomRow
                      room={room}
                      tier="due_soon"
                      disabled={subscription.isReadOnly}
                      onOpenDetail={() => navigate(`/kamar/${room.id}`)}
                      onSendWa={() => setWaRoom(room)}
                      onMarkPaid={() => setPayRoom(room)}
                    />
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {/* Bagian Sekunder Tertutup Secara Bawaan (Kamar Lainnya) */}
      {otherRooms.length > 0 ? (
        <section aria-label="Kamar lainnya" className="space-y-2.5">
          <button
            type="button"
            aria-expanded={otherRoomsOpen}
            onClick={() => setOtherRoomsOpen((prev) => !prev)}
            className="glass-card flex min-h-14 w-full items-center justify-between gap-3 rounded-[24px] px-5 py-3.5 text-left transition-colors hover:bg-white/75"
          >
            <div className="flex flex-col gap-0.5 md:flex-row md:items-center md:gap-2.5">
              <span className="text-[15px] font-bold tracking-[-0.01em] text-ink-primary">
                Kamar lainnya
              </span>
              <span className="text-[13px] font-medium text-ink-secondary">
                {summary.paidCount > 0 ? `${summary.paidCount} lunas · ` : ""}
                {summary.scheduledCount} terjadwal · {summary.vacantRooms} kosong
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden text-[13px] font-semibold text-ink-secondary md:inline">
                {otherRoomsOpen ? "Tutup" : "Lihat semua"}
              </span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-page text-ink-primary"
              >
                {otherRoomsOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </div>
          </button>

          {otherRoomsOpen ? (
            <div className="glass-card overflow-hidden rounded-[26px]">
              {otherRooms.map((room, index) => (
                <div key={room.id}>
                  {index > 0 ? (
                    <div
                      aria-hidden="true"
                      className="mr-4 ml-[72px] h-px bg-border-ledger md:mr-5 md:ml-[76px]"
                    />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => navigate(`/kamar/${room.id}`)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-bg-page/60 md:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className={`font-num flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tracking-[0.02em] ${
                          room.dueStatus === "PAID"
                            ? "room-badge-paid"
                            : room.dueStatus === "VACANT"
                              ? "room-badge-vacant"
                              : "room-badge-scheduled"
                        }`}
                      >
                        {room.code}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold tracking-[-0.01em] text-ink-primary">
                          {room.activeTenantName ?? "Kamar Kosong"}
                        </p>
                        <p className="text-[13px] font-medium text-ink-secondary">
                          {room.dueDetailText} · {room.floorLabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                          room.dueStatus === "PAID"
                            ? "bg-brand-forest-soft text-brand-forest ring-brand-forest-border"
                            : "bg-white/80 text-ink-secondary ring-border-strong/70"
                        }`}
                      >
                        {room.dueLabel}
                      </span>
                      <p className="font-num mt-1 text-[15px] font-semibold text-ink-primary">
                        {formatRupiah(room.monthlyRent)}
                      </p>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Modal Pratinjau & Kirim Pesan Tagihan WA */}
      <Modal
        open={Boolean(waRoom)}
        title={waRoom ? `Kirim Tagihan WA — ${waRoom.code}` : "Kirim Tagihan WA"}
        onClose={() => setWaRoom(null)}
        footer={
          <>
            <button
              type="button"
              onClick={handleCopyWaMessage}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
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
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover"
              >
                <ExternalLink className="h-4 w-4" />
                Buka WhatsApp
              </a>
            ) : null}
          </>
        }
      >
        {waRoom ? (
          <div className="rounded-2xl bg-bg-page p-4 text-sm leading-relaxed whitespace-pre-line text-ink-primary">
            {waMessage}
          </div>
        ) : null}
      </Modal>

      {/* ConfirmDialog Catat Pembayaran Lunas */}
      <ConfirmDialog
        open={Boolean(payRoom)}
        title="Catat Pembayaran Lunas?"
        confirmLabel="Ya, Catat Lunas"
        cancelLabel="Batal"
        loading={payLoading}
        onConfirm={() => void handleConfirmPaid()}
        onClose={() => setPayRoom(null)}
      >
        {payRoom ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-bg-page p-4">
              <p className="text-[15px] font-semibold text-ink-primary">
                Kamar {payRoom.code} · {payRoom.activeTenantName}
              </p>
              <p className="font-num mt-1 text-lg font-bold tracking-[-0.015em] text-brand-forest">
                {data.monthLabel} · {formatRupiah(payRoom.monthlyRent)}
              </p>
            </div>
            <p className="text-sm text-ink-secondary">
              Nomor kuitansi PDF resmi dan catatan kas masuk akan langsung diterbitkan di
              Buku Kas Kos.
            </p>
          </div>
        ) : null}
      </ConfirmDialog>

      {/* Modal Sukses & Kirim Kuitansi PDF */}
      <ReceiptActionModal
        receipt={createdReceipt}
        justRecorded
        onClose={() => setCreatedReceipt(null)}
      />
    </div>
  );
}

interface OneUiRoomRowProps {
  room: DashboardRoomItem;
  tier: "overdue" | "due_soon";
  disabled: boolean;
  onOpenDetail: () => void;
  onSendWa: () => void;
  onMarkPaid: () => void;
}

function OneUiRoomRow({
  room,
  tier,
  disabled,
  onOpenDetail,
  onSendWa,
  onMarkPaid,
}: OneUiRoomRowProps) {
  const isOverdue = tier === "overdue";

  const dueSubtitle = isOverdue
    ? room.dueDetailText
    : `${room.dueLabel.replace("Segera (", "").replace(")", "")} · ${room.dueDetailText}`;

  return (
    <article className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:px-5 lg:py-3.5">
      {/* Left: Circular Room Badge + Tenant Info + Mobile Rent */}
      <button
        type="button"
        onClick={onOpenDetail}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left transition-opacity hover:opacity-80 lg:gap-3.5"
      >
        <span
          className={`font-num flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tracking-[0.02em] ${
            isOverdue ? "room-badge-overdue" : "room-badge-due-soon"
          }`}
        >
          {room.code}
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold tracking-[-0.01em] text-ink-primary">
            {room.activeTenantName}
          </h3>
          <p
            className={`truncate text-[13px] font-medium ${
              isOverdue ? "text-status-danger" : "text-status-warning"
            }`}
          >
            <span>{dueSubtitle}</span>
            <span className="hidden xl:inline"> · {room.floorLabel}</span>
          </p>
        </div>

        <p className="font-num shrink-0 text-base font-semibold tracking-[-0.015em] text-ink-primary lg:hidden">
          {formatRupiah(room.monthlyRent)}
        </p>
      </button>

      {/* Desktop Aligned Vertical Rupiah Column */}
      <p className="font-num hidden w-31 shrink-0 text-right text-[17px] font-semibold tracking-[-0.015em] text-ink-primary lg:block">
        {formatRupiah(room.monthlyRent)}
      </p>

      {/* One UI 8 Full-Pill Action Buttons */}
      <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0 lg:items-center">
        <button
          type="button"
          onClick={onSendWa}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors lg:w-29 ${
            isOverdue
              ? "bg-brand-forest-soft text-brand-forest hover:bg-brand-forest hover:text-white"
              : "bg-bg-page text-ink-primary hover:bg-bg-surface"
          }`}
        >
          <Send className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          <span>Kirim WA</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={onMarkPaid}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 lg:w-35.5 ${
            isOverdue
              ? "bg-brand-forest text-white hover:bg-brand-forest-hover"
              : "border border-brand-forest bg-bg-card text-brand-forest hover:bg-brand-forest-soft"
          }`}
        >
          {isOverdue ? <Check className="h-4 w-4 shrink-0" strokeWidth={2} /> : null}
          <span>Catat Lunas</span>
        </button>
      </div>
    </article>
  );
}
