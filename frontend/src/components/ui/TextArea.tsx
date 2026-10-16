import { useId, type ComponentProps } from "react";

type TextAreaProps = ComponentProps<"textarea"> & { label: string };

const TextArea = ({ label, id, ...props }: TextAreaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.75">
      <label htmlFor={textareaId} className="text-[13px] font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={textareaId}
        rows={5}
        className="rounded-lg border border-line bg-card p-3.5 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-action focus:ring-2 focus:ring-action/20 disabled:opacity-60"
        {...props}
      />
    </div>
  );
};

export default TextArea;