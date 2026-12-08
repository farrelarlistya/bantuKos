import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDateId, formatWhatsappLocal } from "@bantukos/shared";
import { LogOut, ShieldCheck, Users } from "lucide-react";
import { ConfirmDialog, SkeletonBlock, useToast } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { fetchAdminOverview } from "../lib/api";

export function AdminPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [ownerCount, setOwnerCount] = useState<number>(0);
  const [serverDateIso, setServerDateIso] = useState<string | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    document.title = "Panel Admin — BantuKos";
    fetchAdminOverview()
      .then((res) => {
        setOwnerCount(res.ownerCount);
        setServerDateIso(res.serverDateIso);
      })
      .catch((err) => {
        showToast(
          err instanceof Error ? err.message : "Gagal memuat panel Admin.",
          "warning"
        );
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleLogout = async () => {
    setLogoutOpen(false);
    await logout();
    showToast("Anda sudah keluar dari akun Admin.", "info");
    navigate("/masuk", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-bg-page px-4 py-8 text-ink-primary">
      <div className="mx-auto max-w-2xl space-y-5">
        <header className="flex items-center justify-between gap-3">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-6 w-auto object-contain"
          />
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-bg-card px-4 text-sm font-semibold text-status-danger shadow-card hover:bg-status-danger-bg"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </header>

        <div className="pt-2">
          <h1 className="font-display text-[30px] font-bold tracking-[-0.025em] text-ink-primary">
            Panel Admin BantuKos
          </h1>
          <p className="mt-1 text-sm font-medium text-ink-secondary">
            {user?.name} · {user ? formatWhatsappLocal(user.whatsapp) : ""}
          </p>
        </div>

        {loading ? (
          <div className="rounded-[26px] bg-bg-card p-6 shadow-card space-y-3">
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="h-10 w-24" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[26px] bg-bg-card p-5 shadow-card">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest">
                <Users className="h-5 w-5" />
              </span>
              <p className="font-num mt-4 text-3xl font-bold text-ink-primary">
                {ownerCount}
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink-secondary">
                Akun Pemilik Kos Terdaftar
              </p>
            </div>

            <div className="rounded-[26px] bg-bg-card p-5 shadow-card">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-status-warning-bg text-status-warning">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <p className="mt-4 text-base font-bold text-ink-primary">
                Proteksi Peran Aktif
              </p>
              <p className="mt-0.5 text-sm text-ink-secondary">
                {serverDateIso ? formatDateId(serverDateIso) : "Hari ini"} · Manajemen
                reset PIN &amp; perpanjang paket hadir penuh di Tahap M4.
              </p>
            </div>
          </div>
        )}
      </div>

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
