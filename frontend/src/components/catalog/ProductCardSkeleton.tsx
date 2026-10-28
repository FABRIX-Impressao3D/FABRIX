import Skeleton from "../ui/Skeleton";

const ProductCardSkeleton = () => (
  <div className="flex flex-col gap-2.5">
    <Skeleton className="h-55 rounded-xl" />
    <Skeleton className="h-3 w-1/3" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-6 w-1/2" />
    <Skeleton className="h-3 w-2/5" />
  </div>
);

export default ProductCardSkeleton;
