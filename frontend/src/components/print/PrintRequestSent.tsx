import { Check } from "lucide-react";
import { useNavigate } from "react-router";
import {
  formatDateTime,
  formatPrice,
  formatPrintProtocol,
} from "../../lib/format";
import type { PrintRequest } from "../../types/print";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

const cardClass = "rounded-xl border border-line bg-card p-6";

type PrintRequestSentProps = { request: PrintRequest; onNew: () => void };

const PrintRequestSent = ({ request, onNew }: PrintRequestSentProps) => {
  const navigate = useNavigate();
  const protocol = formatPrintProtocol(request.id, request.createdAt);

  return (
    <>
      <section className={`${cardClass} flex flex-col gap-4`}>
        <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <Check size={26} aria-hidden />
        </span>
        <h2 className="text-[26px] leading-[1.3] font-bold text-ink">
          Solicitação enviada. Agora é com a gente!
        </h2>
        <p className="text-[15px] text-ink-muted">
          Recebemos o pedido de {request.quantity}{" "}
          {request.quantity === 1 ? "unidade" : "unidades"}. A equipe vai
          validar o arquivo e enviar a cotação com preço final e frete.
          Acompanhe em “Minhas impressões”.
        </p>
      </section>

      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">Pedido {protocol}</h2>
        <div>
          <Badge tone="warning">Aguardando cotação</Badge>
        </div>
        <dl className="flex flex-col gap-3 text-[13px]">
          <div className="flex justify-between">
            <dt className="text-ink-muted">Enviado em</dt>
            <dd className="text-ink">{formatDateTime(request.createdAt)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">Estimativa</dt>
            <dd className="text-ink">
              {formatPrice(request.estimatedPriceCents)}
            </dd>
          </div>
          {request.shippingCents > 0 && (
            <div className="flex justify-between">
              <dt className="text-ink-muted">
                Frete
                {request.shippingDays
                  ? ` • até ${request.shippingDays} dias úteis`
                  : ""}
              </dt>
              <dd className="text-ink">{formatPrice(request.shippingCents)}</dd>
            </div>
          )}
        </dl>
        <p className="text-[13px] whitespace-pre-line text-ink-muted">
          Entrega: {request.shippingAddress}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => navigate("/impressoes")}>
            Ver minhas impressões
          </Button>
          <Button variant="secondary" onClick={onNew}>
            Nova impressão
          </Button>
        </div>
      </section>
    </>
  );
};

export default PrintRequestSent;
