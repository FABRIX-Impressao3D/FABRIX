import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
};

const StatCard = ({ label, value, hint, icon: Icon }: StatCardProps) => {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] text-ink-muted">{label}</p>
        <Icon size={18} className="text-action" aria-hidden />
      </div>
      <p className="text-[32px] leading-none font-bold text-ink">
        {typeof value === "number" ? value.toLocaleString("pt-BR") : value}
      </p>
      <p className="text-xs text-ink-muted">{hint}</p>
    </div>
  );
};

export default StatCard;
