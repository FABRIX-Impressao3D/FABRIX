import type { ReactNode } from "react";

type SectionHeaderProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

const SectionHeader = ({ title, description, action }: SectionHeaderProps) => {
  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl leading-tight font-bold text-ink sm:text-[32px] sm:leading-[1.45]">
          {title}
        </h2>
        <p className="text-[15px] text-ink-muted">{description}</p>
      </div>
      {action}
    </div>
  );
};

export default SectionHeader;
