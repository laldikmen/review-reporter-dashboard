// Shown while the Overview renders (in practice: on a slow first visit in
// development, since the page is static). The shapes follow the page layout.
import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function OverviewLoading() {
  return (
    <LoadingRegion label="Loading overview…" className="pt-16 lg:pt-18">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div>
            <Skeleton className="h-10 w-64 rounded-pill" />
            <Skeleton className="mt-3 h-4 w-44 rounded-pill" />
          </div>
          <Skeleton className="h-20 rounded-card" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-12 lg:gap-6">
            <Skeleton className="h-36 rounded-tile lg:col-span-7 lg:h-52" />
            <Skeleton className="h-36 rounded-tile lg:col-span-5 lg:h-52" />
            <Skeleton className="h-36 rounded-tile lg:col-span-4 lg:h-44" />
            <Skeleton className="h-36 rounded-tile lg:col-span-4 lg:h-44" />
            <Skeleton className="col-span-2 h-28 rounded-tile lg:col-span-4 lg:h-44" />
          </div>
          <div className="flex flex-col gap-3 rounded-card border border-line p-6">
            {[90, 60, 45, 40, 30].map((width) => (
              <div key={width} className="flex items-center gap-4">
                <Skeleton className="h-3 w-28 rounded-pill" />
                <Skeleton
                  className="h-3 rounded-pill"
                  style={{ width: `${width}%` }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6 max-xl:hidden">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-36 rounded-card" />
          <Skeleton className="h-36 rounded-card" />
        </div>
      </div>
    </LoadingRegion>
  );
}
