import { Info } from "lucide-react";
import { formatPrice } from "../../lib/format";
import {
  finishLabel,
  formatSizeMm,
  MATERIALS,
  materialName,
} from "../../lib/printOptions";
import type {
  PrintConfig,
  PrintEstimate,
  PrintSource,
  ShippingQuote,
} from "../../types/print";
import Notice from "../ui/Notice";

const cardClass = "rounded-xl border border-line bg-card p-6";

type PrintSummaryProps = {
  source: PrintSource | null;
  config: PrintConfig;
  estimate?: PrintEstimate;
  loading: boolean;
  error?: string;
  shipping?: ShippingQuote | null;
};

const PrintSummary = ({
  source,
  config,
  estimate,
  loading,
  error,
  shipping,
}: PrintSummaryProps) => {
  const name = source?.kind === "model" ? source.model.title : source?.fileName;

  const rows = [
    {
      label: "Material e cor",
      value: `${materialName(config.material)} • ${config.color}`,
    },
    { label: "Acabamento", value: finishLabel(config.layerHeightMm) },
    { label: "Preenchimento", value: `${config.infillPercentage}%` },
    ...(estimate?.scale
      ? [
          {
            label: "Tamanho final",
            value: `${formatSizeMm(estimate.scale.finalSizeMm)} (${estimate.scale.scalePercent.toLocaleString("pt-BR")}%)`,
          },
        ]
      : []),
    {
      label: "Quantidade",
      value: `${config.quantity} ${config.quantity === 1 ? "unidade" : "unidades"}`,
    },
  ];

  return (
    <aside className="flex flex-col gap-6">
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">Resumo de impressão</h2>
        <p className="text-[15px] font-semibold text-ink">{name}</p>

        <dl className="flex flex-col gap-3 text-[13px]">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4">
              <dt className="text-ink-muted">{row.label}</dt>
              <dd className="text-right text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="h-px bg-line" />

        {error && (
          <p role="alert" className="text-xs font-semibold text-warning">
            {error}
          </p>
        )}

        {estimate ? (
          <dl
            aria-busy={loading}
            className={`flex flex-col gap-3 text-[13px] ${loading ? "opacity-60" : ""}`}
          >
            <div className="flex justify-between">
              <dt className="text-ink-muted">
                {config.quantity} × {formatPrice(estimate.unitPriceCents)}
              </dt>
              <dd className="text-ink">
                {formatPrice(estimate.unitPriceCents * config.quantity)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Taxa de preparação</dt>
              <dd className="text-ink">
                {formatPrice(estimate.setupFeeCents)}
              </dd>
            </div>
            {shipping && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">
                  Frete • até {shipping.deliveryDays} dias úteis
                </dt>
                <dd className="text-ink">{formatPrice(shipping.priceCents)}</dd>
              </div>
            )}
            <div className="h-px bg-line" />
            <div className="flex justify-between text-ink">
              <dt className="font-semibold">Total estimado</dt>
              <dd className="text-[17px] font-bold">
                {formatPrice(
                  estimate.estimatedPriceCents + (shipping?.priceCents ?? 0),
                )}
              </dd>
            </div>
          </dl>
        ) : (
          !error && (
            <p role="status" className="text-[13px] text-ink-muted">
              {loading
                ? "Calculando estimativa..."
                : "Ajuste a configuração para ver o preço."}
            </p>
          )
        )}
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Orçamento estimado"
      >
        O valor final é confirmado pela equipe na cotação, depois da validação
        técnica do arquivo. O frete é calculado pela região de entrega.
      </Notice>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">
          A escolha do material
        </h2>
        <p className="text-[13px] text-ink-muted">
          {MATERIALS[config.material].description} Consulte a equipe se a peça
          exigir carga ou segurança estrutural.
        </p>
      </section>
    </aside>
  );
};

export default PrintSummary;
