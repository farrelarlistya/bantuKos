import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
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
    <div className="min-h-dvh bg-bg-page text-ink-primary md:flex">
      {/* Desktop / Tablet One UI 8 Seamless Navigation Rail (>= 768px) */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:bg-bg-page md:px-4 md:py-6">
        <div className="flex items-center gap-3 px-2 pb-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-card p-1.5 shadow-card ring-1 ring-border-strong/60">
            <img
              src="/brand/bantukos-mark.png"
              alt="Logo BantuKos"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <img
              src="/brand/bantukos-wordmark.png"
              alt="BantuKos"
              className="h-[22px] w-auto max-w-[136px] object-contain object-left"
            />
            <p className="mt-0.5 truncate text-[13px] font-medium text-ink-secondary">
              {kosName}
            </p>
          </div>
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
                      ? "bg-bg-card font-bold tracking-[-0.01em] text-brand-forest shadow-card"
                      : "font-medium text-ink-secondary hover:bg-bg-card/60 hover:text-ink-primary"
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
          <div className="mt-4 rounded-[22px] bg-bg-card p-4 shadow-card">
            <p className="text-xs font-bold tracking-[0.02em] text-status-warning">
              Mode Demo Aktif
            </p>
            <p className="mt-0.5 text-[13px] font-medium text-ink-secondary">
              {ownerName ? ownerName : "Akun Demo"}
              {typeof totalRooms === "number" ? ` · ${totalRooms} Kamar` : ""}
            </p>
          </div>
        ) : null}
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Minimal One UI 8 Top Utility Strip (< 768px) */}
        <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-1 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-card p-1.5 shadow-card ring-1 ring-border-strong/60">
              <img
                src="/brand/bantukos-mark.png"
                alt="Logo BantuKos"
                className="h-full w-full object-contain"
              />
            </div>
            <img
              src="/brand/bantukos-wordmark.png"
              alt="BantuKos"
              className="h-[19px] w-auto object-contain"
            />
          </div>

          <span className="shrink-0 rounded-full bg-bg-card px-3.5 py-2 text-xs font-semibold tracking-[0.015em] text-ink-secondary shadow-card">
            {dateLabel}
          </span>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 pt-2 pb-28 md:px-8 md:py-7">
          {children}
        </main>

        {/* Iconic One UI 8 Floating Pill Bottom Navigation Bar (< 768px) */}
        <nav
          aria-label="Navigasi bawah"
          className="pointer-events-none fixed inset-x-4 bottom-4 z-30 md:hidden"
        >
          <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-4 gap-1 rounded-full border border-border-strong/80 bg-bg-card/95 p-1.5 shadow-floating-nav backdrop-blur-md">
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
