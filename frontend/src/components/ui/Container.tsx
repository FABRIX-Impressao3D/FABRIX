import type { ComponentProps } from "react";

const Container = ({ className = "", ...props }: ComponentProps<"div">) => {
  return (
    <div className={`mx-auto w-full max-w-360 px-20 ${className}`} {...props} />
  );
};

export default Container;
