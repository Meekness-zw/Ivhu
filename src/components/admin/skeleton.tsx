export function AdminSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-white" />
      <div className="h-72 animate-pulse rounded-[28px] bg-white" />
      <div className="h-48 animate-pulse rounded-[28px] bg-white" />
    </div>
  );
}
