type SkeletonProps = { className?: string };

// Ocupa o lugar do conteúdo enquanto carrega; o tamanho vem do className.
const Skeleton = ({ className = "" }: SkeletonProps) => (
  <span aria-hidden className={`skeleton block rounded-md ${className}`} />
);

export default Skeleton;
