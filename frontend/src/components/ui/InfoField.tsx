import type { ReactNode } from "react";

type InfoFieldProps = {
  label: string;
  children: ReactNode;
};

// Use dentro de um <dl>.
const InfoField = ({ label, children }: InfoFieldProps) => {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.75">
      <dt className="text-[13px] font-semibold text-ink">{label}</dt>
      <dd className="flex min-h-12 items-center rounded-lg border border-line bg-card p-3.5 text-sm text-ink">
        {children}
      </dd>
    </div>
  );
};

export default InfoField;
