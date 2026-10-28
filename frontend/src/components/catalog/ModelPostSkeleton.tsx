import Skeleton from "../ui/Skeleton";

const ModelPostSkeleton = () => (
  <div className="flex flex-col gap-5 rounded-xl border border-line bg-card p-4 sm:p-6">
    <div className="flex items-center gap-3.5">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
    <div className="flex flex-col gap-3.5 rounded-xl border border-line p-3">
      <Skeleton className="h-55 rounded-xl" />
      <Skeleton className="h-3 w-1/4" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-6 w-1/3" />
    </div>
    <Skeleton className="h-3.5 w-full" />
    <Skeleton className="h-3.5 w-4/5" />
  </div>
);

export default ModelPostSkeleton;
