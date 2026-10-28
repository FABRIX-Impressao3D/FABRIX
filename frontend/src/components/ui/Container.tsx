import type { ComponentProps } from "react";

// Margem lateral do Figma (80px) só no desktop; no celular, 16px.
const Container = ({ className = "", ...props }: ComponentProps<"div">) => {
  return (
    <div
      className={`mx-auto w-full max-w-360 px-4 sm:px-8 lg:px-20 ${className}`}
      {...props}
    />
  );
};

export default Container;
