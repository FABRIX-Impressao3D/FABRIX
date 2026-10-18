import { Check } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { formatApplicationProtocol, formatDateTime } from "../../lib/format";
import type { SellerApplication } from "../../types/sellerApplication";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

const cardClass = "rounded-xl border border-line bg-card p-6";

const tips = [
  [
    "Mostre o modelo de vários ângulos",
    "Use imagens nítidas como miniatura do anúncio.",
  ],
  [
    "Descreva o que o comprador recebe",
    "Formato do arquivo, conteúdo e instruções de uso.",
  ],
  [
    "Confira os direitos de uso",
    "Publique apenas modelos próprios ou com licença comercial.",
  ],
];

const ApplicationApproved = ({
  application,
}: {
  application?: SellerApplication;
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="grid grid-cols-[1fr_380px] items-start gap-6">
      <div className="flex flex-col gap-6">
        <section className={`${cardClass} flex flex-col gap-4`}>
          <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
            <Check size={26} aria-hidden />
          </span>
          <h2 className="text-[26px] leading-[1.3] font-bold text-ink">
            Seu acesso de vendedor está ativo
          </h2>
          <p className="text-[15px] text-ink-muted">
            A equipe validou seus dados. Você já pode acessar a área do vendedor
            e preparar o primeiro modelo
            {application ? ` da ${application.storeName}` : ""}.
          </p>
        </section>

        {application && (
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Resultado{" "}
              {formatApplicationProtocol(application.id, application.createdAt)}
            </h2>
            <div>
              <Badge tone="success">Aprovada</Badge>
            </div>
            <dl className="flex flex-col gap-3 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Loja</dt>
                <dd className="text-ink">{application.storeName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Responsável</dt>
                <dd className="text-ink">{user?.name}</dd>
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
        )}

        <div className="flex flex-wrap gap-3">
          <Button onClick={() => navigate("/vendedor")}>
            Acessar área do vendedor
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate("/vendedor/novo-modelo")}
          >
            Cadastrar primeiro modelo
          </Button>
        </div>
      </div>

      <aside className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">
          Comece com um bom anúncio
        </h2>
        <ol className="flex flex-col gap-4">
          {tips.map(([title, text], index) => (
            <li key={title}>
              <p className="text-sm font-semibold text-ink">
                {index + 1}. {title}
              </p>
              <p className="text-[13px] text-ink-muted">{text}</p>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
};

export default ApplicationApproved;
