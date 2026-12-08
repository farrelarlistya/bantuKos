import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  formatWhatsappLocal,
  SUBSCRIPTION_PLANS,
  type ActivationInspectResponse,
} from "@bantukos/shared";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { EmptyState, Field, SkeletonBlock, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import {
  ApiError,
  completeActivation,
  inspectActivationToken,
} from "../lib/api";

export function AktivasiPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";
  const navigate = useNavigate();
  const { applySession } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [info, setInfo] = useState<ActivationInspectResponse | null>(null);

  const [pin, setPin] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [kosName, setKosName] = useState("");
  const [kosAddress, setKosAddress] = useState("");
  const [utilityModel, setUtilityModel] = useState<"TOKEN_MANDIRI" | "MASUK_SEWA">(
    "TOKEN_MANDIRI"
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = "Aktivasi Akun — BantuKos";
  }, []);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setInspectError("Tautan aktivasi tidak lengkap. Buka tombol langsung dari email Anda.");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setInspectError(null);

    inspectActivationToken(token)
      .then((res) => {
        if (cancelled) return;
        setInfo(res);
        if (res.kos) {
          setKosName(res.kos.name);
          setKosAddress(res.kos.address);
          setUtilityModel(res.kos.utilityModel);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setInspectError(
          err instanceof ApiError
            ? err.message
            : "Tautan masuk tidak valid atau sudah kedaluwarsa."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!info) return;

    setFieldErrors({});
    setFormError(null);

    const needsPin = !info.user.hasPin || info.purpose === "RECOVERY";
    if (needsPin) {
      if (!/^\d{6}$/.test(pin)) {
        setFieldErrors({ pin: "PIN harus terdiri dari tepat 6 angka." });
        return;
      }
      if (pin !== pinConfirm) {
        setFieldErrors({ pinConfirm: "Konfirmasi PIN 6 angka belum sama." });
        return;
      }
    }

    const needsKos = info.user.role === "OWNER" && !info.kos;
    if (needsKos && kosName.trim().length < 2) {
      setFieldErrors({ kosName: "Nama kos wajib diisi minimal 2 karakter." });
      return;
    }

    setSubmitting(true);
    try {
      const session = await completeActivation({
        token,
        ...(needsPin ? { pin } : {}),
        ...(needsKos
          ? {
              kosName: kosName.trim(),
              kosAddress: kosAddress.trim(),
              utilityModel,
            }
          : {}),
      });
      applySession(session);
      showToast(
        info.purpose === "RECOVERY"
          ? "PIN baru tersimpan. Anda sudah masuk."
          : "Akun BantuKos Anda siap dipakai.",
        "success"
      );
      navigate(session.user.role === "ADMIN" ? "/admin" : "/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setFormError("Gagal menyelesaikan aktivasi. Silakan coba lagi.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg-page px-4 py-8">
        <div className="w-full max-w-md space-y-4 rounded-[26px] bg-bg-card p-6 shadow-card">
          <SkeletonBlock className="mx-auto h-7 w-36" />
          <SkeletonBlock className="h-14 w-full rounded-2xl" />
          <SkeletonBlock className="h-12 w-full rounded-2xl" />
          <SkeletonBlock className="h-12 w-full rounded-full" />
        </div>
      </div>
    );
  }

  if (inspectError || !info) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg-page px-4 py-8">
        <div className="w-full max-w-md">
          <EmptyState
            icon={<AlertCircle className="h-6 w-6 text-status-danger" />}
            title={inspectError || "Tautan masuk sudah tidak berlaku."}
            actionLabel="Kembali ke Halaman Masuk"
            onAction={() => navigate("/masuk", { replace: true })}
          />
        </div>
      </div>
    );
  }

  const needsPin = !info.user.hasPin || info.purpose === "RECOVERY";
  const needsKos = info.user.role === "OWNER" && !info.kos;
  const heading =
    info.purpose === "RECOVERY"
      ? "Atur PIN 6 Angka Baru"
      : "Aktifkan Akun BantuKos";

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-bg-page px-4 py-8 text-ink-primary">
      <div className="w-full max-w-md space-y-4">
        <div className="flex flex-col items-center text-center">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-7 w-auto object-contain"
          />
          <h1 className="font-display mt-5 text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink-primary">
            {heading}
          </h1>
        </div>

        <section className="rounded-[26px] bg-bg-card p-6 shadow-card">
          {/* Identitas Akun Terverifikasi dari LandingPage / Email */}
          <div className="mb-5 flex items-start gap-3 rounded-2xl bg-brand-forest-soft p-4 ring-1 ring-brand-forest-border">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-forest" />
            <div className="min-w-0 text-sm">
              <p className="font-bold text-ink-primary">{info.user.name}</p>
              <p className="font-num text-ink-secondary">
                WA: {formatWhatsappLocal(info.user.whatsapp)} ·{" "}
                {SUBSCRIPTION_PLANS[info.user.plan].label}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {needsPin ? (
              <>
                <Field
                  label={
                    info.purpose === "RECOVERY"
                      ? "Buat PIN 6 Angka Baru"
                      : "Buat PIN 6 Angka untuk Masuk Harian"
                  }
                  error={fieldErrors.pin}
                >
                  {(props) => (
                    <input
                      {...props}
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="Contoh: 120580"
                      value={pin}
                      onChange={(e) =>
                        setPin(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      className="font-num min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal placeholder:text-ink-secondary/65"
                    />
                  )}
                </Field>

                <Field label="Ulangi PIN 6 Angka" error={fieldErrors.pinConfirm}>
                  {(props) => (
                    <input
                      {...props}
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="••••••"
                      value={pinConfirm}
                      onChange={(e) =>
                        setPinConfirm(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      className="font-num min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base tracking-[0.35em] text-ink-primary placeholder:tracking-normal placeholder:text-ink-secondary/65"
                    />
                  )}
                </Field>
              </>
            ) : null}

            {needsKos ? (
              <div className="space-y-4 border-t border-border-ledger pt-4">
                <Field
                  label="Nama Kos Anda"
                  hint="Tampil di Beranda dan kepala kuitansi PDF"
                  error={fieldErrors.kosName}
                >
                  {(props) => (
                    <input
                      {...props}
                      type="text"
                      required
                      placeholder="Contoh: Kos Melati Jaya"
                      value={kosName}
                      onChange={(e) => setKosName(e.target.value)}
                      className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                    />
                  )}
                </Field>

                <Field
                  label="Alamat Singkat Kos (Opsional)"
                  error={fieldErrors.kosAddress}
                >
                  {(props) => (
                    <input
                      {...props}
                      type="text"
                      placeholder="Contoh: Jl. Melati No. 14, Sleman"
                      value={kosAddress}
                      onChange={(e) => setKosAddress(e.target.value)}
                      className="min-h-12 w-full rounded-2xl border border-border-strong bg-bg-card px-4 text-base text-ink-primary"
                    />
                  )}
                </Field>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-ink-primary">
                    Model Listrik Kamar
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { value: "TOKEN_MANDIRI", label: "Token Mandiri" },
                        { value: "MASUK_SEWA", label: "Masuk Harga Sewa" },
                      ] as const
                    ).map((opt) => {
                      const active = utilityModel === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setUtilityModel(opt.value)}
                          className={`min-h-11 rounded-full px-3 text-sm font-semibold transition-colors ${
                            active
                              ? "bg-brand-forest text-white"
                              : "bg-bg-page text-ink-secondary hover:bg-bg-surface"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            ) : null}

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
              {submitting ? "Menyimpan..." : "Simpan & Lanjutkan"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
