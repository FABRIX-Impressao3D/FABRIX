import type { ComponentProps } from "react";

type Tone = "blue" | "success" | "warning" | "neutral";

type BadgeProps = ComponentProps<"span"> & { tone?: Tone };

const tones: Record<Tone, string> = {
  blue: "bg-blue-soft text-action",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  neutral: "bg-page text-ink-muted",
};

const Badge = ({ tone = "blue", className = "", ...props }: BadgeProps) => {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1.25 text-xs font-semibold whitespace-nowrap ${tones[tone]} ${className}`}
      {...props}
    ></span>
  );
};

export default Badge;
