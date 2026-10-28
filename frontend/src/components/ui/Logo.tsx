import { Box } from "lucide-react";
import { Link } from "react-router";

type LogoProps = { tone?: "dark" | "light" };

const Logo = ({ tone = "dark" }: LogoProps) => {
  return (
    <Link
      viewTransition
      to="/"
      aria-label="Fabrix, página inicial"
      className="flex items-center gap-2.5"
    >
      <span className="flex size-8.5 items-center justify-center rounded-lg bg-action text-white">
        <Box size={23} aria-hidden />
      </span>
      <span
        className={`text-7.5 leading-[1.45] font-bold ${tone === "dark" ? "text-navy" : "text-white"}`}
      >
        fabrix
      </span>
    </Link>
  );
};

export default Logo;
