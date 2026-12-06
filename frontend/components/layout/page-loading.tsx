import { Skeleton } from "@/components/ui/feedback";

export function PageLoading({ label }: { label: string }) {
  return (
    <div className="px-3 pt-3 sm:px-5 sm:pt-4" aria-busy="true" aria-label={label}>
      <Skeleton className="h-16 rounded-t-[var(--radius-frame)] rounded-b-none" />
      <div className="mx-auto mt-6 max-w-7xl space-y-5 px-3">
        <Skeleton className="h-48 rounded-3xl" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
