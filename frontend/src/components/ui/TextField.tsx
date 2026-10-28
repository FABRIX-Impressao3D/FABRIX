import { useId, type ComponentProps, type ReactNode } from "react";

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  icon?: ReactNode;
};

const TextField = ({ label, icon, id, ...props }: TextFieldProps) => {
  const generateId = useId();
  const inputId = id ?? generateId;

  return (
    <div className="flex flex-col gap-1.75">
      <label htmlFor={inputId} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      <div className="flex min-h-12 items-center gap-2.5 rounded-lg border border-line bg-card p-3.5 focus-within:border-action focus-within:ring-2 focus-within:ring-action/20 transition-[border-color,box-shadow] duration-150">
        <input
          id={inputId}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
          {...props}
        />
        {icon}
      </div>
    </div>
  );
};

export default TextField;
