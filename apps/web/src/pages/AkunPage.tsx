import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatDateId,
  formatRupiah,
  formatWhatsappLocal,
  hasBonusAccess,
  SUBSCRIPTION_PLANS,
  type PlanCode,
  type SubscriptionStatusResponse,
} from "@bantukos/shared";
import {
  ArrowRight,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  History,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  ConfirmDialog,
  Field,
  Modal,
  PinInput,
  useToast,
} from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { usePwaInstall } from "../lib/usePwaInstall";
import {
  ApiError,
  changePin,
  fetchSubscriptionStatus,
  renewSubscription,
  updateKosProfile,
} from "../lib/api";

export interface AkunPageProps {
  onProfileUpdated?: () => void;
}

export function AkunPage({ onProfileUpdated }: AkunPageProps) {
  const navigate = useNavigate();
  const { user, demoMode, features, refreshSession, logout } = useAuth();
  const { showToast } = useToast();
  const pwaInstall = usePwaInstall();

  // Modal panduan pasang aplikasi di layar utama HP
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  // Status & Riwayat Paket Langganan (FR-13)
  const [subInfo, setSubInfo] = useState<SubscriptionStatusResponse | null>(null);
  const [renewOpen, setRenewOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>(user?.plan ?? "annual");
  const [renewing, setRenewing] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);

  // Form Profil Kos (FR-03)
  const [kosName, setKosName] = useState(user?.kos?.name ?? "");
  const [kosAddress, setKosAddress] = useState(user?.kos?.address ?? "");
  const [utilityModel, setUtilityModel] = useState<"TOKEN_MANDIRI" | "MASUK_SEWA">(
    user?.kos?.utilityModel ?? "TOKEN_MANDIRI"
  );
  const [ownerName, setOwnerName] = useState(user?.name ?? "");
  const [savingKos, setSavingKos] = useState(false);
  const [kosFieldErrors, setKosFieldErrors] = useState<Record<string, string>>({});
  const [kosFormError, setKosFormError] = useState<string | null>(null);

  // Modal Ubah PIN 6 Angka
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [pinErrors, setPinErrors] = useState<Record<string, string>>({});
  const [pinFormError, setPinFormError] = useState<string | null>(null);
  const [savingPin, setSavingPin] = useState(false);

  // ConfirmDialog Keluar
  const [logoutOpen, setLogoutOpen] = useState(false);

  const loadSubscription = useCallback(async () => {
    try {
      const res = await fetchSubscriptionStatus();
      setSubInfo(res);
    } catch {
      // Tetap tampilkan ringkasan dari sesi aktif
    }
  }, []);

  useEffect(() => {
    document.title = "Akun & Profil Kos — BantuKos";
    void loadSubscription();
  }, [loadSubscription]);

  useEffect(() => {
    if (!user) return;
    setKosName(user.kos?.name ?? "");
    setKosAddress(user.kos?.address ?? "");
    setUtilityModel(user.kos?.utilityModel ?? "TOKEN_MANDIRI");
    setOwnerName(user.name);
    setSelectedPlan(user.plan);
  }, [user]);

  if (!user) return null;

  const isExpired = user.subscriptionState === "EXPIRED";
  const isExpiringSoon = user.subscriptionState === "EXPIRING_SOON";
  const orders = subInfo?.orders ?? [];

  const handleRenewPlan = async () => {
    setRenewing(true);
    try {
      const res = await renewSubscription(selectedPlan);
      setRenewOpen(false);
      await Promise.all([refreshSession(), loadSubscription()]);
      onProfileUpdated?.();
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal memproses perpanjangan paket.",
        "warning"
      );
    } finally {
      setRenewing(false);
    }
  };

  const handleSaveKos = async (event: FormEvent) => {
    event.preventDefault();
    setKosFieldErrors({});
    setKosFormError(null);
    setSavingKos(true);

    try {
      await updateKosProfile({
        name: kosName,
        address: kosAddress,
        utilityModel,
        ownerName,
      });
      await refreshSession();
      onProfileUpdated?.();
      showToast("Profil kos berhasil disimpan.", "success");
    } catch (err) {
      if (err instanceof ApiError) {
        setKosFormError(err.message);
        if (err.fieldErrors) setKosFieldErrors(err.fieldErrors);
      } else {
        setKosFormError("Gagal menyimpan profil kos. Silakan coba lagi.");
      }
    } finally {
      setSavingKos(false);
    }
  };

  const handleChangePin = async (event: FormEvent) => {
    event.preventDefault();
    setPinErrors({});
    setPinFormError(null);

    if (!/^\d{6}$/.test(currentPin)) {
      setPinErrors({ currentPin: "Masukkan 6 angka PIN saat ini." });
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setPinErrors({ newPin: "PIN baru harus tepat 6 angka." });
      return;
    }
    if (newPin !== confirmNewPin) {
      setPinErrors({ confirmNewPin: "Konfirmasi PIN baru belum sama." });
      return;
    }

    setSavingPin(true);
    try {
      const res = await changePin({ currentPin, newPin });
      setPinModalOpen(false);
      setCurrentPin("");
      setNewPin("");
      setConfirmNewPin("");
      showToast(res.message, "success");
    } catch (err) {
      if (err instanceof ApiError) {
        setPinFormError(err.message);
        if (err.fieldErrors) setPinErrors(err.fieldErrors);
      } else {
        setPinFormError("Gagal memperbarui PIN. Coba lagi.");
      }
    } finally {
      setSavingPin(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutOpen(false);
    await logout();
    showToast("Anda sudah keluar dari akun.", "info");
    navigate("/masuk", { replace: true });
  };

  const handleInstallAppClick = async () => {
    if (pwaInstall.isStandalone) {
      showToast("BantuKos sudah berjalan sebagai aplikasi di layar utama.", "info");
      return;
    }
    if (pwaInstall.canPrompt) {
      const outcome = await pwaInstall.promptInstall();
      if (outcome === "accepted") {
        showToast("BantuKos sedang dipasang ke layar utama HP Anda.", "success");
      }
      return;
    }
    setInstallGuideOpen(true);
  };

  return (
    <div className="space-y-4 md:space-y-5">
      {/* One UI 8 Viewing Area */}
      <header className="px-2 pt-4 pb-1 text-center md:px-1 md:pt-1 md:text-left">
        <h1 className="font-display text-[32px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
          Akun &amp; Profil Kos
        </h1>
        <p className="mt-1 text-sm font-medium text-ink-secondary">
          {formatWhatsappLocal(user.whatsapp)} · {user.email}
        </p>
      </header>

      {/* Kartu Status Paket & Tombol Perpanjang (FR-13, Opsi A) */}
      <section className="bg-hero-ledger space-y-4 rounded-[26px] p-5 text-ink-on-dark shadow-hero md:p-6">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-[0.015em] text-[#c8c0b4]">
              Status Langganan
            </p>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold ${
                isExpired
                  ? "glass-on-dark-danger text-[#f4b6a4]"
                  : isExpiringSoon
                    ? "glass-on-dark text-[#f3d19c]"
                    : "glass-on-dark text-[#8cd1b5]"
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {isExpired ? "Berakhir" : isExpiringSoon ? "Hampir Habis" : "Aktif"}
            </span>
          </div>

          {isExpired ? (
            <>
              <p className="font-display text-2xl font-bold leading-snug text-accent-champagne">
                Masa Paket Berakhir
              </p>
              <p className="text-sm text-[#e8e3da]">
                Berakhir {formatDateId(user.activeUntilIso)} · Data tetap bisa dibaca
              </p>
            </>
          ) : (
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-snug">
              <span className="font-display text-2xl font-bold text-accent-champagne">
                Aktif sampai {formatDateId(user.activeUntilIso)}
              </span>
              <span className="text-sm font-medium text-[#e8e3da]">
                ({user.daysRemaining} hari lagi)
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              setSelectedPlan(user.plan);
              setRenewOpen(true);
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover"
          >
            <Sparkles className="h-4 w-4" />
            Perpanjang Masa Aktif
          </button>

          {isExpired ? (
            <span className="text-xs font-medium text-[#f4b6a4]">
              Perpanjang sekarang untuk membuka kembali pencatatan kamar dan buku kas.
            </span>
          ) : null}
        </div>
      </section>

      {/* Riwayat Perpanjangan Paket (Tertutup bawaan sesuai standar-ui.md) */}
      {orders.length > 0 ? (
        <section className="glass-card overflow-hidden rounded-[24px]">
          <button
            type="button"
            aria-expanded={ordersOpen}
            onClick={() => setOrdersOpen((prev) => !prev)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-bg-page/50"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg-page text-ink-secondary">
                <History className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[15px] font-bold text-ink-primary">
                  Riwayat Perpanjangan Paket
                </p>
                <p className="text-[13px] text-ink-secondary">
                  {orders.length} transaksi tercatat
                </p>
              </div>
            </div>
            {ordersOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-ink-secondary" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-ink-secondary" />
            )}
          </button>

          {ordersOpen ? (
            <ul className="divide-y divide-border-ledger border-t border-border-ledger">
              {orders.map((order) => {
                const spec = SUBSCRIPTION_PLANS[order.plan];
                return (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-start justify-between gap-2 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-primary">
                        +{spec.durationDays} Hari ({spec.label})
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {formatDateId(order.paidAtIso ?? order.createdAtIso)}
                        {order.provider === "SIMULATION"
                          ? " · Pembayaran Simulasi"
                          : order.provider === "ADMIN_MANUAL"
                            ? " · Tambahan Admin BantuKos"
                            : " · Pembayaran Resmi"}
                      </p>
                      {order.note ? (
                        <p className="mt-1 text-xs font-medium text-ink-primary">
                          Catatan: {order.note}
                        </p>
                      ) : null}
                    </div>
                    <p className="font-num shrink-0 text-sm font-bold text-brand-forest">
                      {formatRupiah(order.amount)}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}

      {/* Kartu 3 Panduan Bonus Pemilik Kos (Paket 6 Bulan & 1 Tahun — aktif via feature flag) */}
      {features.bonuses ? (
        <section className="glass-card rounded-[26px] p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  hasBonusAccess(user.plan)
                    ? "bg-brand-forest-soft text-brand-forest"
                    : "bg-status-warning-bg text-status-warning"
                }`}
              >
                {hasBonusAccess(user.plan) ? (
                  <BookOpenText className="h-5 w-5" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </span>
              <div>
                <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-ink-primary">
                  3 Panduan Bonus Pemilik Kos
                </h2>
                <p className="mt-0.5 text-sm text-ink-secondary">
                  {hasBonusAccess(user.plan)
                    ? "Sesuaikan isi formulir, tata tertib, dan panduan sesuai aturan kos Anda."
                    : "Terbuka otomatis untuk Paket 6 Bulan dan Paket 1 Tahun."}
                </p>
              </div>
            </div>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                hasBonusAccess(user.plan)
                  ? "bg-brand-forest-soft text-brand-forest ring-1 ring-brand-forest-border"
                  : "bg-status-warning-bg text-status-warning ring-1 ring-status-warning-border"
              }`}
            >
              {hasBonusAccess(user.plan) ? "Terbuka" : "Paket 6 Bln / 1 Thn"}
            </span>
          </div>

          <div className="mt-4">
            {hasBonusAccess(user.plan) ? (
              <button
                type="button"
                onClick={() => navigate("/panduan")}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover"
              >
                <span>Buka &amp; Sesuaikan Panduan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan("semiannual");
                  setRenewOpen(true);
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary transition-colors hover:bg-bg-surface"
              >
                <Sparkles className="h-4 w-4 text-status-warning" />
                <span>Upgrade untuk Membuka</span>
              </button>
            )}
          </div>
        </section>
      ) : null}

      {/* Formulir Profil Kos (FR-03) */}
      <section className="glass-card rounded-[26px] p-5 md:p-6">
        <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-ink-primary">
          Profil Kos (Tampil di Beranda &amp; Kuitansi)
        </h2>

        <form onSubmit={handleSaveKos} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Nama Kos" error={kosFieldErrors.name}>
              {(props) => (
                <input
                  {...props}
                  type="text"
                  required
                  disabled={user.isReadOnly}
                  placeholder="Contoh: Kos Melati Jaya"
                  value={kosName}
                  onChange={(e) => setKosName(e.target.value)}
                  className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
                />
              )}
            </Field>

            <Field
              label="Nama Pemilik di Kuitansi"
              error={kosFieldErrors.ownerName}
            >
              {(props) => (
                <input
                  {...props}
                  type="text"
                  required
                  disabled={user.isReadOnly}
                  placeholder="Contoh: Ibu Ratna"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
                />
              )}
            </Field>
          </div>

          <Field
            label="Alamat Singkat Kos"
            hint="Dicetak di bagian kepala kuitansi PDF"
            error={kosFieldErrors.address}
          >
            {(props) => (
              <input
                {...props}
                type="text"
                disabled={user.isReadOnly}
                placeholder="Contoh: Jl. Melati No. 14, Sleman, Yogyakarta"
                value={kosAddress}
                onChange={(e) => setKosAddress(e.target.value)}
                className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary disabled:opacity-60"
              />
            )}
          </Field>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ink-primary">
              Model Listrik Kamar
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  { value: "TOKEN_MANDIRI", label: "Token Mandiri (Isi Sendiri)" },
                  { value: "MASUK_SEWA", label: "Listrik Masuk Harga Sewa" },
                ] as const
              ).map((opt) => {
                const active = utilityModel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={user.isReadOnly}
                    onClick={() => setUtilityModel(opt.value)}
                    className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
                      active
                        ? "bg-brand-forest text-white"
                        : "bg-bg-page text-ink-secondary hover:bg-bg-surface hover:text-ink-primary"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {kosFormError ? (
            <div
              role="alert"
              className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-medium text-status-danger"
            >
              {kosFormError}
            </div>
          ) : null}

          <div className="pt-1">
            <button
              type="submit"
              disabled={savingKos || user.isReadOnly}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {savingKos ? "Menyimpan..." : "Simpan Profil Kos"}
            </button>
          </div>
        </form>
      </section>

      {/* Keamanan & Sesi */}
      <section className="glass-card overflow-hidden rounded-[26px]">
        <button
          type="button"
          onClick={() => void handleInstallAppClick()}
          className="flex min-h-15 w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-bg-page/60"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-semibold text-ink-primary">
                {pwaInstall.isStandalone
                  ? "Terpasang sebagai Aplikasi"
                  : "Pasang di Layar Utama HP"}
              </p>
              <p className="text-[13px] text-ink-secondary">
                {pwaInstall.isStandalone
                  ? "BantuKos dibuka layar penuh tanpa bilah browser"
                  : pwaInstall.canPrompt
                    ? "Ketuk untuk memasang ikon BantuKos layar penuh"
                    : "Tambahkan ke layar utama agar terbuka seperti aplikasi"}
              </p>
            </div>
          </div>
          {pwaInstall.isStandalone ? (
            <span className="shrink-0 rounded-full bg-brand-forest-soft px-3 py-1 text-xs font-bold text-brand-forest">
              Aktif
            </span>
          ) : null}
        </button>

        <div aria-hidden="true" className="mx-5 h-px bg-border-ledger" />

        <button
          type="button"
          onClick={() => {
            setCurrentPin("");
            setNewPin("");
            setConfirmNewPin("");
            setPinErrors({});
            setPinFormError(null);
            setPinModalOpen(true);
          }}
          className="flex min-h-15 w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-bg-page/60"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-semibold text-ink-primary">
                Ubah PIN 6 Angka
              </p>
              <p className="text-[13px] text-ink-secondary">
                Ganti PIN yang dipakai untuk masuk di HP
              </p>
            </div>
          </div>
        </button>

        {demoMode ? (
          <>
            <div aria-hidden="true" className="mx-5 h-px bg-border-ledger" />
            <button
              type="button"
              onClick={() => navigate("/dev")}
              className="flex min-h-15 w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-bg-page/60"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-status-warning-bg text-status-warning">
                  <Wrench className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-base font-semibold text-ink-primary">
                    Panel Kontrol Demo
                  </p>
                  <p className="text-[13px] text-ink-secondary">
                    Geser tanggal, uji masa paket berakhir, atau reset demo bersih
                  </p>
                </div>
              </div>
            </button>
          </>
        ) : null}

        <div aria-hidden="true" className="mx-5 h-px bg-border-ledger" />

        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="flex min-h-15 w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-status-danger-bg/50"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-status-danger-bg text-status-danger">
              <LogOut className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-semibold text-status-danger">
                Keluar dari Akun
              </p>
              <p className="text-[13px] text-ink-secondary">
                Data kos tetap aman tersimpan di server
              </p>
            </div>
          </div>
        </button>
      </section>

      {/* Modal Ubah PIN */}
      <Modal
        open={pinModalOpen}
        title="Ubah PIN 6 Angka"
        onClose={() => setPinModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              disabled={savingPin}
              className="min-h-11 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
            >
              Batal
            </button>
            <button
              type="submit"
              form="change-pin-form"
              disabled={savingPin}
              className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              {savingPin ? "Menyimpan..." : "Simpan PIN Baru"}
            </button>
          </>
        }
      >
        <form
          id="change-pin-form"
          onSubmit={handleChangePin}
          autoComplete="off"
          className="space-y-3.5"
        >
          <Field label="PIN Saat Ini" error={pinErrors.currentPin}>
            {(props) => (
              <PinInput
                {...props}
                value={currentPin}
                onChangeValue={setCurrentPin}
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal"
              />
            )}
          </Field>

          <Field label="PIN Baru (6 Angka)" error={pinErrors.newPin}>
            {(props) => (
              <PinInput
                {...props}
                value={newPin}
                onChangeValue={setNewPin}
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal"
              />
            )}
          </Field>

          <Field label="Ulangi PIN Baru" error={pinErrors.confirmNewPin}>
            {(props) => (
              <PinInput
                {...props}
                value={confirmNewPin}
                onChangeValue={setConfirmNewPin}
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal"
              />
            )}
          </Field>

          {pinFormError ? (
            <div
              role="alert"
              className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-medium text-status-danger"
            >
              {pinFormError}
            </div>
          ) : null}
        </form>
      </Modal>

      {/* ConfirmDialog Keluar */}
      <ConfirmDialog
        open={logoutOpen}
        title="Keluar dari Akun?"
        confirmLabel="Ya, Keluar"
        tone="danger"
        onConfirm={handleConfirmLogout}
        onClose={() => setLogoutOpen(false)}
      >
        <p className="text-sm text-ink-secondary">
          Anda bisa masuk lagi kapan saja memakai Nomor WhatsApp dan PIN 6 angka.
        </p>
      </ConfirmDialog>

      {/* Modal Perpanjang Paket Langganan (FR-13) */}
      <Modal
        open={renewOpen}
        title="Perpanjang Paket BantuKos"
        onClose={() => setRenewOpen(false)}
        footer={
          <>
            <button
              type="button"
              disabled={renewing}
              onClick={() => setRenewOpen(false)}
              className="min-h-11 rounded-full bg-bg-page px-5 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={renewing}
              onClick={() => void handleRenewPlan()}
              className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              {renewing
                ? "Memproses..."
                : `Bayar ${formatRupiah(SUBSCRIPTION_PLANS[selectedPlan].priceRupiah)}`}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div role="radiogroup" aria-label="Pilih paket langganan" className="space-y-2.5">
            {(["monthly", "semiannual", "annual"] as PlanCode[]).map((code) => {
              const spec = SUBSCRIPTION_PLANS[code];
              const active = selectedPlan === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedPlan(code)}
                  className={`flex min-h-15 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${
                    active
                      ? "bg-brand-forest-soft ring-2 ring-brand-forest"
                      : "border border-border-strong bg-bg-card hover:bg-bg-page"
                  }`}
                >
                  <div>
                    <p className="text-base font-bold text-ink-primary">{spec.label}</p>
                    <p className="text-xs font-medium text-ink-secondary">
                      Masa aktif +{spec.durationDays} hari
                    </p>
                  </div>
                  <p className="font-num text-base font-bold text-brand-forest">
                    {formatRupiah(spec.priceRupiah)}
                  </p>
                </button>
              );
            })}
          </div>

          <p className="rounded-2xl bg-bg-page px-4 py-3 text-xs font-medium text-ink-secondary">
            {subInfo?.providerMode === "MAYAR"
              ? "Pembayaran diproses lewat mitra pembayaran resmi BantuKos."
              : "Mode simulasi lokal aktif: konfirmasi sistem pembayaran langsung aktif otomatis setelah tombol Bayar ditekan."}
          </p>
        </div>
      </Modal>

      {/* Modal Panduan Pasang Aplikasi ke Layar Utama HP */}
      <Modal
        open={installGuideOpen}
        title="Pasang di Layar Utama HP"
        onClose={() => setInstallGuideOpen(false)}
        footer={
          <button
            type="button"
            onClick={() => setInstallGuideOpen(false)}
            className="min-h-11 rounded-full bg-brand-forest px-6 text-sm font-semibold text-white hover:bg-brand-forest-hover"
          >
            Mengerti
          </button>
        }
      >
        <div className="space-y-3 text-sm text-ink-secondary">
          {pwaInstall.isIos ? (
            <ol className="list-decimal space-y-2 pl-5 text-ink-primary">
              <li>
                Ketuk tombol <strong>Bagikan</strong> (ikon kotak panah ke atas) di
                bagian bawah Safari.
              </li>
              <li>
                Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk{" "}
                <strong>Tambah</strong>.
              </li>
              <li>
                Buka ikon <strong>BantuKos</strong> dari layar utama untuk tampilan
                penuh tanpa bilah alamat.
              </li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-2 pl-5 text-ink-primary">
              <li>
                Ketuk menu <strong>titik tiga (⋮)</strong> di pojok kanan atas Chrome
                atau Samsung Internet.
              </li>
              <li>
                Pilih <strong>Tambahkan ke layar utama</strong> lalu pilih{" "}
                <strong>Instal</strong>.
              </li>
              <li>
                Buka ikon <strong>BantuKos</strong> dari layar utama untuk tampilan
                penuh tanpa bilah pencarian browser.
              </li>
            </ol>
          )}

          {!pwaInstall.isSecureContext ? (
            <p className="rounded-2xl bg-status-warning-bg px-4 py-3 text-xs font-medium text-status-warning ring-1 ring-status-warning-border">
              Untuk tampilan layar penuh tanpa bilah alamat di HP Android, buka lewat
              tautan aman HTTPS (jalankan <code>npm run mobile:https</code> di komputer).
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
