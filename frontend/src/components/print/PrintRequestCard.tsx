import { Box } from "lucide-react";
import { useNavigate } from "react-router";
import { formatDate, formatPrice, formatPrintProtocol } from "../../lib/format";
import {
  materialName,
  printFileName,
  printPrice,
} from "../../lib/printOptions";
import { printStatusInfo } from "../../lib/printStatus";
import type { PrintRequest } from "../../types/print";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

const PrintRequestCard = ({ request }: { request: PrintRequest }) => {
  const navigate = useNavigate();
  const status = printStatusInfo[request.status];
  const price = printPrice(request);
  const thumbnail = request.digitalModel?.thumbnailUrl;

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
      <header className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-base font-semibold text-ink">
            {formatPrintProtocol(request.id, request.createdAt)}
          </h2>
          <p className="text-xs text-ink-muted">
            Solicitada em {formatDate(request.createdAt)} •{" "}
            {request.digitalModel ? "Modelo comprado" : "Arquivo próprio"}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </header>

      <div className="flex items-center gap-5">
        <div className="flex size-22 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-soft">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt=""
              loading="lazy"
              className="size-full object-cover"
            />
          ) : (
            <Box size={28} className="text-action/40" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-ink">
            {printFileName(request)}
          </p>
          <p className="text-xs text-ink-muted">
            {request.quantity} {request.quantity === 1 ? "unidade" : "unidades"}{" "}
            • {materialName(request.material)} • {request.color}
          </p>
          {request.trackingCode && (
            <p className="text-[13px] text-ink-muted">
              Rastreio: {request.trackingCode}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-3">
          <p className="text-right">
            <span className="block text-xl font-bold text-ink">
              {formatPrice(price.cents)}
            </span>
            {price.estimated && (
              <span className="text-xs text-ink-muted">estimado</span>
            )}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/impressoes/${request.id}`)}
          >
            Ver acompanhamento
          </Button>
        </div>
      </div>
    </article>
  );
};

export default PrintRequestCard;
