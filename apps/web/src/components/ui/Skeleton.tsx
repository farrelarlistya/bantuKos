export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-border-ledger/80 ${className}`}
    />
  );
}

export function RoomCardSkeleton() {
  return (
    <div className="rounded-xl border border-border-ledger bg-bg-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-6 w-24" />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-5 w-28" />
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <SkeletonBlock className="h-11 w-full rounded-lg" />
        <SkeletonBlock className="h-11 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat ringkasan kos" className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <div className="rounded-xl border border-border-ledger bg-bg-card p-4">
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="mt-2 h-7 w-24" />
          <SkeletonBlock className="mt-2 h-3.5 w-28" />
        </div>
        <div className="rounded-xl border border-border-ledger bg-bg-card p-4">
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="mt-2 h-7 w-20" />
          <SkeletonBlock className="mt-2 h-3.5 w-28" />
        </div>
        <div className="col-span-2 rounded-xl bg-bg-dark p-4 md:col-span-1">
          <SkeletonBlock className="h-4 w-28 bg-white/15" />
          <SkeletonBlock className="mt-2 h-7 w-32 bg-white/20" />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-6 w-48" />
        <SkeletonBlock className="h-4 w-16" />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4">
        <RoomCardSkeleton />
        <RoomCardSkeleton />
        <RoomCardSkeleton />
        <RoomCardSkeleton />
      </div>
    </div>
  );
}
