import type { ReactNode } from "react";

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-border-ledger bg-bg-card px-5 py-8 text-center shadow-card">
      <div
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-forest-soft text-brand-forest"
      >
        {icon}
      </div>
      <p className="mt-3 text-base font-medium text-ink-primary">{title}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-forest-border bg-brand-forest-soft px-5 text-sm font-semibold text-brand-forest hover:bg-brand-forest hover:text-white"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
