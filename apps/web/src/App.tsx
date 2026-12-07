import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import type { DashboardBerandaResponse } from "@bantukos/shared";
import { AppShell, ToastProvider } from "./components/ui";
import { fetchBeranda } from "./lib/api";
import { BerandaPage } from "./pages/BerandaPage";
import { TahapBerikutnyaPage } from "./pages/TahapBerikutnyaPage";

function AppContent() {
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

  return (
    <AppShell
      kosName={data?.kos.name ?? "BantuKos"}
      monthLabel={data?.monthLabel ?? "Bulan Berjalan"}
      shortMonthLabel={data?.shortMonthLabel ?? "Bulan Ini"}
      ownerName={data?.owner.name}
      totalRooms={data?.summary.totalRooms}
      demoMode={data?.demoMode ?? true}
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
        <Route path="/kamar" element={<TahapBerikutnyaPage section="kamar" />} />
        <Route path="/kas" element={<TahapBerikutnyaPage section="kas" />} />
        <Route path="/akun" element={<TahapBerikutnyaPage section="akun" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </BrowserRouter>
  );
}
