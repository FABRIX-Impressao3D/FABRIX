import { useEffect, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
};

// <dialog> nativo (foco preso e Esc) com entrada e saída animadas no CSS.
const Dialog = ({
  open,
  onClose,
  labelledBy,
  className = "",
  children,
}: DialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // Esc: quem decide fechar é o pai (ele pode estar ocupado salvando).
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={[
        "m-auto w-full rounded-xl border border-line bg-card p-7 text-ink",
        "scale-95 opacity-0 transition-[opacity,scale,display,overlay] transition-discrete duration-200 ease-out-soft",
        "open:scale-100 open:opacity-100 starting:open:scale-95 starting:open:opacity-0",
        "backdrop:bg-navy/50 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-200",
        "open:backdrop:opacity-100 starting:open:backdrop:opacity-0",
        className,
      ].join(" ")}
    >
      {children}
    </dialog>
  );
};

export default Dialog;
