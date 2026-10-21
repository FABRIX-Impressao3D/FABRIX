import { Info } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import {
  formatApplicationProtocol,
  formatDateTime,
  formatDocument,
} from "../../lib/format";
import type { SellerApplication } from "../../types/sellerApplication";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Notice from "../ui/Notice";

const cardClass = "rounded-xl border border-line bg-card p-6";

const ApplicationPending = ({
  application,
}: {
  application: SellerApplication;
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const protocol = formatApplicationProtocol(application);

  const received = application.events.find(
    (event) => event.type === "submitted" || event.type === "resubmitted",
  );
  const underReview = application.events.find(
    (event) => event.type === "under_review",
  );
  const receivedAt = received?.createdAt ?? application.submittedAt ?? application.createdAt;

  const rows = [
    { label: "Solicitante", value: user?.name ?? "—" },
    { label: "Loja", value: application.storeName ?? "—" },
    { label: "Cidade", value: application.city ?? "—" },
    {
      label: "CPF ou CNPJ",
      value: application.document ? formatDocument(application.document) : "—",
    },
    { label: "Contato", value: user?.email ?? "—" },
    { label: "Portfólio", value: application.portfolioUrl ?? "Não informado" },
    {
      label: "Anexos",
      value: application.portfolioFiles.length
        ? `${application.portfolioFiles.length} arquivo(s)`
        : "Nenhum",
    },
  ];

  return (
    <div className="grid grid-cols-[1fr_380px] items-start gap-6">
      <div className="flex flex-col gap-6">
        <section className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">
            Solicitação {protocol}
          </h2>
          <div>
            <Badge>Em análise</Badge>
          </div>
          <p className="text-[13px] text-ink-muted">
            Recebida em {formatDateTime(receivedAt)}. Volte aqui para
            acompanhar o resultado da avaliação.
          </p>
          <dl className="flex flex-col gap-3 text-[13px]">
            {rows.map((row) => (
              <div key={row.label} className="flex justify-between gap-6">
                <dt className="text-ink-muted">{row.label}</dt>
                <dd className="truncate text-right text-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">
            Etapas da solicitação
          </h2>
          <ol className="flex flex-col gap-4 text-sm">
            <li>
              <p className="font-semibold text-ink">
                ✓ {received?.type === "resubmitted" ? "Reenviada" : "Recebida"} •{" "}
                {formatDateTime(receivedAt)}
              </p>
              <p className="text-[13px] text-ink-muted">
                {received?.note ?? "Dados registrados com sucesso."}
              </p>
            </li>
            <li>
              {underReview ? (
                <p className="font-semibold text-ink">
                  ✓ Em análise • {formatDateTime(underReview.createdAt)}
                </p>
              ) : (
                <p className="font-semibold text-action">● Em análise</p>
              )}
              <p className="text-[13px] text-ink-muted">
                {underReview
                  ? "A equipe começou a conferir identificação e direitos de uso."
                  : "Aguardando a equipe começar a análise."}
              </p>
            </li>
            <li className="text-ink-muted">○ Resultado • aguardando análise</li>
          </ol>
        </section>
      </div>

      <aside className="flex flex-col gap-6">
        <Notice
          icon={<Info size={20} className="text-action" aria-hidden />}
          title="Sua loja ainda não está ativa"
        >
          A publicação de modelos será liberada apenas após a aprovação.
        </Notice>
        <section className={`${cardClass} flex flex-col gap-3`}>
          <h2 className="text-xl font-semibold text-ink">Precisa de ajuda?</h2>
          <p className="text-[13px] text-ink-muted">
            Informe {protocol} no contato com a nossa equipe. Não envie outra
            solicitação para a mesma loja.
          </p>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => navigate("/ajuda")}
          >
            Ajuda e contato
          </Button>
        </section>
      </aside>
    </div>
  );
};

export default ApplicationPending;
