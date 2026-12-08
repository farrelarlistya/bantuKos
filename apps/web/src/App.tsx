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
import { KamarDetailPage } from "./pages/KamarDetailPage";
import { KamarListPage } from "./pages/KamarListPage";
import { MasukPage } from "./pages/MasukPage";
import { TahapBerikutnyaPage } from "./pages/TahapBerikutnyaPage";

function OwnerWorkspace() {
  const { user, demoMode, serverDateIso } = useAuth();
  const [data, setData] = useState<DashboardBerandaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBeranda = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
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
              onRetry={loadBeranda}
            />
          }
        />
        <Route
          path="/kamar"
          element={<KamarListPage onRoomsChanged={() => void loadBeranda()} />}
        />
        <Route
          path="/kamar/:id"
          element={<KamarDetailPage onRoomsChanged={() => void loadBeranda()} />}
        />
        <Route path="/kas" element={<TahapBerikutnyaPage section="kas" />} />
        <Route
          path="/akun"
          element={<AkunPage onProfileUpdated={() => void loadBeranda()} />}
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
      <div className="min-h-dvh bg-bg-page px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Rute Aktivasi Pasca-Bayar & Pemulihan PIN selalu dapat dibuka */}
      <Route path="/aktivasi" element={<AktivasiPage />} />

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
