import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatDateId,
  formatRupiah,
  formatWhatsappLocal,
  PinSchema,
  SUBSCRIPTION_PLANS,
  type AdminOwnerItem,
  type AdminOwnersResponse,
  type PlanCode,
} from "@bantukos/shared";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Wrench,
  X,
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
import { useAuth } from "../context/AuthContext";
import {
  adminExtendOwnerSubscription,
  adminResetOwnerPin,
  ApiError,
  fetchAdminOwners,
} from "../lib/api";

const STATUS_FILTERS = [
  { id: "ALL", label: "Semua" },
  { id: "ACTIVE", label: "Aktif" },
  { id: "EXPIRING_SOON", label: "Hampir Habis" },
  { id: "EXPIRED", label: "Berakhir" },
] as const;

type StatusFilterId = (typeof STATUS_FILTERS)[number]["id"];

export function AdminPage() {
  const navigate = useNavigate();
  const { user, demoMode, logout } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<AdminOwnersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilterId>("ALL");

  // Modal Reset PIN 6 Angka (FR-14)
  const [resetTarget, setResetTarget] = useState<AdminOwnerItem | null>(null);
  const [newPin, setNewPin] = useState("");
  const [pinError, setPinError] = useState<string | undefined>(undefined);
  const [resetLoading, setResetLoading] = useState(false);

  // Modal Tambah Masa Aktif Manual (FR-14, Opsi A)
  const [extendTarget, setExtendTarget] = useState<AdminOwnerItem | null>(null);
  const [extendPlan, setExtendPlan] = useState<PlanCode>("monthly");
  const [extendNote, setExtendNote] = useState("");
  const [extendLoading, setExtendLoading] = useState(false);

  // Dialog Keluar
  const [logoutOpen, setLogoutOpen] = useState(false);

  const loadOwners = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminOwners({
          q: searchQuery,
          status: statusFilter,
        });
        setData(res);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar akun pemilik kos."
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [searchQuery, statusFilter]
  );

  useEffect(() => {
    document.title = "Panel Admin — BantuKos";
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOwners();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadOwners]);

  const handleOpenResetPin = (owner: AdminOwnerItem) => {
    setResetTarget(owner);
    setNewPin("");
    setPinError(undefined);
  };

  const handleConfirmResetPin = async (event: FormEvent) => {
    event.preventDefault();
    if (!resetTarget) return;

    const validated = PinSchema.safeParse(newPin);
    if (!validated.success) {
      setPinError(validated.error.issues[0]?.message ?? "PIN harus tepat 6 angka.");
      return;
    }

    setResetLoading(true);
    try {
      const res = await adminResetOwnerPin(resetTarget.id, validated.data);
      setResetTarget(null);
      setNewPin("");
      setPinError(undefined);
      showToast(res.message, "success");
      await loadOwners(true);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal mengatur ulang PIN 6 angka.",
        "warning"
      );
    } finally {
      setResetLoading(false);
    }
  };

  const handleOpenExtend = (owner: AdminOwnerItem) => {
    setExtendTarget(owner);
    setExtendPlan("monthly");
    setExtendNote("");
  };

  const handleConfirmExtend = async () => {
    if (!extendTarget) return;
    setExtendLoading(true);
    try {
      const res = await adminExtendOwnerSubscription(
        extendTarget.id,
        extendPlan,
        extendNote
      );
      setExtendTarget(null);
      setExtendNote("");
      showToast(res.message, "success");
      await loadOwners(true);
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal menambahkan masa aktif akun.",
        "warning"
      );
    } finally {
      setExtendLoading(false);
    }
  };

  const handleLogout = async () => {
    setLogoutOpen(false);
    await logout();
    showToast("Anda sudah keluar dari akun Admin.", "info");
    navigate("/masuk", { replace: true });
  };

  const owners = data?.owners ?? [];
  const summary = data?.summary;
  const isFiltered = Boolean(searchQuery.trim()) || statusFilter !== "ALL";

  return (
    <div className="min-h-dvh px-4 py-6 text-ink-primary md:px-6 md:py-8">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Baris Utilitas Atas */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-6 w-auto object-contain"
          />

          <div className="flex items-center gap-2">
            {data?.serverDateIso ? (
              <span className="glass-pill hidden rounded-full px-3.5 py-2 text-xs font-semibold text-ink-secondary sm:inline-flex">
                {formatDateId(data.serverDateIso)}
              </span>
            ) : null}

            {demoMode ? (
              <button
                type="button"
                onClick={() => navigate("/dev")}
                className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-status-warning hover:bg-bg-card"
              >
                <Wrench className="h-4 w-4" />
                Demo
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="glass-pill inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-status-danger hover:bg-status-danger-bg"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </header>

        {/* Judul Utama */}
        <div className="px-1 pt-1">
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
            Panel Admin BantuKos
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-secondary">
            {user?.name} · {user ? formatWhatsappLocal(user.whatsapp) : ""}
          </p>
        </div>

        {/* 3 Ubin Ringkasan Akun Pemilik */}
        {summary ? (
          <section
            aria-label="Ringkasan akun pemilik kos"
            className="grid grid-cols-3 gap-2.5 md:gap-3.5"
          >
            <div className="glass-card rounded-[24px] p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-bg-page text-ink-primary sm:inline-flex">
                  <Users className="h-4 w-4" />
                </span>
                <span className="font-num text-[28px] font-bold leading-none text-ink-primary md:text-[32px]">
                  {summary.totalOwners}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-bold text-ink-secondary sm:text-sm">
                Total Pemilik
              </p>
            </div>

            <div className="glass-card rounded-[24px] p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest sm:inline-flex">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <span className="font-num text-[28px] font-bold leading-none text-brand-forest md:text-[32px]">
                  {summary.activeOwners + summary.expiringSoonOwners}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-bold text-ink-secondary sm:text-sm">
                Paket Aktif
              </p>
            </div>

            <div className="glass-card rounded-[24px] p-4 md:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-status-danger-bg text-status-danger sm:inline-flex">
                  <AlertCircle className="h-4 w-4" />
                </span>
                <span className="font-num text-[28px] font-bold leading-none text-status-danger md:text-[32px]">
                  {summary.expiredOwners}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-bold text-ink-secondary sm:text-sm">
                Paket Berakhir
              </p>
            </div>
          </section>
        ) : null}

        {/* Pencarian & Filter Status */}
        <section aria-label="Pencarian akun pemilik" className="space-y-3">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-secondary"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pemilik, Nomor WA, email, atau nama kos..."
              aria-label="Cari akun pemilik kos"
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

          <div
            role="group"
            aria-label="Saring status masa paket"
            className="flex flex-wrap items-center gap-2"
          >
            {STATUS_FILTERS.map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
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
        </section>

        {/* Daftar Akun Pemilik Kos */}
        {loading ? (
          <div aria-busy="true" aria-label="Memuat akun pemilik" className="space-y-3">
            <SkeletonBlock className="ml-3 h-4 w-36" />
            <div className="divide-y divide-border-ledger overflow-hidden rounded-[26px] bg-bg-card shadow-card">
              <RoomCardSkeleton />
              <RoomCardSkeleton />
            </div>
          </div>
        ) : error ? (
          <EmptyState
            icon={<RefreshCw className="h-5 w-5" />}
            title={error}
            actionLabel="Coba Muat Ulang"
            onAction={() => void loadOwners()}
          />
        ) : owners.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={
              isFiltered
                ? "Tidak ada akun pemilik yang cocok dengan pencarian atau saringan."
                : "Belum ada akun pemilik kos terdaftar."
            }
            actionLabel={isFiltered ? "Reset Pencarian" : "Muat Ulang"}
            onAction={() => {
              if (isFiltered) {
                setSearchQuery("");
                setStatusFilter("ALL");
              } else {
                void loadOwners();
              }
            }}
          />
        ) : (
          <section aria-labelledby="heading-daftar-pemilik" className="space-y-2">
            <div className="flex items-center justify-between px-3">
              <h2
                id="heading-daftar-pemilik"
                className="text-[13px] font-bold tracking-[0.025em] text-ink-secondary"
              >
                Daftar Pemilik Kos
              </h2>
              <span className="font-num text-[13px] font-semibold text-ink-secondary">
                {owners.length} akun
              </span>
            </div>

            <div className="glass-card overflow-hidden rounded-[26px]">
              {owners.map((owner, index) => {
                const isExpired = owner.subscriptionState === "EXPIRED";
                const isSoon = owner.subscriptionState === "EXPIRING_SOON";
                return (
                  <div key={owner.id}>
                    {index > 0 ? (
                      <div
                        aria-hidden="true"
                        className="mx-5 h-px bg-border-ledger"
                      />
                    ) : null}

                    <article className="flex flex-col gap-3.5 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-5">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-ink-primary">
                            {owner.name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isExpired
                                ? "bg-status-danger-bg text-status-danger ring-1 ring-status-danger-border"
                                : isSoon
                                  ? "bg-status-warning-bg text-status-warning ring-1 ring-status-warning-border"
                                  : "bg-brand-forest-soft text-brand-forest ring-1 ring-brand-forest-border"
                            }`}
                          >
                            {isExpired
                              ? "Masa Paket Berakhir"
                              : isSoon
                                ? `Hampir Habis (${owner.daysRemaining} hr)`
                                : "Aktif"}
                          </span>
                          {!owner.hasPin ? (
                            <span className="rounded-full bg-bg-page px-2.5 py-0.5 text-xs font-semibold text-ink-secondary">
                              PIN belum diatur
                            </span>
                          ) : null}
                        </div>

                        <p className="text-sm font-medium text-ink-primary">
                          {owner.kosName
                            ? `${owner.kosName} · ${owner.roomsCount} kamar`
                            : "Profil kos belum diisi"}
                        </p>

                        <p className="text-[13px] text-ink-secondary">
                          <span className="font-num font-semibold">
                            {formatWhatsappLocal(owner.whatsapp)}
                          </span>{" "}
                          · {owner.email}
                        </p>

                        <p className="text-[13px] font-medium text-ink-secondary">
                          {isExpired
                            ? `Berakhir ${formatDateId(owner.activeUntilIso)}`
                            : `Aktif sampai ${formatDateId(owner.activeUntilIso)} (${owner.daysRemaining} hari lagi)`}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0 md:items-center">
                        <button
                          type="button"
                          onClick={() => handleOpenResetPin(owner)}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-surface"
                        >
                          <KeyRound className="h-4 w-4 text-brand-forest" />
                          Reset PIN
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenExtend(owner)}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand-forest px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover"
                        >
                          <Sparkles className="h-4 w-4" />
                          Tambah Masa Aktif
                        </button>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Modal Reset PIN Pemilik (FR-14) */}
      <Modal
        open={Boolean(resetTarget)}
        title={resetTarget ? `Reset PIN — ${resetTarget.name}` : "Reset PIN 6 Angka"}
        onClose={() => setResetTarget(null)}
        footer={
          <>
            <button
              type="button"
              disabled={resetLoading}
              onClick={() => setResetTarget(null)}
              className="min-h-11 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              form="admin-reset-pin-form"
              disabled={resetLoading}
              className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              {resetLoading ? "Menyimpan..." : "Simpan PIN Baru"}
            </button>
          </>
        }
      >
        {resetTarget ? (
          <form
            id="admin-reset-pin-form"
            onSubmit={(e) => void handleConfirmResetPin(e)}
            className="space-y-4"
          >
            <div className="rounded-2xl bg-bg-page p-3.5 text-sm">
              <p className="font-semibold text-ink-primary">{resetTarget.name}</p>
              <p className="font-num text-ink-secondary">
                WA: {formatWhatsappLocal(resetTarget.whatsapp)}
              </p>
            </div>

            <Field
              label="PIN Baru (6 Angka)"
              hint="Sampaikan PIN sementara ini ke pemilik kos lewat WhatsApp"
              error={pinError}
            >
              {(props) => (
                <input
                  {...props}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="Contoh: 654321"
                  value={newPin}
                  onChange={(e) => {
                    setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (pinError) setPinError(undefined);
                  }}
                  className="font-num min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-lg font-bold tracking-[0.25em] text-ink-primary placeholder:text-sm placeholder:font-normal placeholder:tracking-normal"
                />
              )}
            </Field>

            {demoMode ? (
              <button
                type="button"
                onClick={() => {
                  setNewPin("654321");
                  setPinError(undefined);
                }}
                className="min-h-11 rounded-full bg-bg-page px-4 text-xs font-semibold text-ink-secondary hover:bg-bg-surface hover:text-ink-primary"
              >
                Isi Cepat PIN Uji: 654321
              </button>
            ) : null}
          </form>
        ) : null}
      </Modal>

      {/* Modal Tambah Masa Aktif Manual oleh Admin (FR-14, Opsi A) */}
      <Modal
        open={Boolean(extendTarget)}
        title={
          extendTarget ? `Tambah Masa Aktif — ${extendTarget.name}` : "Tambah Masa Aktif"
        }
        onClose={() => setExtendTarget(null)}
        footer={
          <>
            <button
              type="button"
              disabled={extendLoading}
              onClick={() => setExtendTarget(null)}
              className="min-h-11 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={extendLoading}
              onClick={() => void handleConfirmExtend()}
              className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              {extendLoading
                ? "Menyimpan..."
                : `Tambah +${SUBSCRIPTION_PLANS[extendPlan].durationDays} Hari`}
            </button>
          </>
        }
      >
        {extendTarget ? (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-bg-page p-3.5 text-sm">
              <p className="font-semibold text-ink-primary">
                {extendTarget.kosName || extendTarget.name}
              </p>
              <p className="text-xs text-ink-secondary">
                {extendTarget.subscriptionState === "EXPIRED"
                  ? `Berakhir ${formatDateId(extendTarget.activeUntilIso)} · Dihitung mulai hari ini`
                  : `Aktif sampai ${formatDateId(extendTarget.activeUntilIso)} (${extendTarget.daysRemaining} hari lagi)`}
              </p>
            </div>

            <div role="radiogroup" aria-label="Pilih tambahan durasi" className="space-y-2">
              {(["monthly", "semiannual", "annual"] as PlanCode[]).map((code) => {
                const spec = SUBSCRIPTION_PLANS[code];
                const active = extendPlan === code;
                return (
                  <button
                    key={code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setExtendPlan(code)}
                    className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${
                      active
                        ? "bg-brand-forest-soft ring-2 ring-brand-forest"
                        : "border border-border-strong bg-bg-card hover:bg-bg-page"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-ink-primary">
                        +{spec.durationDays} Hari ({spec.label.replace("Paket ", "")})
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Akses penuh seluruh fitur BantuKos
                      </p>
                    </div>
                    <p className="font-num text-sm font-bold text-brand-forest">
                      {formatRupiah(spec.priceRupiah)}
                    </p>
                  </button>
                );
              })}
            </div>

            <Field
              label="Catatan Admin (Opsional)"
              hint="Misal: Transfer manual BCA atau kompensasi gangguan"
            >
              {(props) => (
                <input
                  {...props}
                  type="text"
                  maxLength={120}
                  placeholder="Contoh: Transfer manual BCA"
                  value={extendNote}
                  onChange={(e) => setExtendNote(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                />
              )}
            </Field>
          </div>
        ) : null}
      </Modal>

      {/* ConfirmDialog Keluar */}
      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun Admin?"
        confirmLabel="Ya, Keluar"
        tone="danger"
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      >
        <p className="text-sm text-ink-secondary">
          Anda perlu masuk kembali menggunakan Nomor WhatsApp dan PIN 6 angka.
        </p>
      </ConfirmDialog>
    </div>
  );
}
