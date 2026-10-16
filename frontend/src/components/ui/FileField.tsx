import { Upload } from "lucide-react";

type FileFieldProps = {
  label: string;
  hint: string;
  accept: string;
  file: File | null;
  currentName?: string;
  disabled?: boolean;
  onChange: (file: File | null) => void;
};

const FileField = ({
  label,
  hint,
  accept,
  file,
  currentName,
  disabled,
  onChange,
}: FileFieldProps) => {
  return (
    <div className="flex flex-col gap-1.75">
      <span className="text-[13px] font-semibold text-ink">{label}</span>
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-action/40 bg-blue-soft/40 px-4 py-6 text-center focus-within:ring-2 focus-within:ring-action/30 has-disabled:cursor-not-allowed has-disabled:opacity-60">
        <Upload size={22} className="text-action" aria-hidden />
        <span className="text-sm font-semibold text-action">
          {file?.name ?? currentName ?? "Escolher arquivo"}
        </span>
        <span className="text-xs text-ink-muted">{hint}</span>
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        />
      </label>
    </div>
  );
};

export default FileField;
