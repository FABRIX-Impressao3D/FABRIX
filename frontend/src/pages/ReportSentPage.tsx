import { Check, Info } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { formatDateTime, formatReportProtocol } from "../lib/format";
import { myReportContent, myReportStatusInfo } from "../lib/reportStatus";
import { getMyReport } from "../services/socialService";
import { REPORT_REASON_LABELS } from "../types/social";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadReport = (id: string, signal: AbortSignal) => getMyReport(id, signal);

const ReportSentPage = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: report, error } = useResource(
    loadReport,
    id,
    "Não foi possível carregar a denúncia.",
  );

  if (error || !report) {
    return (
      <Container className="flex flex-col gap-7 pt-9 pb-16">
        {error ? (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        ) : (
          <p role="status" className="text-sm text-ink-muted">
            Carregando...
          </p>
        )}
      </Container>
    );
  }

  const status = myReportStatusInfo(report);
  const protocol = formatReportProtocol(report.id, report.createdAt);

  const rows = [
    ["Conteúdo", myReportContent(report)],
    ["Motivo informado", REPORT_REASON_LABELS[report.reason]],
    ["Enviado em", formatDateTime(report.createdAt)],
  ];

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Recebemos sua denúncia
        </h1>
        <p className="text-[15px] text-ink-muted">
          Obrigado por ajudar a cuidar da comunidade Fabrix.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_340px] items-start gap-6">
        <div className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-3`}>
            <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
              <Check size={24} aria-hidden />
            </span>
            <h2 className="text-2xl font-semibold text-ink">
              Denúncia enviada com sucesso
            </h2>
            <p className="text-[15px] text-ink-muted">
              Seu relato foi registrado e encaminhado à equipe de moderação. Não
              é preciso enviar a mesma denúncia de novo.
            </p>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Protocolo {protocol}
            </h2>
            <div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            <dl className="flex flex-col gap-3 text-[13px]">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="text-right text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              O que acontece agora?
            </h2>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-ink">
                1. Nossa equipe analisa o conteúdo
              </p>
              <p className="text-[13px] text-ink-muted">
                A decisão considera as diretrizes da comunidade e o contexto do
                relato.
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-ink">
                2. Você recebe o resultado
              </p>
              <p className="text-[13px] text-ink-muted">
                Acompanhe em Minhas denúncias ou nas notificações. O protocolo
                continua disponível.
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => navigate(`/denuncias?denuncia=${report.id}`)}
              >
                Acompanhar denúncia
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate("/comunidade")}
              >
                Voltar à comunidade
              </Button>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Sua identidade continua protegida"
          >
            O autor recebe apenas a decisão sobre o conteúdo, nunca o seu nome
            ou o seu relato.
          </Notice>
          <section className={`${cardClass} flex flex-col gap-2`}>
            <h2 className="text-xl font-semibold text-ink">
              Precisa acrescentar algo?
            </h2>
            <p className="text-[15px] text-ink-muted">
              Guarde o protocolo {protocol} para falar com a equipe sobre este
              relato.
            </p>
          </section>
        </aside>
      </div>
    </Container>
  );
};

export default ReportSentPage;
