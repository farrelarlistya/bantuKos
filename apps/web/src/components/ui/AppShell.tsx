import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { BookOpen, DoorOpen, Home, User } from "lucide-react";

export interface AppShellProps {
  kosName: string;
  monthLabel: string;
  shortMonthLabel: string;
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
  monthLabel,
  shortMonthLabel,
  ownerName,
  totalRooms,
  demoMode = false,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-bg-page text-ink-primary md:flex">
      {/* Desktop Left Sidebar (>= 768px) */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-62 md:shrink-0 md:flex-col md:border-r md:border-border-ledger md:bg-bg-card md:px-4 md:py-6">
        <div className="flex items-center gap-2.5 border-b border-border-ledger pb-4">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-forest font-display text-sm font-bold text-ink-on-dark"
          >
            BK
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-[17px] font-semibold leading-tight text-ink-primary">
              BantuKos
            </p>
            <p className="truncate text-[13px] text-ink-secondary">{kosName}</p>
          </div>
        </div>

        <nav aria-label="Menu utama" className="mt-4 flex flex-1 flex-col gap-1.5">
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
                  `flex min-h-11 items-center gap-3 rounded-[10px] px-3.5 text-[15px] transition-colors ${
                    isActive
                      ? "bg-brand-forest-soft font-semibold text-brand-forest"
                      : "font-medium text-ink-secondary hover:bg-bg-surface hover:text-ink-primary"
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        {demoMode ? (
          <div className="mt-4 rounded-[10px] border border-status-warning-border bg-status-warning-bg p-3">
            <p className="text-xs font-semibold text-status-warning">Mode Demo Aktif</p>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              {ownerName ? `${ownerName}` : "Akun Demo"}
              {typeof totalRooms === "number" ? ` · ${totalRooms} Kamar` : ""}
            </p>
          </div>
        ) : null}
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Compact Header (< 768px) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-ledger bg-bg-card px-4 md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-forest font-display text-sm font-bold text-ink-on-dark"
            >
              BK
            </div>
            <h1 className="truncate font-display text-xl font-semibold text-ink-primary">
              {kosName}
            </h1>
          </div>

          <span className="shrink-0 rounded-lg border border-border-ledger bg-bg-surface px-2.5 py-1.5 text-sm font-medium text-ink-secondary">
            {shortMonthLabel}
          </span>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-24 md:px-9 md:py-8">
          {/* Desktop Top Header Row */}
          <div className="mb-6 hidden items-center justify-between gap-4 md:flex">
            <h1 className="font-display text-[28px] font-semibold tracking-tight text-ink-primary">
              {kosName}
            </h1>
            <span className="rounded-lg border border-border-ledger bg-bg-surface px-3.5 py-2 text-sm font-medium text-ink-secondary">
              {monthLabel}
            </span>
          </div>

          {children}
        </main>

        {/* Mobile Fixed 4-Tab Bottom Navigation (< 768px) */}
        <nav
          aria-label="Navigasi bawah"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border-ledger bg-bg-card px-3 py-2 md:hidden"
        >
          <div className="grid grid-cols-4 gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex min-h-13 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-[13px] transition-colors ${
                      isActive
                        ? "bg-brand-forest-soft font-semibold text-brand-forest"
                        : "font-medium text-ink-secondary hover:bg-bg-surface hover:text-ink-primary"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className="h-1 w-6 rounded-full bg-brand-forest"
                        />
                      ) : (
                        <Icon className="h-[18px] w-[18px]" />
                      )}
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
