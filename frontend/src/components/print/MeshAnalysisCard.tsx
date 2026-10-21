import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatSizeMm, formatVolumeCm3 } from "../../lib/printOptions";
import type { MeshAnalysis } from "../../types/print";

const MeshAnalysisCard = ({ analysis }: { analysis: MeshAnalysis }) => {
  const rows = [
    {
      label: "Dimensões do arquivo",
      value: formatSizeMm(analysis.boundingBoxMm),
    },
    { label: "Volume", value: formatVolumeCm3(analysis.volumeCm3) },
    {
      label: "Malha",
      value:
        analysis.watertight === null
          ? "Não verificada"
          : analysis.watertight
            ? "Fechada, pronta para fatiar"
            : "Com problemas",
    },
    {
      label: "Partes no arquivo",
      value: analysis.objectCount === null ? "—" : String(analysis.objectCount),
    },
  ];

  return (
    <section
      aria-label="Análise do arquivo"
      className="flex flex-col gap-3 rounded-lg border border-line bg-blue-soft p-4"
    >
      <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
        <CheckCircle2 size={16} className="text-action" aria-hidden />
        Arquivo analisado ({analysis.triangleCount.toLocaleString("pt-BR")}{" "}
        triângulos)
      </p>

      <dl className="flex flex-col gap-2 text-[13px]">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="text-right text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>

      {analysis.warnings.map((warning) => (
        <p
          key={warning.code}
          role="note"
          className="flex items-start gap-2 text-xs font-semibold text-warning"
        >
          <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />
          {warning.message}
        </p>
      ))}
    </section>
  );
};

export default MeshAnalysisCard;
