import type { ReactNode } from "react";

type NoticeProps = {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  compact?: boolean;
};

const Notice = ({ icon, title, children, compact = false }: NoticeProps) => {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg bg-blue-soft ${compact ? "p-4" : "p-4.5"}`}
    >
      <span className="shrink-0">{icon}</span>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-[13px] text-ink-muted">{children}</p>
      </div>
    </div>
  );
};

export default Notice;
