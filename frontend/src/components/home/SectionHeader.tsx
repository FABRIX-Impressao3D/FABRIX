import type { ReactNode } from "react";

type SectionHeaderProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

const SectionHeader = ({ title, description, action }: SectionHeaderProps) => {
  return (
    <div className="flex items-center justify-between gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-[32px] leading-[1.45] font-bold text-ink">
          {title}
        </h2>
        <p className="text-[15px] text-ink-muted">{description}</p>
      </div>
      {action}
    </div>
  );
};

export default SectionHeader;
