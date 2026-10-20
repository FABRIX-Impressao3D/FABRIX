import { formatDateTime, formatPrice } from "../../lib/format";
import {
  finishLabel,
  formatSizeMm,
  formatVolumeCm3,
  materialName,
  printFileName,
} from "../../lib/printOptions";
import type { PrintRequest } from "../../types/print";

const PrintRequestSummary = ({ request }: { request: PrintRequest }) => {
  const rows = [
    {
      label: "Material e cor",
      value: `${materialName(request.material)} • ${request.color}`,
    },
    { label: "Acabamento", value: finishLabel(request.layerHeightMm) },
    { label: "Preenchimento", value: `${request.infillPercentage}%` },
    ...(request.finalSizeMm
      ? [
          {
            label: "Tamanho final",
            value: `${formatSizeMm(request.finalSizeMm)} (${request.scalePercent.toLocaleString("pt-BR")}%)`,
          },
        ]
      : []),
    ...(request.volumeCm3 !== null
      ? [{ label: "Volume por peça", value: formatVolumeCm3(request.volumeCm3) }]
      : []),
    {
      label: "Quantidade",
      value: `${request.quantity} ${request.quantity === 1 ? "unidade" : "unidades"}`,
    },
  ];

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
      <h2 className="text-xl font-semibold text-ink">Resumo de impressão</h2>
      <p className="text-[15px] font-semibold text-ink">
        {printFileName(request)}
      </p>

      <dl className="flex flex-col gap-3 text-[13px]">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="text-right text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>

      {request.notes && (
        <p className="text-[13px] text-ink-muted">
          Observações: {request.notes}
        </p>
      )}

      <div className="h-px bg-line" />

      <dl className="flex flex-col gap-3 text-[13px]">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Estimativa inicial</dt>
          <dd className="text-ink">
            {formatPrice(request.estimatedPriceCents)}
          </dd>
        </div>
        {request.quotedPriceCents !== null && (
          <>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Impressão (cotação)</dt>
              <dd className="text-ink">
                {formatPrice(request.quotedPriceCents)}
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
                <dd className="text-ink">
                  {formatPrice(request.shippingCents)}
                </dd>
              </div>
            )}
            <div className="flex justify-between text-ink">
              <dt className="font-semibold">
                {request.paidAt ? "Total pago" : "Total a pagar"}
              </dt>
              <dd className="text-[17px] font-bold">
                {formatPrice(
                  request.totalCents ??
                    request.quotedPriceCents + request.shippingCents,
                )}
              </dd>
            </div>
          </>
        )}
      </dl>

      {request.paidAt && (
        <p className="text-xs text-ink-muted">
          Pago em {formatDateTime(request.paidAt)}.
        </p>
      )}
      {request.refundedAt && (
        <p className="text-xs font-semibold text-warning">
          Valor estornado em {formatDateTime(request.refundedAt)}.
        </p>
      )}
    </section>
  );
};

export default PrintRequestSummary;
