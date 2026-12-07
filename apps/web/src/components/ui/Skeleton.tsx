export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-full bg-bg-surface ${className}`}
    />
  );
}

export function RoomCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-5">
      <div className="flex items-center gap-3">
        <SkeletonBlock className="h-11 w-11 shrink-0 rounded-full" />
        <div className="space-y-2">
          <SkeletonBlock className="h-4 w-36" />
          <SkeletonBlock className="h-3.5 w-28" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
        <SkeletonBlock className="h-11 w-full rounded-full md:w-28" />
        <SkeletonBlock className="h-11 w-full rounded-full md:w-36" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat ringkasan kos" className="space-y-5">
      {/* Viewing Area Skeleton */}
      <div className="flex flex-col items-center gap-2 py-4 md:flex-row md:items-center md:justify-between md:py-1">
        <div className="flex flex-col items-center gap-2 md:items-start">
          <SkeletonBlock className="h-9 w-52" />
          <SkeletonBlock className="h-4 w-44" />
        </div>
        <SkeletonBlock className="hidden h-9 w-28 md:block" />
      </div>

      {/* Bento Widget Row Skeleton */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-3.5">
        <div className="bg-hero-ledger col-span-2 rounded-[28px] p-5 shadow-hero md:col-span-6">
          <SkeletonBlock className="h-4 w-28 bg-white/15" />
          <SkeletonBlock className="mt-3 h-10 w-36 bg-white/20" />
          <SkeletonBlock className="mt-5 h-2 w-full bg-white/15" />
        </div>
        <div className="col-span-1 rounded-[24px] bg-bg-card p-4 shadow-card md:col-span-3 md:rounded-[26px] md:p-5">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <SkeletonBlock className="mt-5 h-4 w-24" />
          <SkeletonBlock className="mt-2 h-3.5 w-20" />
        </div>
        <div className="col-span-1 rounded-[24px] bg-bg-card p-4 shadow-card md:col-span-3 md:rounded-[26px] md:p-5">
          <SkeletonBlock className="h-9 w-9 rounded-full" />
          <SkeletonBlock className="mt-5 h-4 w-24" />
          <SkeletonBlock className="mt-2 h-3.5 w-20" />
        </div>
      </div>

      {/* Grouped List Skeleton */}
      <div className="space-y-2">
        <SkeletonBlock className="ml-3 h-4 w-32" />
        <div className="divide-y divide-border-ledger overflow-hidden rounded-[26px] bg-bg-card shadow-card">
          <RoomCardSkeleton />
          <RoomCardSkeleton />
          <RoomCardSkeleton />
        </div>
      </div>
    </div>
  );
}
