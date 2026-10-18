import { Box } from "lucide-react";
import { formatFileSize } from "../../lib/format";
import type { PrintSource } from "../../types/print";

const cardClass = "rounded-xl border border-line bg-card p-6";

const PrintSourcePreview = ({ source }: { source: PrintSource | null }) => {
  const thumbnail = source?.kind === "model" ? source.model.thumbnailUrl : null;
  const name = source?.kind === "model" ? source.model.title : source?.fileName;

  return (
    <aside className="flex flex-col gap-6">
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">Arquivo selecionado</h2>

        <div className="flex aspect-4/3 items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
          {thumbnail ? (
            <img src={thumbnail} alt="" className="size-full object-cover" />
          ) : (
            <Box size={48} className="text-action/40" aria-hidden />
          )}
        </div>

        {source ? (
          <div className="flex flex-col gap-1">
            <p className="text-[15px] font-semibold text-ink">{name}</p>
            <p className="text-[13px] text-ink-muted">
              {source.kind === "model"
                ? "Modelo adquirido na sua conta"
                : `Arquivo próprio • ${formatFileSize(source.sizeBytes)}`}
            </p>
          </div>
        ) : (
          <p className="text-[13px] text-ink-muted">
            Nenhum arquivo escolhido ainda.
          </p>
        )}

        <p className="text-xs text-ink-muted">
          Prévia ilustrativa. Medidas, espessuras mínimas e viabilidade serão
          confirmadas pela equipe. O orçamento, o pagamento e a entrega física
          são separados da compra do modelo digital.
        </p>
      </section>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">Antes de solicitar</h2>
        <p className="text-[13px] text-ink-muted">
          OBJ: envie a geometria sem texturas externas. 3MF: confira a escala.
          Paredes muito finas e peças móveis exigem análise específica.
        </p>
      </section>
    </aside>
  );
};

export default PrintSourcePreview;
