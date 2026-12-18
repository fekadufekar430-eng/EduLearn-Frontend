export function SkeletonLine({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/75 ${className}`} />;
}

export function StatCardSkeleton({ count = 4 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-start justify-between rounded-xl border border-slate-200/80 bg-white p-4"
        >
          <div className="w-2/3 space-y-2">
            <SkeletonLine className="h-3 w-24" />
            <SkeletonLine className="h-7 w-16" />
          </div>
          <SkeletonLine className="h-9 w-9 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 6 }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <div className="border-b border-slate-200/80 bg-slate-50/80 px-4 py-3">
        <SkeletonLine className="h-3 w-1/3" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid gap-4 px-4 py-3.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, cIdx) => (
              <SkeletonLine key={cIdx} className="h-3.5 w-4/5" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CourseCardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
        >
          <SkeletonLine className="h-36 w-full rounded-none" />
          <div className="space-y-2.5 p-4">
            <SkeletonLine className="h-3 w-20" />
            <SkeletonLine className="h-4 w-5/6" />
            <SkeletonLine className="h-3 w-2/3" />
            <div className="flex justify-between border-t border-slate-100 pt-3">
              <SkeletonLine className="h-3 w-16" />
              <SkeletonLine className="h-3 w-12" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}