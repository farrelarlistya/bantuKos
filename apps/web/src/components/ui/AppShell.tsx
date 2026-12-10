import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { BookOpen, DoorOpen, Home, User } from "lucide-react";

export interface AppShellProps {
  kosName: string;
  dateLabel: string;
  ownerName?: string;
  totalRooms?: number;
  demoMode?: boolean;
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: "/", label: "Beranda", desktopLabel: "Beranda", icon: Home, end: true },
  { to: "/kamar", label: "Kamar", desktopLabel: "Kamar", icon: DoorOpen, end: false },
  { to: "/kas", label: "Kas", desktopLabel: "Buku Kas Kos", icon: BookOpen, end: false },
  { to: "/akun", label: "Akun", desktopLabel: "Akun & Kos", icon: User, end: false },
] as const;

export function AppShell({
  kosName,
  dateLabel,
  ownerName,
  totalRooms,
  demoMode = false,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-dvh text-ink-primary md:flex">
      {/* Desktop / Tablet One UI 8 Frosted Glass Sidebar (>= 768px) */}
      <aside className="glass-sidebar hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:px-4 md:py-6">
        <div className="px-2 pb-5">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-6 w-auto max-w-[148px] object-contain object-left"
          />
          <p className="mt-1 truncate text-[13px] font-medium text-ink-secondary">
            {kosName}
          </p>
        </div>

        <nav aria-label="Menu utama" className="mt-1 flex flex-1 flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label =
              item.to === "/kamar" && typeof totalRooms === "number"
                ? `${item.desktopLabel} (${totalRooms})`
                : item.desktopLabel;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-12 items-center gap-3 rounded-full px-4.5 text-[15px] transition-all ${
                    isActive
                      ? "glass-pill font-bold tracking-[-0.01em] text-brand-forest"
                      : "font-medium text-ink-secondary hover:bg-white/45 hover:text-ink-primary"
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        {demoMode ? (
          <Link
            to="/dev"
            className="glass-card mt-4 block rounded-[22px] p-4 transition-colors hover:bg-white/80"
          >
            <p className="text-xs font-bold tracking-[0.02em] text-status-warning">
              Mode Demo Aktif · Buka /dev
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-ink-secondary">
              {ownerName ? ownerName : "Akun Demo"}
              {typeof totalRooms === "number" ? ` · ${totalRooms} Kamar` : ""}
            </p>
          </Link>
        ) : null}
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Minimal One UI 8 Top Utility Strip (< 768px) */}
        <header className="safe-top flex items-center justify-between gap-3 px-4 pb-1 md:hidden">
          <img
            src="/brand/bantukos-wordmark.png"
            alt="BantuKos"
            className="h-[22px] w-auto object-contain"
          />

          <span className="glass-pill shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold tracking-[0.015em] text-ink-secondary">
            {dateLabel}
          </span>
        </header>

        {/* Main Workspace */}
        <main className="safe-main-pb mx-auto w-full max-w-5xl flex-1 px-3.5 pt-2 md:px-8 md:py-7">
          {children}
        </main>

        {/* Iconic One UI 8 Floating Pill Bottom Navigation Bar (< 768px) */}
        <nav
          aria-label="Navigasi bawah"
          className="safe-bottom-nav pointer-events-none fixed inset-x-4 z-30 md:hidden"
        >
          <div className="glass-nav pointer-events-auto mx-auto grid max-w-md grid-cols-4 gap-1 rounded-full p-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 text-xs transition-all ${
                      isActive
                        ? "bg-brand-forest-soft font-bold text-brand-forest"
                        : "font-medium text-ink-secondary hover:bg-bg-page hover:text-ink-primary"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className="h-[18px] w-[18px]"
                        strokeWidth={isActive ? 2.1 : 1.75}
                      />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
