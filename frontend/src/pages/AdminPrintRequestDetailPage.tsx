import { Box, Info } from "lucide-react";
import { useState } from "react";
import { useParams } from "react-router";
import PrintOperationPanel from "../components/admin/PrintOperationPanel";
import PrintTimeline from "../components/print/PrintTimeline";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import {
  formatDate,
  formatDateTime,
  formatPrice,
  formatPrintProtocol,
} from "../lib/format";
import { finishLabel, materialName } from "../lib/printOptions";
import { printStatusInfo } from "../lib/printStatus";
import {
  getAdminPrintFileUrl,
  getAdminPrintRequest,
} from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadRequest = (id: string, signal: AbortSignal) =>
  getAdminPrintRequest(id, signal);

const AdminPrintRequestDetailPage = () => {
  const { id = "" } = useParams();
  const {
    data: request,
    loading,
    error,
    refresh,
  } = useResource(loadRequest, id, "Não foi possível carregar o pedido.");

  const [notice, setNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  if (loading && !request) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando pedido...
      </p>
    );
  }
  if (error || !request) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Pedido não encontrado."}
      </p>
    );
  }

  const status = printStatusInfo[request.status];
  const fileName = request.digitalModel?.title ?? "Arquivo próprio do cliente";

  const handleDownload = async () => {
    setFileError(null);
    try {
      window.location.assign(await getAdminPrintFileUrl(request.id));
    } catch (err) {
      setFileError(
        getErrorMessage(err, "Não foi possível gerar o link do arquivo."),
      );
    }
  };

  const handleChanged = (message: string) => {
    setNotice(message);
    refresh();
  };

  const specs = [
    ["Material / cor", `${materialName(request.material)} / ${request.color}`],
    ["Acabamento", finishLabel(request.layerHeightMm)],
    ["Preenchimento", `${request.infillPercentage}%`],
    [
      "Quantidade",
      `${request.quantity} ${request.quantity === 1 ? "unidade" : "unidades"}`,
    ],
  ];

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Gerenciar {formatPrintProtocol(request.id, request.createdAt)}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {request.user.name ?? "Cliente"} • {fileName} • Recebido em{" "}
          {formatDate(request.createdAt)}
        </p>
        <div className="flex gap-2">
          <Badge tone={status.tone}>{status.label}</Badge>
          {request.paidAt && !request.refundedAt && (
            <Badge tone="success">Pagamento aprovado</Badge>
          )}
          {request.refundedAt && <Badge tone="warning">Estornado</Badge>}
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
        </p>
      )}

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Arquivo e especificações
            </h2>
            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
              {request.digitalModel?.thumbnailUrl ? (
                <img
                  src={request.digitalModel.thumbnailUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <Box size={56} className="text-action/40" aria-hidden />
              )}
            </div>
            <p className="text-[15px] font-semibold text-ink">{fileName}</p>
            <dl className="flex flex-col gap-3 text-[13px]">
              {specs.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="text-right text-ink">{value}</dd>
                </div>
              ))}
            </dl>
            {request.notes && (
              <p className="text-[13px] text-ink-muted">
                Observação do cliente: {request.notes}
              </p>
            )}
            {fileError && (
              <p role="alert" className="text-xs font-semibold text-warning">
                {fileError}
              </p>
            )}
            <div>
              <Button variant="secondary" onClick={handleDownload}>
                Baixar arquivo
              </Button>
            </div>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Pagamento e entrega
            </h2>
            <dl className="flex flex-col gap-3 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Estimativa</dt>
                <dd className="text-ink">
                  {formatPrice(request.estimatedPriceCents)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Cotação</dt>
                <dd className="text-ink">
                  {request.quotedPriceCents !== null
                    ? formatPrice(request.quotedPriceCents)
                    : "Ainda não cotado"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Pagamento</dt>
                <dd className="text-ink">
                  {request.paidAt
                    ? `Aprovado em ${formatDateTime(request.paidAt)}`
                    : "Pendente"}
                </dd>
              </div>
              {request.trackingCode && (
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Rastreio</dt>
                  <dd className="font-semibold text-ink">
                    {request.trackingCode}
                  </dd>
                </div>
              )}
            </dl>
            <p className="text-sm font-semibold text-ink">
              {request.user.name ?? "Cliente"} • {request.user.email}
            </p>
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {request.shippingAddress}
            </p>
          </section>

          {request.status !== "canceled" && <PrintTimeline request={request} />}
        </div>

        <aside className="flex flex-col gap-6">
          <PrintOperationPanel
            key={request.status}
            request={request}
            onChanged={handleChanged}
          />

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Mensagem que o cliente vê
            </h2>
            <p className="text-[13px] whitespace-pre-line text-ink-muted">
              {request.operatorNote ?? "Nenhuma mensagem enviada ainda."}
            </p>
          </section>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="O cliente é avisado"
          >
            Cada mudança de etapa gera uma notificação para o cliente e aparece
            em “Minhas impressões”.
          </Notice>
        </aside>
      </div>
    </>
  );
};

export default AdminPrintRequestDetailPage;
