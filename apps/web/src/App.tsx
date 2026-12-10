import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { formatDateId, type DashboardBerandaResponse } from "@bantukos/shared";
import { AppShell, DashboardSkeleton, ToastProvider } from "./components/ui";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { fetchBeranda } from "./lib/api";
import { AdminPage } from "./pages/AdminPage";
import { AkunPage } from "./pages/AkunPage";
import { AktivasiPage } from "./pages/AktivasiPage";
import { BerandaPage } from "./pages/BerandaPage";
import { DevPage } from "./pages/DevPage";
import { KamarDetailPage } from "./pages/KamarDetailPage";
import { KamarListPage } from "./pages/KamarListPage";
import { KasPage } from "./pages/KasPage";
import { KuitansiPublicPage } from "./pages/KuitansiPublicPage";
import { MasukPage } from "./pages/MasukPage";
import { PanduanBonusPage } from "./pages/PanduanBonusPage";

function OwnerWorkspace() {
  const { user, demoMode, serverDateIso, features } = useAuth();
  const [data, setData] = useState<DashboardBerandaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBeranda = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const result = await fetchBeranda();
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke server BantuKos. Pastikan server lokal aktif."
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBeranda();
  }, [loadBeranda]);

  const dateIso = data?.serverDateIso ?? serverDateIso;
  const dateLabel = dateIso ? formatDateId(dateIso) : "Hari Ini";

  return (
    <AppShell
      kosName={data?.kos.name ?? user?.kos?.name ?? "BantuKos"}
      dateLabel={dateLabel}
      ownerName={data?.owner.name ?? user?.name}
      totalRooms={data?.summary.totalRooms}
      demoMode={data?.demoMode ?? demoMode}
    >
      <Routes>
        <Route
          path="/"
          element={
            <BerandaPage
              data={data}
              loading={loading}
              error={error}
              onRetry={() => void loadBeranda(Boolean(data))}
            />
          }
        />
        <Route
          path="/kamar"
          element={<KamarListPage onRoomsChanged={() => void loadBeranda(true)} />}
        />
        <Route
          path="/kamar/:id"
          element={<KamarDetailPage onRoomsChanged={() => void loadBeranda(true)} />}
        />
        <Route
          path="/kas"
          element={<KasPage onCashChanged={() => void loadBeranda(true)} />}
        />
        <Route
          path="/akun"
          element={<AkunPage onProfileUpdated={() => void loadBeranda(true)} />}
        />
        <Route
          path="/panduan"
          element={features.bonuses ? <PanduanBonusPage /> : <Navigate to="/akun" replace />}
        />
        <Route
          path="/panduan/:slug"
          element={features.bonuses ? <PanduanBonusPage /> : <Navigate to="/akun" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-dvh px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Rute Kuitansi Publik tanpa login (FR-10) */}
      <Route path="/kuitansi/:kode" element={<KuitansiPublicPage />} />

      {/* Rute Aktivasi Pasca-Bayar & Pemulihan PIN selalu dapat dibuka */}
      <Route path="/aktivasi" element={<AktivasiPage />} />

      {/* Panel Kontrol Demo (aktif saat DEMO_MODE=true, FR-15) */}
      <Route path="/dev" element={<DevPage />} />

      {/* Rute Masuk */}
      <Route
        path="/masuk"
        element={
          user ? (
            <Navigate to={user.role === "ADMIN" ? "/admin" : "/"} replace />
          ) : (
            <MasukPage />
          )
        }
      />

      {/* Rute Khusus Admin */}
      <Route
        path="/admin/*"
        element={
          !user ? (
            <Navigate to="/masuk" replace />
          ) : user.role !== "ADMIN" ? (
            <Navigate to="/" replace />
          ) : (
            <AdminPage />
          )
        }
      />

      {/* Rute Khusus Pemilik Kos */}
      <Route
        path="/*"
        element={
          !user ? (
            <Navigate to="/masuk" replace />
          ) : user.role === "ADMIN" ? (
            <Navigate to="/admin" replace />
          ) : (
            <OwnerWorkspace />
          )
        }
      />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
