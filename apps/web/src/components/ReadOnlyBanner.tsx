import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

export function ReadOnlyBanner() {
  const navigate = useNavigate();

  return (
    <section
      aria-label="Status masa paket berakhir"
      className="flex flex-col gap-3 rounded-[24px] bg-status-danger-bg p-4 shadow-card ring-1 ring-status-danger-border sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          aria-hidden="true"
          className="mt-0.5 h-5 w-5 shrink-0 text-status-danger"
        />
        <div>
          <p className="text-sm font-bold text-status-danger">Masa Paket Berakhir</p>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Data lama tetap bisa dibaca dan kuitansi PDF bisa diunduh. Perpanjang paket
            untuk kembali mencatat.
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
  );
}
