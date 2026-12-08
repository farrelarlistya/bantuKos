import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  KeyRound,
  Mail,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { SUBSCRIPTION_PLANS, type PlanCode } from "@bantukos/shared";
import { Field, Modal, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import {
  ApiError,
  loginWithPin,
  requestRecoveryEmail,
  simulateLandingPayment,
} from "../lib/api";

const LANDING_PAGE_URL =
  import.meta.env.VITE_LANDING_PAGE_URL || "http://localhost:3000";
const ADMIN_WA_HELP = "6281100009999";

export function MasukPage() {
  const navigate = useNavigate();
  const { applySession, demoMode } = useAuth();
  const { showToast } = useToast();

  const [whatsapp, setWhatsapp] = useState("");
  const [pin, setPin] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Modal Lupa PIN
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryResult, setRecoveryResult] = useState<{
    message: string;
    demoActionPath?: string;
  } | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  // Panel Demo tertutup secara bawaan (standar-ui.md)
  const [demoOpen, setDemoOpen] = useState(false);

  // Modal Simulasi Pembayaran Lunas dari LandingPage (Opsi 1 Paid-Only)
  const [simOpen, setSimOpen] = useState(false);
  const [simName, setSimName] = useState("");
  const [simWa, setSimWa] = useState("");
  const [simEmail, setSimEmail] = useState("");
  const [simPlan, setSimPlan] = useState<PlanCode>("annual");
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [simResult, setSimResult] = useState<{
    message: string;
    actionPath: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    document.title = "Masuk — BantuKos";
  }, []);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const session = await loginWithPin({ whatsapp, pin });
      applySession(session);
      showToast(`Selamat datang, ${session.user.name}.`, "success");
      navigate(session.user.role === "ADMIN" ? "/admin" : "/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setFormError("Gagal terhubung ke server BantuKos. Coba ulangi sebentar.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecoverySubmit = async (event: FormEvent) => {
    event.preventDefault();
    setRecoveryError(null);
    setRecoveryResult(null);
    setRecoveryLoading(true);
    try {
      const res = await requestRecoveryEmail(recoveryEmail);
      setRecoveryResult({
        message: res.message,
        demoActionPath: res.demoActionPath,
      });
    } catch (err) {
      setRecoveryError(
        err instanceof ApiError
          ? err.message
          : "Gagal memproses pemulihan email. Silakan coba lagi."
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleSimulatePayment = async (event: FormEvent) => {
    event.preventDefault();
    setSimError(null);
    setSimResult(null);
    setSimLoading(true);
    try {
      const res = await simulateLandingPayment({
        name: simName,
        whatsapp: simWa,
        email: simEmail,
        plan: simPlan,
      });
      setSimResult({
        message: res.message,
        actionPath: res.actionPath,
        email: res.user.email,
      });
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

  const waHelpHref = `https://wa.me/${ADMIN_WA_HELP}?text=${encodeURIComponent(
    `Halo Admin BantuKos, saya lupa PIN 6 angka untuk akun WhatsApp ${whatsapp || "(isi nomor WA saya)"}. Mohon bantuannya ya.`
  )}`;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-8 text-ink-primary">
      <div className="w-full max-w-md space-y-4">
        {/* Wordmark Utama */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-7 w-auto object-contain"
          />
          <h1 className="font-display mt-5 text-[30px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
            Masuk ke BantuKos
          </h1>
        </div>

        {/* Kartu Squircle Login One UI 8 */}
        <section className="glass-card rounded-[26px] p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <Field
              label="Nomor WhatsApp"
              hint="Contoh: 081234567890"
              error={fieldErrors.whatsapp}
            >
              {(props) => (
                <input
                  {...props}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="081234567890"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary placeholder:text-ink-secondary/65"
                />
              )}
            </Field>

            <Field label="PIN 6 Angka" error={fieldErrors.pin}>
              {(props) => (
                <input
                  {...props}
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  maxLength={6}
                  placeholder="••••••"
                  value={pin}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="font-num min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal placeholder:text-ink-secondary/65"
                />
              )}
            </Field>

            {formError ? (
              <div
                role="alert"
                className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-medium text-status-danger ring-1 ring-status-danger-border"
              >
                {formError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-12 w-full items-center justify-center rounded-full bg-brand-forest px-6 text-base font-semibold text-white transition-colors hover:bg-brand-forest-hover disabled:opacity-50"
            >
              {submitting ? "Memeriksa..." : "Masuk"}
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border-ledger pt-4">
            <button
              type="button"
              onClick={() => {
                setRecoveryEmail("");
                setRecoveryError(null);
                setRecoveryResult(null);
                setRecoveryOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-forest hover:bg-brand-forest-soft"
            >
              <KeyRound className="h-4 w-4" />
              Lupa PIN?
            </button>

            <a
              href={LANDING_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-secondary hover:bg-bg-page hover:text-ink-primary"
            >
              <span>Belum berlangganan?</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* Pengalih Demo (Tertutup secara bawaan sesuai standar-ui.md) */}
        {demoMode ? (
          <section className="glass-card rounded-[24px]">
            <button
              type="button"
              aria-expanded={demoOpen}
              onClick={() => setDemoOpen((prev) => !prev)}
              className="flex min-h-12 w-full items-center justify-between px-5 py-3 text-left text-sm font-semibold text-status-warning"
            >
              <span>Akses Uji Demo</span>
              {demoOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {demoOpen ? (
              <div className="space-y-2.5 border-t border-border-ledger px-5 pt-3.5 pb-5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWhatsapp("081234567890");
                      setPin("123456");
                      setFormError(null);
                    }}
                    className="min-h-11 rounded-full bg-bg-page px-3 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
                  >
                    Isi Ibu Ratna
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWhatsapp("081100009999");
                      setPin("123456");
                      setFormError(null);
                    }}
                    className="min-h-11 rounded-full bg-bg-page px-3 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
                  >
                    Isi Admin
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSimName("");
                    setSimWa("");
                    setSimEmail("");
                    setSimPlan("annual");
                    setSimError(null);
                    setSimResult(null);
                    setSimOpen(true);
                  }}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-brand-forest bg-brand-forest-soft px-4 text-sm font-semibold text-brand-forest hover:bg-brand-forest hover:text-white"
                >
                  <Sparkles className="h-4 w-4" />
                  Simulasi Bayar Lunas LandingPage
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/dev")}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
                >
                  Buka Panel Kontrol Demo (/dev)
                </button>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      {/* Modal Pemulihan Lupa PIN */}
      <Modal
        open={recoveryOpen}
        title="Bantuan Lupa PIN"
        onClose={() => setRecoveryOpen(false)}
      >
        <div className="space-y-4">
          <form onSubmit={handleRecoverySubmit} className="space-y-3">
            <Field
              label="Kirim tautan masuk sekali klik ke Email"
              hint="Gunakan email yang dipakai saat pembayaran paket"
              error={recoveryError ?? undefined}
            >
              {(props) => (
                <input
                  {...props}
                  type="email"
                  required
                  placeholder="ratna@kosmelati.demo"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  className="min-h-11 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                />
              )}
            </Field>

            <button
              type="submit"
              disabled={recoveryLoading}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover disabled:opacity-50"
            >
              <Mail className="h-4 w-4" />
              {recoveryLoading ? "Mengirim..." : "Kirim Tautan ke Email"}
            </button>
          </form>

          {recoveryResult ? (
            <div className="space-y-2.5 rounded-2xl bg-brand-forest-soft p-4 text-sm text-brand-forest ring-1 ring-brand-forest-border">
              <p className="font-medium">{recoveryResult.message}</p>
              {recoveryResult.demoActionPath ? (
                <button
                  type="button"
                  onClick={() => {
                    setRecoveryOpen(false);
                    navigate(recoveryResult.demoActionPath!);
                  }}
                  className="min-h-11 w-full rounded-full bg-brand-forest px-4 text-sm font-semibold text-white hover:bg-brand-forest-hover"
                >
                  Buka Tautan Email Simulasi
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="border-t border-border-ledger pt-3">
            <a
              href={waHelpHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-bg-page px-4 text-sm font-semibold text-ink-primary hover:bg-bg-surface"
            >
              <MessageCircle className="h-4 w-4 text-brand-forest" />
              Minta Bantuan Reset PIN ke WA Admin
            </a>
          </div>
        </div>
      </Modal>

      {/* Modal Simulasi Pembayaran Lunas LandingPage (Mode Demo) */}
      <Modal
        open={simOpen}
        title="Simulasi Bayar Lunas LandingPage"
        onClose={() => setSimOpen(false)}
      >
        {simResult ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-brand-forest-soft p-4 text-sm text-brand-forest ring-1 ring-brand-forest-border">
              <p className="font-semibold">Email Konfirmasi Terkirim ({simResult.email})</p>
              <p className="mt-1">{simResult.message}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSimOpen(false);
                navigate(simResult.actionPath);
              }}
              className="min-h-12 w-full rounded-full bg-brand-forest px-5 text-sm font-semibold text-white hover:bg-brand-forest-hover"
            >
              Masuk &amp; Aktifkan BantuKos Sekarang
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
              <legend className="text-sm font-medium text-ink-primary">Paket Langganan</legend>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(SUBSCRIPTION_PLANS) as PlanCode[]).map((code) => {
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
