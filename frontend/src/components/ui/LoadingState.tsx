import type { ReactNode } from "react";

type LoadingStateProps = {
  label: string;
  className?: string;
  children: ReactNode;
};

// Os blocos são decorativos; o leitor de tela ouve só o texto.
const LoadingState = ({
  label,
  className = "",
  children,
}: LoadingStateProps) => (
  <div role="status" aria-live="polite" className={className}>
    <span className="sr-only">{label}</span>
    {children}
  </div>
);

export default LoadingState;
