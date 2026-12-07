import type { ReactNode } from "react";

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[26px] bg-bg-card px-6 py-10 text-center shadow-card">
      <div
        aria-hidden="true"
        className="flex h-13 w-13 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest"
      >
        {icon}
      </div>
      <p className="mt-3.5 text-base font-semibold text-ink-primary">{title}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-forest-soft px-6 text-sm font-semibold text-brand-forest transition-colors hover:bg-brand-forest hover:text-white"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
