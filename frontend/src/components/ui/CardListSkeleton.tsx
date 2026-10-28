import LoadingState from "./LoadingState";
import Skeleton from "./Skeleton";

type CardListSkeletonProps = { label: string; count?: number };

const CardListSkeleton = ({ label, count = 3 }: CardListSkeletonProps) => (
  <LoadingState label={label} className="flex flex-col gap-6">
    {Array.from({ length: count }, (_, index) => (
      <div
        key={index}
        className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="flex items-center gap-4 border-t border-line pt-4">
          <Skeleton className="size-14 shrink-0 rounded-lg" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
    ))}
  </LoadingState>
);

export default CardListSkeleton;
