import { Skeleton } from "@/components/ui/skeleton";

export function PageLoading({ variant = "grid" }: { variant?: "grid" | "list" | "reader" | "form" }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64" />
      {variant === "grid" && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      )}
      {variant === "list" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-21 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-2xl" />
        </>
      )}
      {variant === "reader" && <Skeleton className="mx-auto h-96 max-w-3xl rounded-2xl" />}
      {variant === "form" && <Skeleton className="h-96 rounded-2xl" />}
    </div>
  );
}
