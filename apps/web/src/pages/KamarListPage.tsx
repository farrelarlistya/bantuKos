import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatRupiah,
  type DashboardRoomItem,
  type RoomListResponse,
} from "@bantukos/shared";
import {
  ChevronRight,
  DoorOpen,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  EmptyState,
  RoomCardSkeleton,
  SkeletonBlock,
  useToast,
} from "../components/ui";
import { ReadOnlyBanner } from "../components/ReadOnlyBanner";
import { RoomFormModal } from "../components/RoomFormModal";
import { useAuth } from "../context/AuthContext";
import { createRoom, fetchRooms } from "../lib/api";

const FILTER_OPTIONS = [
  { id: "ALL", label: "Semua" },
  { id: "OVERDUE", label: "Jatuh Tempo" },
  { id: "DUE_SOON", label: "Segera" },
  { id: "PAID", label: "Lunas" },
  { id: "VACANT", label: "Kosong" },
] as const;

type FilterId = (typeof FILTER_OPTIONS)[number]["id"];

export interface KamarListPageProps {
  onRoomsChanged?: () => void;
}

export function KamarListPage({ onRoomsChanged }: KamarListPageProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<RoomListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterId>("ALL");
  const [addModalOpen, setAddModalOpen] = useState(false);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRooms({
        q: searchQuery,
        status: statusFilter,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar kamar."
      );
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    document.title = "Daftar Kamar — BantuKos";
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRooms();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadRooms]);

  const handleCreateRoom = async (values: Parameters<typeof createRoom>[0]) => {
    await createRoom(values);
    setAddModalOpen(false);
    showToast(`Kamar ${values.code.toUpperCase()} berhasil ditambahkan.`, "success");
    await loadRooms();
    onRoomsChanged?.();
  };

  const rooms = data?.rooms ?? [];
  const occupiedCount = rooms.filter((r) => r.occupancyStatus === "OCCUPIED").length;
  const vacantCount = rooms.filter((r) => r.occupancyStatus === "VACANT").length;
  const isFiltered = Boolean(searchQuery.trim()) || statusFilter !== "ALL";

  return (
    <div className="space-y-4 md:space-y-5">
      {/* One UI 8 Viewing Area Header */}
      <header className="flex flex-col items-center justify-between gap-3 px-2 pt-4 pb-1 text-center md:flex-row md:px-1 md:pt-1 md:text-left">
        <div>
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
            Daftar Kamar
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-secondary">
            {data
              ? `${rooms.length} kamar tampil · ${occupiedCount} terisi · ${vacantCount} kosong`
              : "Kelola kamar dan penghuni aktif"}
          </p>
        </div>

        <button
          type="button"
          disabled={data?.isReadOnly}
          onClick={() => setAddModalOpen(true)}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white shadow-card transition-colors hover:bg-brand-forest-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} />
          Tambah Kamar
        </button>
      </header>

      {data?.isReadOnly ? <ReadOnlyBanner /> : null}

      {/* Bilah Pencarian & Filter Chip Satu Baris */}
      <section aria-label="Pencarian dan saringan kamar" className="space-y-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-secondary"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode kamar, nama penghuni, atau lantai..."
            aria-label="Cari kamar"
            className="glass-pill min-h-12 w-full rounded-full pr-11 pl-11 text-base text-ink-primary placeholder:text-ink-secondary/75"
          />
          {searchQuery ? (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-1 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-secondary hover:bg-bg-page hover:text-ink-primary"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="-mx-3.5 px-3.5 sm:mx-0 sm:px-0">
          <div
            role="group"
            aria-label="Saring status kamar"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto px-0.5 py-1.5 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-brand-forest text-white shadow-card"
                      : "glass-pill text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Daftar Kamar */}
      {loading ? (
        <div className="space-y-2">
          <SkeletonBlock className="ml-3 h-4 w-28" />
          <div className="divide-y divide-border-ledger overflow-hidden rounded-[26px] bg-bg-card shadow-card">
            <RoomCardSkeleton />
            <RoomCardSkeleton />
            <RoomCardSkeleton />
          </div>
        </div>
      ) : error ? (
        <EmptyState
          icon={<RefreshCw className="h-5 w-5" />}
          title={error}
          actionLabel="Coba Muat Ulang"
          onAction={() => void loadRooms()}
        />
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={<DoorOpen className="h-6 w-6" />}
          title={
            isFiltered
              ? "Tidak ada kamar yang cocok dengan pencarian atau saringan."
              : "Belum ada kamar tercatat di kos Anda."
          }
          actionLabel={isFiltered ? "Reset Pencarian" : "Tambah Kamar Pertama"}
          onAction={() => {
            if (isFiltered) {
              setSearchQuery("");
              setStatusFilter("ALL");
            } else {
              setAddModalOpen(true);
            }
          }}
        />
      ) : (
        <section aria-label="Hasil daftar kamar" className="glass-card overflow-hidden rounded-[26px]">
          {rooms.map((room, index) => (
            <div key={room.id}>
              {index > 0 ? (
                <div
                  aria-hidden="true"
                  className="mr-4 ml-[72px] h-px bg-border-ledger md:mr-5 md:ml-[76px]"
                />
              ) : null}
              <RoomListRow
                room={room}
                onSelect={() => navigate(`/kamar/${room.id}`)}
              />
            </div>
          ))}
        </section>
      )}

      <RoomFormModal
        open={addModalOpen}
        title="Tambah Kamar Baru"
        submitLabel="Simpan Kamar"
        utilityModel={user?.kos?.utilityModel}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleCreateRoom}
      />
    </div>
  );
}

function getBadgeClasses(room: DashboardRoomItem): {
  circle: string;
  pill: string;
} {
  switch (room.dueStatus) {
    case "OVERDUE":
      return {
        circle: "room-badge-overdue",
        pill: "bg-status-danger-bg/95 text-status-danger ring-1 ring-status-danger-border",
      };
    case "DUE_SOON":
      return {
        circle: "room-badge-due-soon",
        pill: "bg-status-warning-bg/95 text-status-warning ring-1 ring-status-warning-border",
      };
    case "PAID":
      return {
        circle: "room-badge-paid",
        pill: "bg-brand-forest-soft/95 text-brand-forest ring-1 ring-brand-forest-border",
      };
    case "VACANT":
      return {
        circle: "room-badge-vacant",
        pill: "bg-white/80 text-ink-secondary ring-1 ring-border-strong/75",
      };
    default:
      return {
        circle: "room-badge-scheduled",
        pill: "bg-white/85 text-ink-primary ring-1 ring-border-strong/80",
      };
  }
}

function RoomListRow({
  room,
  onSelect,
}: {
  room: DashboardRoomItem;
  onSelect: () => void;
}) {
  const tone = getBadgeClasses(room);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-bg-page/60 md:px-5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <span
          className={`font-num flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tracking-[0.02em] ${tone.circle}`}
        >
          {room.code}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-base font-semibold tracking-[-0.01em] text-ink-primary">
              {room.activeTenantName ?? "Kamar Kosong"}
            </p>
          </div>
          <p className="truncate text-[13px] font-medium text-ink-secondary">
            {room.dueDetailText} · {room.floorLabel}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="text-right">
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone.pill}`}
          >
            {room.dueLabel}
          </span>
          <p className="font-num mt-1 text-[15px] font-semibold tracking-[-0.01em] text-ink-primary">
            {formatRupiah(room.monthlyRent)}
          </p>
        </div>
        <ChevronRight
          aria-hidden="true"
          className="h-5 w-5 shrink-0 text-ink-secondary/75"
        />
      </div>
    </button>
  );
}
