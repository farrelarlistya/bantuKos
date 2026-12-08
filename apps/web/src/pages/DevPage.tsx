import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  formatDateId,
  formatWhatsappLocal,
  SUBSCRIPTION_PLANS,
  type DevStateResponse,
  type PlanCode,
} from "@bantukos/shared";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Mail,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  SkeletonBlock,
  useToast,
} from "../components/ui";
import { useAuth } from "../context/AuthContext";
import {
  ApiError,
  devResetClock,
  devResetDemo,
  devShiftClock,
  devSimulateExpire,
  fetchDevState,
  simulateLandingPayment,
} from "../lib/api";

function extractRelativeActionPath(actionUrl: string): string | null {
  try {
    const parsed = new URL(actionUrl);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    if (actionUrl.startsWith("/")) return actionUrl;
    return null;
  }
}

export function DevPage() {
  const navigate = useNavigate();
  const { user, refreshSession } = useAuth();
  const { showToast } = useToast();

  const [state, setState] = useState<DevStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // ConfirmDialog Reset Demo (NFR-07)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Modal Simulasi Pembayaran Lunas LandingPage
  const [simOpen, setSimOpen] = useState(false);
  const [simName, setSimName] = useState("");
  const [simWa, setSimWa] = useState("");
  const [simEmail, setSimEmail] = useState("");
  const [simPlan, setSimPlan] = useState<PlanCode>("annual");
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [simActionPath, setSimActionPath] = useState<string | null>(null);

  const loadState = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetchDevState();
      setState(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Panel kontrol demo tidak tersedia pada mode ini."
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Panel Kontrol Demo — BantuKos";
    void loadState();
  }, [loadState]);

  const handleShiftClock = async (deltaDays: number) => {
    setBusyAction(`shift-${deltaDays}`);
    try {
      const res = await devShiftClock(deltaDays);
      setState(res.state);
      await refreshSession();
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Gagal menggeser tanggal.",
        "warning"
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetClock = async () => {
    setBusyAction("reset-clock");
    try {
      const res = await devResetClock();
      setState(res.state);
      await refreshSession();
      showToast(res.message, "success");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Gagal mereset tanggal.",
        "warning"
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSimulateExpire = async () => {
    setBusyAction("expire");
    try {
      const res = await devSimulateExpire();
      setState(res.state);
      await refreshSession();
      showToast(res.message, "warning");
    } catch (err) {
      showToast(
        err instanceof ApiError
          ? err.message
          : "Gagal mensimulasikan masa paket berakhir.",
        "warning"
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmResetDemo = async () => {
    setBusyAction("reset-demo");
    try {
      const res = await devResetDemo();
      setResetConfirmOpen(false);
      await Promise.all([refreshSession(), loadState(true)]);
      showToast(`${res.message} (${res.elapsedMs} md)`, "success");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Gagal mereset data demo.",
        "warning"
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSimulatePayment = async (event: FormEvent) => {
    event.preventDefault();
    setSimError(null);
    setSimActionPath(null);
    setSimLoading(true);
    try {
      const res = await simulateLandingPayment({
        name: simName,
        whatsapp: simWa,
        email: simEmail,
        plan: simPlan,
      });
      setSimActionPath(res.actionPath);
      await loadState(true);
      showToast("Akun baru & tautan aktivasi email berhasil diterbitkan.", "success");
    } catch (err) {
      setSimError(
        err instanceof ApiError
          ? err.message
          : "Gagal menjalankan simulasi pembayaran."
      );
    } finally {
      setSimLoading(false);
    }
  };

  const backTarget = !user ? "/masuk" : user.role === "ADMIN" ? "/admin" : "/";
  const backLabel = !user
    ? "Halaman Masuk"
    : user.role === "ADMIN"
      ? "Panel Admin"
      : "Beranda Kos";

  return (
    <div className="min-h-dvh px-4 py-6 text-ink-primary md:px-6 md:py-8">
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Baris Atas */}
        <header className="flex items-center justify-between gap-3">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-6 w-auto object-contain"
          />

          <button
            type="button"
            onClick={() => navigate(backTarget)}
            className="glass-pill inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-ink-primary hover:bg-bg-card"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </button>
        </header>

        <div className="px-1">
          <h1 className="font-display text-[32px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
            Panel Kontrol Demo
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-secondary">
            Uji jatuh tempo, masa paket berakhir, tautan email aktivasi, dan reset demo
            bersih
          </p>
        </div>

        {loading ? (
          <div aria-busy="true" className="space-y-4">
            <SkeletonBlock className="h-44 w-full rounded-[26px]" />
            <SkeletonBlock className="h-36 w-full rounded-[26px]" />
          </div>
        ) : error || !state ? (
          <EmptyState
            icon={<Wrench className="h-6 w-6" />}
            title={error || "Panel kontrol demo tidak aktif pada mode produksi."}
            actionLabel={backLabel}
            onAction={() => navigate(backTarget)}
          />
        ) : (
          <div className="space-y-4">
            {/* 1. Simulasi Waktu (ClockService) */}
            <section className="bg-hero-ledger space-y-4 rounded-[28px] p-5 text-ink-on-dark shadow-hero md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-[0.015em] text-[#c8c0b4]">
                    Tanggal Simulasi Aktif
                  </p>
                  <p className="font-display mt-1 text-3xl font-bold text-accent-champagne">
                    {formatDateId(state.serverDateIso)}
                  </p>
                  <p className="mt-1 text-sm text-[#e8e3da]">
                    Periode {state.monthLabel} · Pergeseran{" "}
                    <span className="font-num font-bold">
                      {state.offsetDays >= 0
                        ? `+${state.offsetDays}`
                        : state.offsetDays}{" "}
                      hari
                    </span>{" "}
                    dari tanggal nyata
                  </p>
                </div>

                <span className="glass-on-dark inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#8cd1b5]">
                  <CalendarClock className="h-4 w-4" />
                  Jam Terkendali
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  { delta: -1, label: "-1 Hari" },
                  { delta: 1, label: "+1 Hari" },
                  { delta: 3, label: "+3 Hari" },
                  { delta: 30, label: "+30 Hari" },
                ].map((btn) => (
                  <button
                    key={btn.delta}
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleShiftClock(btn.delta)}
                    className="glass-on-dark min-h-11 rounded-full px-3 text-sm font-semibold text-[#f5f1ea] transition-colors hover:bg-white/20 disabled:opacity-50"
                  >
                    {busyAction === `shift-${btn.delta}` ? "..." : btn.label}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleResetClock()}
                  className="col-span-2 min-h-11 rounded-full bg-brand-forest px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:opacity-50 sm:col-span-1"
                >
                  {busyAction === "reset-clock" ? "..." : "Hari Ini"}
                </button>
              </div>
            </section>

            {/* 2. Simulasi Masa Paket Berakhir & Simulasi Pembayaran LandingPage */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <section className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-ink-primary">
                      Simulasi Masa Paket
                    </h2>
                    {state.targetOwner ? (
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          state.targetOwner.isReadOnly
                            ? "bg-status-danger-bg text-status-danger"
                            : "bg-brand-forest-soft text-brand-forest"
                        }`}
                      >
                        {state.targetOwner.isReadOnly ? "Berakhir" : "Aktif"}
                      </span>
                    ) : null}
                  </div>

                  {state.targetOwner ? (
                    <div className="mt-3 rounded-2xl bg-bg-page p-3.5 text-sm">
                      <p className="font-semibold text-ink-primary">
                        {state.targetOwner.name} (
                        {formatWhatsappLocal(state.targetOwner.whatsapp)})
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {state.targetOwner.isReadOnly
                          ? `Berakhir ${formatDateId(state.targetOwner.activeUntilIso)} · Mode baca-saja`
                          : `Aktif sampai ${formatDateId(state.targetOwner.activeUntilIso)} (${state.targetOwner.daysRemaining} hari lagi)`}
                      </p>
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null || !state.targetOwner}
                  onClick={() => void handleSimulateExpire()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-status-warning-bg px-4 text-sm font-semibold text-status-warning ring-1 ring-status-warning-border transition-colors hover:bg-status-warning hover:text-white disabled:opacity-50"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {busyAction === "expire"
                    ? "Memajukan tanggal..."
                    : "Simulasi Masa Paket Berakhir"}
                </button>
              </section>

              <section className="glass-card flex flex-col justify-between gap-4 rounded-[26px] p-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink-primary">
                    Pembayaran Lunas LandingPage
                  </h2>
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    Buat akun pemilik kos baru pasca-bayar lengkap dengan tautan aktivasi
                    sekali klik di email simulasi.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSimName("");
                    setSimWa("");
                    setSimEmail("");
                    setSimPlan("annual");
                    setSimError(null);
                    setSimActionPath(null);
                    setSimOpen(true);
                  }}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-hover"
                >
                  <Sparkles className="h-4 w-4" />
                  Simulasi Bayar Lunas Baru
                </button>
              </section>
            </div>

            {/* 3. Kotak Tautan Email Simulasi Terakhir */}
            <section className="glass-card rounded-[26px] p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest">
                    <Mail className="h-4 w-4" />
                  </span>
                  <h2 className="font-display text-lg font-bold text-ink-primary">
                    Email Simulasi Terakhir
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => void loadState(true)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-bg-page px-3.5 text-xs font-semibold text-ink-primary hover:bg-bg-surface"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Segarkan
                </button>
              </div>

              {state.recentEmails.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-bg-page px-4 py-3.5 text-sm text-ink-secondary">
                  Belum ada email aktivasi atau pemulihan PIN yang terkirim pada sesi
                  server ini.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border-ledger rounded-2xl border border-border-ledger">
                  {state.recentEmails.map((email) => {
                    const relPath = extractRelativeActionPath(email.actionUrl);
                    return (
                      <li
                        key={email.id}
                        className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-brand-forest-soft px-2.5 py-0.5 text-xs font-bold text-brand-forest">
                              {email.purpose === "ACTIVATION"
                                ? "Aktivasi Akun"
                                : "Pemulihan PIN"}
                            </span>
                            <span className="text-xs font-medium text-ink-secondary">
                              {email.to}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-ink-primary">
                            {email.subject}
                          </p>
                        </div>

                        {relPath ? (
                          <button
                            type="button"
                            onClick={() => navigate(relPath)}
                            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-forest px-4 text-xs font-semibold text-white hover:bg-brand-forest-hover"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Buka Tautan
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* 4. Reset Demo Bersih ke 0 Transaksi (NFR-07) */}
            <section className="glass-card rounded-[26px] p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-ink-primary">
                    Reset Demo ke 0 Transaksi
                  </h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Kondisi saat ini:{" "}
                    <span className="font-num font-semibold text-ink-primary">
                      {state.stats.roomsCount} kamar · {state.stats.paymentsCount}{" "}
                      kuitansi · {state.stats.ledgerCount} catatan kas
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setResetConfirmOpen(true)}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-status-danger px-5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo Bersih
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* ConfirmDialog Reset Demo Bersih */}
      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Seluruh Data Demo?"
        confirmLabel="Ya, Reset ke 0 Transaksi"
        cancelLabel="Batal"
        tone="danger"
        loading={busyAction === "reset-demo"}
        onConfirm={() => void handleConfirmResetDemo()}
        onClose={() => setResetConfirmOpen(false)}
      >
        <p className="text-sm text-ink-secondary">
          Seluruh kuitansi, catatan kas, perubahan kamar, dan akun tambahan akan dihapus,
          lalu dikembalikan ke <strong>12 kamar Kos Melati Jaya</strong> pada tanggal
          acuan demo (tgl 10) dengan <strong>0 transaksi</strong>.
        </p>
      </ConfirmDialog>

      {/* Modal Simulasi Pembayaran Lunas LandingPage */}
      <Modal
        open={simOpen}
        title="Simulasi Bayar Lunas LandingPage"
        onClose={() => setSimOpen(false)}
      >
        {simActionPath ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-brand-forest-soft p-4 text-sm text-brand-forest ring-1 ring-brand-forest-border">
              <p className="font-semibold">Akun baru &amp; tautan email siap digunakan.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSimOpen(false);
                navigate(simActionPath);
              }}
              className="min-h-12 w-full rounded-full bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover"
            >
              Buka Halaman Aktivasi
            </button>
          </div>
        ) : (
          <form onSubmit={handleSimulatePayment} className="space-y-3.5">
            <Field label="Nama Pemilik">
              {(props) => (
                <input
                  {...props}
                  type="text"
                  required
                  placeholder="Contoh: Pak Hendra"
                  value={simName}
                  onChange={(e) => setSimName(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                />
              )}
            </Field>

            <Field label="Nomor WhatsApp">
              {(props) => (
                <input
                  {...props}
                  type="tel"
                  required
                  placeholder="081312345678"
                  value={simWa}
                  onChange={(e) => setSimWa(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                />
              )}
            </Field>

            <Field label="Alamat Email">
              {(props) => (
                <input
                  {...props}
                  type="email"
                  required
                  placeholder="hendra@kosbaru.demo"
                  value={simEmail}
                  onChange={(e) => setSimEmail(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                />
              )}
            </Field>

            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium text-ink-primary">
                Paket Langganan
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {(["monthly", "semiannual", "annual"] as PlanCode[]).map((code) => {
                  const active = simPlan === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSimPlan(code)}
                      className={`min-h-11 rounded-full px-3 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-brand-forest text-white"
                          : "bg-bg-page text-ink-secondary hover:bg-bg-surface"
                      }`}
                    >
                      {SUBSCRIPTION_PLANS[code].label.replace("Paket ", "")}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {simError ? (
              <div
                role="alert"
                className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-medium text-status-danger"
              >
                {simError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={simLoading}
              className="min-h-12 w-full rounded-full bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              {simLoading ? "Memproses..." : "Terbitkan Akun & Tautan Email"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
