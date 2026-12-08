import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatDateId,
  formatWhatsappLocal,
  SUBSCRIPTION_PLANS,
} from "@bantukos/shared";
import { Check, KeyRound, LogOut, ShieldCheck } from "lucide-react";
import {
  ConfirmDialog,
  Field,
  Modal,
  useToast,
} from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { ApiError, changePin, updateKosProfile } from "../lib/api";

export interface AkunPageProps {
  onProfileUpdated?: () => void;
}

export function AkunPage({ onProfileUpdated }: AkunPageProps) {
  const navigate = useNavigate();
  const { user, refreshSession, logout } = useAuth();
  const { showToast } = useToast();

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

  useEffect(() => {
    document.title = "Akun & Profil Kos — BantuKos";
  }, []);

  useEffect(() => {
    if (!user) return;
    setKosName(user.kos?.name ?? "");
    setKosAddress(user.kos?.address ?? "");
    setUtilityModel(user.kos?.utilityModel ?? "TOKEN_MANDIRI");
    setOwnerName(user.name);
  }, [user]);

  if (!user) return null;

  const planSpec = SUBSCRIPTION_PLANS[user.plan];
  const isExpired = user.subscriptionState === "EXPIRED";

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

      {/* Kartu Status Paket */}
      <section className="bg-hero-ledger rounded-[26px] p-5 text-ink-on-dark shadow-hero md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.015em] text-[#c8c0b4]">
              Status Langganan
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-accent-champagne">
              {planSpec.label}
            </p>
            <p className="mt-1 text-sm text-[#e8e3da]">
              {isExpired
                ? `Berakhir pada ${formatDateId(user.activeUntilIso)}`
                : `Aktif sampai ${formatDateId(user.activeUntilIso)} (${user.daysRemaining} hari lagi)`}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              isExpired
                ? "bg-status-danger text-white"
                : "bg-[#28231e] text-[#8cd1b5]"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {isExpired ? "Masa Paket Berakhir" : "Aktif"}
          </span>
        </div>
      </section>

      {/* Formulir Profil Kos (FR-03) */}
      <section className="rounded-[26px] bg-bg-card p-5 shadow-card md:p-6">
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
      <section className="overflow-hidden rounded-[26px] bg-bg-card shadow-card">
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
        <form id="change-pin-form" onSubmit={handleChangePin} className="space-y-3.5">
          <Field label="PIN Saat Ini" error={pinErrors.currentPin}>
            {(props) => (
              <input
                {...props}
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={currentPin}
                onChange={(e) =>
                  setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal"
              />
            )}
          </Field>

          <Field label="PIN Baru (6 Angka)" error={pinErrors.newPin}>
            {(props) => (
              <input
                {...props}
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={newPin}
                onChange={(e) =>
                  setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="font-num min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal"
              />
            )}
          </Field>

          <Field label="Ulangi PIN Baru" error={pinErrors.confirmNewPin}>
            {(props) => (
              <input
                {...props}
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••••"
                value={confirmNewPin}
                onChange={(e) =>
                  setConfirmNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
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
    </div>
  );
}
