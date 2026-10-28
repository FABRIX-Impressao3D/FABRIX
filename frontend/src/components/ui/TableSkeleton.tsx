import LoadingState from "./LoadingState";
import Skeleton from "./Skeleton";

type TableSkeletonProps = {
  label: string;
  rows?: number;
  columns?: number;
};

const TableSkeleton = ({ label, rows = 5, columns = 5 }: TableSkeletonProps) => {
  const cells = Array.from({ length: columns - 1 }, (_, index) => index);

  return (
    <LoadingState label={label}>
      <div className="flex gap-6 bg-page px-4 py-3.5">
        <Skeleton className="h-3 flex-2" />
        {cells.map((cell) => (
          <Skeleton key={cell} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          className="flex items-center gap-6 border-t border-line px-4 py-4"
        >
          <div className="flex flex-2 items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          {cells.map((cell) => (
            <Skeleton key={cell} className="h-3.5 flex-1" />
          ))}
        </div>
      ))}
    </LoadingState>
  );
};

export default TableSkeleton;