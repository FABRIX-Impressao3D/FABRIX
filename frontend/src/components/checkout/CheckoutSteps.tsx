import { Check } from "lucide-react";


const CHECKOUT_STEPS = [
  "Carrinho",
  "Dados e acesso",
  "Pagamento",
  "Confirmação",
];

type CheckoutStepsProps = {
  current: number;
  steps?: string[];
  label?: string;
};

const CheckoutSteps = ({
  current,
  steps = CHECKOUT_STEPS,
  label = "Etapas da compra",
}: CheckoutStepsProps) => {
  return (
    <nav aria-label={label}>
      <ol className="flex items-start justify-between rounded-xl border border-line bg-card px-25 py-4.5">
        {steps.map((name, index) => {
          const step = index + 1;
          const isCurrent = step === current;
          const isDone = step < current;

          return (
            <li
              key={name}
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center gap-2.5"
            >
              <span
                className={`flex size-7 items-center justify-center rounded-full text-xs font-semibold ${
                  isCurrent || isDone
                    ? "bg-action text-white"
                    : "bg-page text-ink-muted"
                }`}
              >
                {isDone ? (
                  <Check size={14} strokeWidth={3} aria-hidden />
                ) : (
                  step
                )}
              </span>

              <span
                className={`text-[13px] ${
                  isCurrent ? "font-semibold text-action" : "text-ink-muted"
                }`}
              >
                {name}
              </span>

              {step < steps.length && (
                <span aria-hidden className="h-px w-12.5 bg-line" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default CheckoutSteps;
