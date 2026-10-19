import { useNavigate } from "react-router";
import { formatApplicationProtocol, formatDateTime } from "../../lib/format";
import type { SellerApplication } from "../../types/sellerApplication";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ApplicationForm from "./ApplicationForm";

const cardClass = "rounded-xl border border-line bg-card p-6";

type ApplicationRejectedProps = {
  application: SellerApplication;
  draft?: SellerApplication;
  onResubmitted: () => void;
};

const ApplicationRejected = ({
  application,
  draft,
  onResubmitted,
}: ApplicationRejectedProps) => {
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-[1fr_380px] items-start gap-6">
      <div className="flex flex-col gap-6">
        <section className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">
            O que precisa ser corrigido
          </h2>
          <div>
            <Badge tone="warning">Precisa de ajustes</Badge>
          </div>
          <p className="text-[13px] text-ink-muted">
            {application.rejectionReason ??
              "A equipe não informou o motivo. Revise os dados e envie novamente."}
          </p>
          <dl className="flex flex-col gap-3 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Solicitação</dt>
              <dd className="text-ink">
                {formatApplicationProtocol(application)}
              </dd>
            </div>
            {application.reviewedAt && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Decisão</dt>
                <dd className="text-ink">
                  {formatDateTime(application.reviewedAt)}
                </dd>
              </div>
            )}
          </dl>
        </section>

        <h2 className="text-xl font-semibold text-ink">Corrigir e reenviar</h2>
        <ApplicationForm
          initial={draft ?? application}
          submitLabel="Reenviar solicitação"
          onSubmitted={onResubmitted}
        />
      </div>

      <aside className={`${cardClass} flex flex-col gap-6`}>
        <h2 className="text-xl font-semibold text-ink">Uma nova análise</h2>
        <p className="text-[13px] text-ink-muted">
          O reenvio cria uma nova solicitação, com um novo protocolo, e ela
          volta para “Em análise”. Os dados abaixo já vêm preenchidos: corrija
          apenas o que foi indicado. Você também pode salvar um rascunho e
          continuar depois.
        </p>
        <Button
          variant="secondary"
          fullWidth
          onClick={() => navigate("/ajuda")}
        >
          Falar com a equipe
        </Button>
      </aside>
    </div>
  );
};

export default ApplicationRejected;
