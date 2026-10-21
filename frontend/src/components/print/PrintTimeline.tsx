import { Check } from "lucide-react";
import { formatDateTime } from "../../lib/format";
import { PRINT_FLOW } from "../../lib/printStatus";
import type { PrintRequest } from "../../types/print";
import Badge from "../ui/Badge";

type TimelineRequest = Pick<PrintRequest, "status" | "createdAt" | "paidAt">;

const PrintTimeline = ({ request }: { request: TimelineRequest }) => {
  const currentIndex = PRINT_FLOW.findIndex(
    (step) => step.status === request.status,
  );

  // Só temos horário de quando foi recebida e paga.
  const dateOf = (status: string) =>
    status === "requested"
      ? request.createdAt
      : status === "paid"
        ? request.paidAt
        : null;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
      <h2 className="text-xl font-semibold text-ink">
        Etapas da sua impressão
      </h2>
      <ol className="flex flex-col gap-4">
        {PRINT_FLOW.map((step, index) => {
          const done = index < currentIndex || request.status === "delivered";
          const current =
            index === currentIndex && request.status !== "delivered";
          const date = dateOf(step.status);

          return (
            <li
              key={step.status}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-4"
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  done || current
                    ? "bg-action text-white"
                    : "border border-line text-ink-muted"
                }`}
              >
                {done ? (
                  <Check size={14} strokeWidth={3} aria-hidden />
                ) : (
                  index + 1
                )}
              </span>
              <div className="flex-1">
                <p
                  className={`text-sm font-semibold ${current ? "text-action" : "text-ink"}`}
                >
                  {step.label}
                </p>
                <p className="text-xs text-ink-muted">
                  {date && (done || current)
                    ? formatDateTime(date)
                    : done
                      ? "Concluída"
                      : current
                        ? "Em andamento"
                        : "Aguardando etapa anterior"}
                </p>
              </div>
              {current && <Badge>Etapa atual</Badge>}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default PrintTimeline;
