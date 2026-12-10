import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  buildRentReminderMessage,
  buildRentReminderWaUrl,
  formatDateId,
  formatMonthYearId,
  formatRupiah,
  formatWhatsappLocal,
  VoidReceiptRequestSchema,
  type ReceiptDetail,
  type RoomDetailResponse,
  type RoomOccupancyStatus,
} from "@bantukos/shared";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  DoorClosed,
  ExternalLink,
  FileText,
  History,
  Pencil,
  ReceiptText,
  RefreshCw,
  Send,
  UserPlus,
} from "lucide-react";
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  SkeletonBlock,
  useToast,
} from "../components/ui";
import { ReadOnlyBanner } from "../components/ReadOnlyBanner";
import { ReceiptActionModal } from "../components/ReceiptActionModal";
import { RoomFormModal } from "../components/RoomFormModal";
import {
  ApiError,
  fetchReceiptDetail,
  fetchRoomDetail,
  moveOutTenant,
  recordRoomPayment,
  updateRoom,
  voidReceipt,
} from "../lib/api";

export interface KamarDetailPageProps {
  onRoomsChanged?: () => void;
}

export function KamarDetailPage({ onRoomsChanged }: KamarDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState<RoomDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editDefaultOccupancy, setEditDefaultOccupancy] =
    useState<RoomOccupancyStatus>("OCCUPIED");

  const [moveOutOpen, setMoveOutOpen] = useState(false);
  const [moveOutNote, setMoveOutNote] = useState("");
  const [moveOutLoading, setMoveOutLoading] = useState(false);

  const [waOpen, setWaOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptDetail | null>(null);
  const [receiptJustRecorded, setReceiptJustRecorded] = useState(false);
  const [openingReceiptCode, setOpeningReceiptCode] = useState<string | null>(null);

  // Pembatalan kuitansi salah catat (FR-12)
  const [voidTarget, setVoidTarget] = useState<ReceiptDetail | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidReasonError, setVoidReasonError] = useState<string | undefined>(undefined);
  const [voidLoading, setVoidLoading] = useState(false);

  // Rincian sekunder tertutup secara bawaan (standar-ui.md)
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [receiptsOpen, setReceiptsOpen] = useState(false);

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetchRoomDetail(id);
        setData(res);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Data kamar tidak ditemukan."
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (data?.room.code) {
      document.title = `Kamar ${data.room.code} — BantuKos`;
    }
  }, [data?.room.code]);

  const handleUpdateRoom = async (values: Parameters<typeof updateRoom>[1]) => {
    if (!id) return;
    await updateRoom(id, values);
    setEditOpen(false);
    showToast(`Data Kamar ${values.code.toUpperCase()} disimpan.`, "success");
    await loadDetail();
    onRoomsChanged?.();
  };

  const handleConfirmMoveOut = async () => {
    if (!id) return;
    setMoveOutLoading(true);
    try {
      const res = await moveOutTenant(id, moveOutNote);
      setMoveOutOpen(false);
      setMoveOutNote("");
      showToast(res.message, "success");
      await loadDetail(true);
      onRoomsChanged?.();
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal mencatat penghuni pindah.",
        "warning"
      );
    } finally {
      setMoveOutLoading(false);
    }
  };

  const handleConfirmPay = async () => {
    if (!id || !data) return;
    setPayLoading(true);
    try {
      const res = await recordRoomPayment(id, data.billingPeriod);
      setPayOpen(false);
      setReceiptJustRecorded(true);
      setActiveReceipt(res.receipt);
      showToast(res.message, "success");
      await loadDetail(true);
      onRoomsChanged?.();
    } catch (err) {
      setPayOpen(false);
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal mencatat pembayaran lunas.",
        "warning"
      );
      if (err instanceof ApiError && err.status === 409) {
        await loadDetail(true);
        onRoomsChanged?.();
      }
    } finally {
      setPayLoading(false);
    }
  };

  const handleOpenReceipt = async (receiptCode: string) => {
    setOpeningReceiptCode(receiptCode);
    try {
      const detail = await fetchReceiptDetail(receiptCode);
      setReceiptJustRecorded(false);
      setActiveReceipt(detail);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal membuka rincian kuitansi.",
        "warning"
      );
    } finally {
      setOpeningReceiptCode(null);
    }
  };

  const handleRequestVoidReceipt = (receipt: ReceiptDetail) => {
    setActiveReceipt(null);
    setVoidTarget(receipt);
    setVoidReason("");
    setVoidReasonError(undefined);
  };

  const handleConfirmVoidReceipt = async () => {
    if (!voidTarget) return;
    const parsed = VoidReceiptRequestSchema.safeParse({ reason: voidReason });
    if (!parsed.success) {
      setVoidReasonError(
        parsed.error.issues[0]?.message ?? "Tuliskan alasan pembatalan minimal 3 karakter."
      );
      return;
    }

    setVoidLoading(true);
    try {
      const res = await voidReceipt(voidTarget.receiptCode, parsed.data.reason);
      setVoidTarget(null);
      setVoidReason("");
      setVoidReasonError(undefined);
      setReceiptsOpen(true);
      showToast(res.message, "success");
      await loadDetail(true);
      onRoomsChanged?.();
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal membatalkan catatan kuitansi.",
        "warning"
      );
    } finally {
      setVoidLoading(false);
    }
  };

  if (loading) {
    return (
      <div aria-busy="true" aria-label="Memuat detail kamar" className="space-y-4">
        <SkeletonBlock className="h-11 w-36 rounded-full" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 rounded-[26px] bg-bg-card p-6 shadow-card lg:col-span-7">
            <SkeletonBlock className="h-8 w-44" />
            <SkeletonBlock className="h-4 w-56" />
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
              <SkeletonBlock className="h-18 w-full rounded-2xl" />
              <SkeletonBlock className="h-18 w-full rounded-2xl" />
              <SkeletonBlock className="h-18 w-full rounded-2xl" />
            </div>
          </div>
          <div className="bg-hero-ledger space-y-4 rounded-[26px] p-6 shadow-hero lg:col-span-5">
            <SkeletonBlock className="h-4 w-28 bg-white/15" />
            <SkeletonBlock className="h-10 w-44 bg-white/20" />
            <SkeletonBlock className="h-11 w-full rounded-full bg-white/15" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate("/kamar")}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-bg-card px-4 text-sm font-semibold text-ink-primary shadow-card hover:bg-bg-surface"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Kamar
        </button>
        <EmptyState
          icon={<RefreshCw className="h-5 w-5" />}
          title={error || "Data kamar tidak ditemukan."}
          actionLabel="Muat Ulang"
          onAction={() => void loadDetail()}
        />
      </div>
    );
  }

  const { room, kos, tenantHistories, receipts, isReadOnly } = data;
  const isOccupied = room.occupancyStatus === "OCCUPIED";

  const badgeTone =
    room.dueStatus === "OVERDUE"
      ? "room-badge-overdue"
      : room.dueStatus === "DUE_SOON"
        ? "room-badge-due-soon"
        : room.dueStatus === "PAID"
          ? "room-badge-paid"
          : room.dueStatus === "VACANT"
            ? "room-badge-vacant"
            : "room-badge-scheduled";

  const pillTone =
    room.dueStatus === "OVERDUE"
      ? "bg-status-danger-bg/95 text-status-danger ring-1 ring-status-danger-border"
      : room.dueStatus === "DUE_SOON"
        ? "bg-status-warning-bg/95 text-status-warning ring-1 ring-status-warning-border"
        : room.dueStatus === "PAID"
          ? "bg-brand-forest-soft/95 text-brand-forest ring-1 ring-brand-forest-border"
          : "bg-white/85 text-ink-secondary ring-1 ring-border-strong/75";

  const waMessage =
    isOccupied && room.activeTenantName
      ? buildRentReminderMessage({
          tenantName: room.activeTenantName,
          roomCode: room.code,
          kosName: kos.name,
          billingPeriod: data.billingPeriod,
          monthlyRent: room.monthlyRent,
          dueDay: room.dueDay,
          utilityModel: kos.utilityModel,
        })
      : "";

  const waUrl =
    isOccupied && room.activeTenantName && room.activeTenantWhatsapp
      ? buildRentReminderWaUrl(room.activeTenantWhatsapp, {
          tenantName: room.activeTenantName,
          roomCode: room.code,
          kosName: kos.name,
          billingPeriod: data.billingPeriod,
          monthlyRent: room.monthlyRent,
          dueDay: room.dueDay,
          utilityModel: kos.utilityModel,
        })
      : null;

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      showToast(`Pesan tagihan Kamar ${room.code} disalin.`, "success");
    } catch {
      showToast("Gagal menyalin otomatis. Tekan Buka WhatsApp.", "warning");
    }
  };

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Baris Kembali & Status Ringkas */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/kamar")}
          className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-card"
        >
          <ArrowLeft className="h-4 w-4" />
          Daftar Kamar
        </button>

        <span className="glass-pill rounded-full px-3.5 py-2 text-xs font-semibold text-ink-secondary">
          {room.dueDetailText}
        </span>
      </div>

      {isReadOnly ? <ReadOnlyBanner /> : null}

      {/* Baris Bento Utama: Identitas & Penghuni (Kiri) + Sewa & Aksi (Kanan) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Kartu Kiri: Identitas Kamar & Data Penghuni */}
        <section className="glass-card flex flex-col justify-between gap-5 rounded-[26px] p-5 md:p-6 lg:col-span-7">
          <div className="flex items-center gap-4">
            <span
              className={`font-num flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-base font-bold ${badgeTone}`}
            >
              {room.code}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
                  Kamar {room.code}
                </h1>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${pillTone}`}
                >
                  {room.dueLabel}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-ink-secondary">
                {room.floorLabel} · Jatuh tempo tanggal {room.dueDay} tiap bulan
              </p>
            </div>
          </div>

          {isOccupied ? (
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-bg-page p-3.5">
                <dt className="text-xs font-medium text-ink-secondary">
                  Penghuni Aktif
                </dt>
                <dd className="mt-1 truncate text-[15px] font-semibold text-ink-primary">
                  {room.activeTenantName}
                </dd>
              </div>
              <div className="rounded-2xl bg-bg-page p-3.5">
                <dt className="text-xs font-medium text-ink-secondary">
                  Nomor WhatsApp
                </dt>
                <dd className="font-num mt-1 text-[15px] font-semibold text-ink-primary">
                  {room.activeTenantWhatsapp
                    ? formatWhatsappLocal(room.activeTenantWhatsapp)
                    : "-"}
                </dd>
              </div>
              <div className="rounded-2xl bg-bg-page p-3.5">
                <dt className="text-xs font-medium text-ink-secondary">
                  Tanggal Masuk
                </dt>
                <dd className="mt-1 text-[15px] font-semibold text-ink-primary">
                  {room.moveInDateIso ? formatDateId(room.moveInDateIso) : "-"}
                </dd>
              </div>
            </dl>
          ) : (
            <div className="rounded-2xl bg-bg-page p-4">
              <p className="text-base font-semibold text-ink-primary">
                Kamar Kosong
              </p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                Siap diisi penghuni baru tanpa menghapus arsip penghuni sebelumnya.
              </p>
            </div>
          )}
        </section>

        {/* Kartu Kanan: Sorotan Harga Sewa & Aksi Utama */}
        <section className="bg-hero-ledger flex flex-col justify-between gap-5 rounded-[26px] p-5 text-ink-on-dark shadow-hero md:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-semibold tracking-[0.015em] text-[#c8c0b4]">
                Sewa Bulanan
              </p>
              <span className="glass-on-dark rounded-full px-3 py-1 text-xs font-semibold text-[#e8e3da]">
                {data.monthLabel}
              </span>
            </div>

            <p className="font-num mt-2.5 flex items-baseline gap-1.5 leading-none text-accent-champagne">
              <span className="text-xl font-semibold opacity-90">Rp</span>
              <span className="text-[38px] font-bold tracking-[-0.02em]">
                {formatRupiah(room.monthlyRent).replace(/^Rp/, "")}
              </span>
            </p>
          </div>

          <div className="space-y-2.5">
            {isOccupied ? (
              <>
                {room.dueStatus === "PAID" && room.receiptCodeForPeriod ? (
                  <button
                    type="button"
                    disabled={openingReceiptCode === room.receiptCodeForPeriod}
                    onClick={() => void handleOpenReceipt(room.receiptCodeForPeriod!)}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:opacity-60"
                  >
                    <FileText className="h-4 w-4" />
                    {openingReceiptCode === room.receiptCodeForPeriod
                      ? "Membuka Kuitansi..."
                      : `Kirim / Lihat Kuitansi (${room.receiptCodeForPeriod})`}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => setPayOpen(true)}
                      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" strokeWidth={2.2} />
                      Catat Lunas ({data.monthLabel})
                    </button>

                    <button
                      type="button"
                      onClick={() => setWaOpen(true)}
                      className="glass-on-dark inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-[#f5f1ea] transition-colors hover:bg-white/15"
                    >
                      <Send className="h-4 w-4" />
                      Kirim Tagihan WA
                    </button>
                  </>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => {
                      setEditDefaultOccupancy(room.occupancyStatus);
                      setEditOpen(true);
                    }}
                    className="glass-on-dark inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold text-[#f5f1ea] transition-colors hover:bg-white/15 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Ubah Kamar
                  </button>

                  <button
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => {
                      setMoveOutNote("");
                      setMoveOutOpen(true);
                    }}
                    className="glass-on-dark-danger inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold text-[#f4b6a4] transition-colors hover:bg-[#d16240]/30 disabled:opacity-50"
                  >
                    <DoorClosed className="h-3.5 w-3.5" />
                    Pindah
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => {
                    setEditDefaultOccupancy("OCCUPIED");
                    setEditOpen(true);
                  }}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  Isi Penghuni Baru
                </button>

                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => {
                    setEditDefaultOccupancy(room.occupancyStatus);
                    setEditOpen(true);
                  }}
                  className="glass-on-dark inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-[#f5f1ea] transition-colors hover:bg-white/15 disabled:opacity-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Ubah Info Kamar
                </button>
              </>
            )}
          </div>
        </section>
      </div>

      {/* Baris Sekunder 2 Kolom: Arsip Penghuni & Riwayat Kuitansi (Tertutup bawaan) */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        {/* Arsip Penghuni Sebelumnya */}
        <section className="glass-card overflow-hidden rounded-[24px]">
          <button
            type="button"
            aria-expanded={archiveOpen}
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-bg-page/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-page text-ink-secondary">
                <History className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-ink-primary">
                  Arsip Penghuni Sebelumnya
                </p>
                <p className="text-[13px] text-ink-secondary">
                  {tenantHistories.length} catatan arsip
                </p>
              </div>
            </div>
            {archiveOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-ink-secondary" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-ink-secondary" />
            )}
          </button>

          {archiveOpen ? (
            <div className="border-t border-border-ledger">
              {tenantHistories.length === 0 ? (
                <p className="px-5 py-4 text-sm text-ink-secondary">
                  Belum ada riwayat penghuni pindah keluar dari kamar ini.
                </p>
              ) : (
                <ul className="divide-y divide-border-ledger">
                  {tenantHistories.map((item) => (
                    <li key={item.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-base font-semibold text-ink-primary">
                          {item.tenantName}
                        </p>
                        <span className="font-num text-sm font-semibold text-ink-secondary">
                          {formatRupiah(item.monthlyRent)} / bln
                        </span>
                      </div>
                      <p className="mt-0.5 text-[13px] text-ink-secondary">
                        WA: {formatWhatsappLocal(item.tenantWhatsapp)} · Masuk{" "}
                        {formatDateId(item.moveInDateIso)}
                        {item.moveOutDateIso
                          ? ` · Pindah ${formatDateId(item.moveOutDateIso)}`
                          : ""}
                      </p>
                      {item.note ? (
                        <p className="mt-1.5 rounded-xl bg-bg-page px-3 py-2 text-sm text-ink-secondary">
                          Catatan: {item.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </section>

        {/* Riwayat Kuitansi Kamar */}
        <section className="glass-card overflow-hidden rounded-[24px]">
          <button
            type="button"
            aria-expanded={receiptsOpen}
            onClick={() => setReceiptsOpen((prev) => !prev)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-bg-page/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-page text-ink-secondary">
                <ReceiptText className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-ink-primary">
                  Riwayat Kuitansi Kamar
                </p>
                <p className="text-[13px] text-ink-secondary">
                  {receipts.length} kuitansi tercatat
                </p>
              </div>
            </div>
            {receiptsOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-ink-secondary" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-ink-secondary" />
            )}
          </button>

          {receiptsOpen ? (
            <div className="border-t border-border-ledger">
              {receipts.length === 0 ? (
                <p className="px-5 py-4 text-sm text-ink-secondary">
                  Belum ada kuitansi pembayaran untuk kamar ini.
                </p>
              ) : (
                <ul className="divide-y divide-border-ledger">
                  {receipts.map((rc) => (
                    <li key={rc.id}>
                      <button
                        type="button"
                        disabled={openingReceiptCode === rc.receiptCode}
                        onClick={() => void handleOpenReceipt(rc.receiptCode)}
                        className="flex w-full flex-wrap items-center justify-between gap-2 px-5 py-4 text-left transition-colors hover:bg-bg-page/60 disabled:opacity-60"
                      >
                        <div>
                          <p className="font-num text-sm font-bold text-ink-primary">
                            {rc.receiptCode} · {formatMonthYearId(rc.billingPeriod)}
                          </p>
                          <p className="text-[13px] text-ink-secondary">
                            {rc.tenantNameSnapshot} · {formatDateId(rc.paidAtIso)}
                          </p>
                        </div>
                        <div className="text-right">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              rc.status === "PAID"
                                ? "bg-brand-forest-soft text-brand-forest"
                                : "bg-status-danger-bg text-status-danger"
                            }`}
                          >
                            {rc.status === "PAID" ? "LUNAS" : "DIBATALKAN"}
                          </span>
                          <p className="font-num mt-1 text-sm font-semibold text-ink-primary">
                            {formatRupiah(rc.amount)}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </section>
      </div>

      {/* Modal Ubah Kamar / Isi Penghuni */}
      <RoomFormModal
        open={editOpen}
        title={
          !isOccupied && editDefaultOccupancy === "OCCUPIED"
            ? `Isi Penghuni — Kamar ${room.code}`
            : `Ubah Kamar ${room.code}`
        }
        submitLabel="Simpan Perubahan"
        initialValues={{
          code: room.code,
          floorLabel: room.floorLabel,
          monthlyRent: room.monthlyRent,
          dueDay: room.dueDay,
          occupancyStatus: room.occupancyStatus,
          activeTenantName: room.activeTenantName,
          activeTenantWhatsapp: room.activeTenantWhatsapp,
        }}
        defaultOccupancy={editDefaultOccupancy}
        utilityModel={kos.utilityModel}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateRoom}
      />

      {/* ConfirmDialog Penghuni Pindah (FR-05) */}
      <ConfirmDialog
        open={moveOutOpen}
        title={`Tandai ${room.activeTenantName ?? "Penghuni"} Pindah?`}
        confirmLabel="Ya, Catat Pindah"
        cancelLabel="Batal"
        tone="danger"
        loading={moveOutLoading}
        onConfirm={handleConfirmMoveOut}
        onClose={() => setMoveOutOpen(false)}
      >
        <div className="space-y-3">
          <p className="text-sm text-ink-secondary">
            Kamar <strong>{room.code}</strong> akan menjadi <strong>Kosong</strong> dan siap
            diisi penghuni baru. Riwayat penghuni dan kuitansi lama tetap tersimpan rapi di
            arsip.
          </p>

          <Field
            label="Catatan Pindah (Opsional)"
            hint="Misal: Pindah kerja atau selesai kuliah"
          >
            {(props) => (
              <input
                {...props}
                type="text"
                maxLength={160}
                placeholder="Contoh: Pindah kerja ke luar kota"
                value={moveOutNote}
                onChange={(e) => setMoveOutNote(e.target.value)}
                className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
              />
            )}
          </Field>
        </div>
      </ConfirmDialog>

      {/* Modal Pratinjau Kirim Tagihan WA */}
      <Modal
        open={waOpen}
        title={`Kirim Tagihan WA — ${room.code}`}
        onClose={() => setWaOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={handleCopyWa}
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
                  setWaOpen(false);
                  showToast(`Membuka WhatsApp untuk Kamar ${room.code}.`, "success");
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
        <div className="rounded-2xl bg-bg-page p-4 text-sm leading-relaxed whitespace-pre-line text-ink-primary">
          {waMessage}
        </div>
      </Modal>

      {/* ConfirmDialog Catat Lunas (FR-08) */}
      <ConfirmDialog
        open={payOpen}
        title="Catat Pembayaran Lunas?"
        confirmLabel="Ya, Catat Lunas"
        cancelLabel="Batal"
        loading={payLoading}
        onConfirm={() => void handleConfirmPay()}
        onClose={() => setPayOpen(false)}
      >
        <div className="space-y-3">
          <div className="rounded-2xl bg-bg-page p-4">
            <p className="text-[15px] font-semibold text-ink-primary">
              Kamar {room.code} · {room.activeTenantName}
            </p>
            <p className="font-num mt-1 text-lg font-bold tracking-[-0.015em] text-brand-forest">
              {data.monthLabel} · {formatRupiah(room.monthlyRent)}
            </p>
          </div>
          <p className="text-sm text-ink-secondary">
            Nomor kuitansi PDF resmi dan catatan kas masuk akan langsung diterbitkan di
            Buku Kas Kos.
          </p>
        </div>
      </ConfirmDialog>

      {/* Modal Rincian & Kirim Kuitansi PDF */}
      <ReceiptActionModal
        receipt={activeReceipt}
        justRecorded={receiptJustRecorded}
        canVoid={!isReadOnly}
        onRequestVoid={handleRequestVoidReceipt}
        onClose={() => setActiveReceipt(null)}
      />

      {/* ConfirmDialog Batalkan Kuitansi Salah Catat (FR-12) */}
      <ConfirmDialog
        open={Boolean(voidTarget)}
        title="Batalkan Catatan Pembayaran?"
        confirmLabel="Ya, Batalkan Catatan"
        cancelLabel="Kembali"
        tone="danger"
        loading={voidLoading}
        onConfirm={() => void handleConfirmVoidReceipt()}
        onClose={() => setVoidTarget(null)}
      >
        {voidTarget ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-status-danger-bg p-4 ring-1 ring-status-danger-border">
              <p className="font-num text-sm font-bold text-status-danger">
                {voidTarget.receiptCode} · {voidTarget.monthLabel}
              </p>
              <p className="mt-0.5 text-[15px] font-semibold text-ink-primary">
                Kamar {voidTarget.roomCode} · {voidTarget.tenantName}
              </p>
              <p className="font-num mt-1 text-base font-bold text-ink-primary">
                {formatRupiah(voidTarget.amount)}
              </p>
            </div>

            <p className="text-sm text-ink-secondary">
              Catatan lama tetap tersimpan di Buku Kas Kos. Sistem akan membuat catatan
              koreksi pembalik, menandai kuitansi <strong>DIBATALKAN</strong>, dan
              mengembalikan status kamar ke belum lunas.
            </p>

            <Field
              label="Alasan Pembatalan"
              hint="Contoh: Salah pilih kamar atau nominal transfer belum masuk"
              error={voidReasonError}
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
                    if (voidReasonError) setVoidReasonError(undefined);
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
