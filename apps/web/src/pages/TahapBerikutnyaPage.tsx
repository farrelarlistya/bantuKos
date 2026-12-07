import { useNavigate } from "react-router-dom";
import { BookOpen, DoorOpen, User } from "lucide-react";
import { EmptyState } from "../components/ui";

export interface TahapBerikutnyaPageProps {
  section: "kamar" | "kas" | "akun";
}

const SECTION_COPY = {
  kamar: {
    icon: DoorOpen,
    title: "Daftar lengkap 12 kamar dan kelola penghuni disiapkan pada Tahap M2.",
  },
  kas: {
    icon: BookOpen,
    title: "Buku Kas Kos permanen dan catat pengeluaran disiapkan pada Tahap M3.",
  },
  akun: {
    icon: User,
    title: "Profil kos, ubah PIN 6 angka, dan perpanjangan paket disiapkan pada Tahap M2.",
  },
} as const;

export function TahapBerikutnyaPage({ section }: TahapBerikutnyaPageProps) {
  const navigate = useNavigate();
  const item = SECTION_COPY[section];
  const Icon = item.icon;

  return (
    <EmptyState
      icon={<Icon className="h-6 w-6" />}
      title={item.title}
      actionLabel="Kembali ke Beranda"
      onAction={() => navigate("/")}
    />
  );
}
