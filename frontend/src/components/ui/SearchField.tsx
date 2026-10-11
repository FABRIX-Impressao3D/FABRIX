import { Search } from "lucide-react";
import type { ComponentProps } from "react";

const SearchField = ({ className = "", ...props }: ComponentProps<"input">) => {
  return (
    <label
      className={`flex h-11 items-center gap-2.5 rounded-lg bg-page px-4 text-ink-muted ${className}`}
    >
      <Search size={20} aria-hidden />
      <input
        type="search"
        className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted"
        {...props}
      />
    </label>
  );
};

export default SearchField;
