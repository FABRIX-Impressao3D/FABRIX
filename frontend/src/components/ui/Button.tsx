import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary";
type Size = "md" | "sm";

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  fullWidth?: boolean;
};

const variants: Record<Variant, string> = {
  primary: "border-action bg-action text-white hover:bg-action/90",
  secondary: "border-line bg-card text-navy hover:bg-page",
};

const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-sm",
  sm: "h-[38px] px-3.5 text-[13px]",
};

const Button = ({
  variant = "primary",
  size = "md",
  icon,
  fullWidth = false,
  type = "button",
  className = "",
  children,
  ...props
}: ButtonProps) => {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-2.5 rounded-lg border font-semibold whitespace-nowrap",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97] disabled:active:scale-100",
        variants[variant],
        sizes[size],
        fullWidth ? "w-full" : "",
        className,
      ].join(" ")}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
};

export default Button;
