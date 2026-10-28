import { Check } from "lucide-react";
import type { ComponentProps } from "react";

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { label: string };

const Checkbox = ({ label, ...props }: CheckboxProps) => {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
      <span className="relative flex size-4.5 shrink-0">
        <input
          type="checkbox"
          className="peer size-full cursor-pointer appearance-none rounded-sm border border-line bg-card checked:border-action checked:bg-action focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
          {...props}
        />
        <Check
          size={13}
          strokeWidth={3}
          aria-hidden
          className="pointer-events-none absolute inset-0 m-auto text-white opacity-0 peer-checked:opacity-100 transition-opacity duration-150"
        />
      </span>
      {label}
    </label>
  );
};

export default Checkbox;
