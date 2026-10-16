import { Plus } from "lucide-react";
import { Link, useNavigate } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { useAuth } from "../contexts/AuthContext";
import useSellerOverview from "../hooks/useSellerOverview";
import { formatDate, formatPrice } from "../lib/format";
import type { SellerModel } from "../types/seller";
import { saleStatusInfo } from "../lib/saleStatus";

const cardClass = "rounded-xl border border-line bg-card p-6";

const countBy = (models: SellerModel[], status: SellerModel["status"]) =>
  models.filter((model) => model.status === status).length;

// Pendências reais derivadas dos modelos do vendedor.
const buildTasks = (models: SellerModel[]): string[] => {
  const tasks: string[] = [];

  const inReview = countBy(models, "pending_review");
  if (inReview > 0) {
    tasks.push(
      `${inReview} ${inReview === 1 ? "modelo aguarda" : "modelos aguardam"} análise da moderação.`,
    );
  }

  models
    .filter((model) => model.status === "rejected")
    .forEach((model) =>
      tasks.push(`Ajuste o anúncio “${model.title}”: ele foi recusado.`),
    );

  models
    .filter((model) => model.status === "draft")
    .forEach((model) =>
      tasks.push(`Conclua o anúncio “${model.title}” e envie para análise.`),
    );

  return tasks;
};

const SellerOverviewPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loading, error, balance, models, sales } = useSellerOverview(5);

  const firstName = user?.name.split(" ")[0];
  const tasks = models ? buildTasks(models) : [];

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Olá, {firstName}. Vamos criar?
          </h1>
          <p className="text-[15px] text-ink-muted">
            Acompanhe suas vendas e organize seus próximos modelos.
          </p>
        </div>
        <Button
          icon={<Plus size={18} aria-hidden />}
          onClick={() => navigate("/vendedor/novo-modelo")}
        >
          Adicionar modelo
        </Button>
      </div>

      {loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando painel...
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {balance && models && sales && (
        <>
          <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
            {[
              {
                label: "Saldo disponível",
                value: formatPrice(balance.availableCents),
                hint: "Pronto para repasse",
              },
              {
                label: "A liberar",
                value: formatPrice(balance.pendingCents),
                hint: "Aguardando o prazo de liberação",
              },
              {
                label: "Já repassado",
                value: formatPrice(balance.paidOutCents),
                hint: `Total ganho: ${formatPrice(balance.totalEarnedCents)}`,
              },
              {
                label: "Modelos publicados",
                value: String(countBy(models, "published")),
                hint: `${countBy(models, "pending_review")} em análise • ${countBy(models, "draft")} rascunhos`,
              },
            ].map((card) => (
              <div
                key={card.label}
                className={`${cardClass} flex flex-col gap-3`}
              >
                <p className="text-[13px] text-ink-muted">{card.label}</p>
                <p className="text-[28px] leading-none font-bold text-ink">
                  {card.value}
                </p>
                <p className="text-xs text-ink-muted">{card.hint}</p>
              </div>
            ))}
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Para fazer agora</h2>
            {tasks.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Nada pendente por aqui. Que tal publicar um novo modelo?
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {tasks.map((task) => (
                  <li
                    key={task}
                    className="border-b border-line pb-3 text-sm text-ink last:border-0 last:pb-0"
                  >
                    {task}
                  </li>
                ))}
              </ul>
            )}
            <div>
              <Button
                variant="secondary"
                onClick={() => navigate("/vendedor/modelos")}
              >
                Gerenciar modelos
              </Button>
            </div>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-ink">
                Vendas recentes
              </h2>
              <Link
                to="/vendedor/vendas"
                className="text-[13px] font-semibold text-action"
              >
                Ver todas
              </Link>
            </div>

            {sales.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Você ainda não tem vendas confirmadas.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-ink-muted">
                  <tr className="border-b border-line">
                    <th className="pb-3 font-normal">Modelo</th>
                    <th className="pb-3 font-normal">Data</th>
                    <th className="pb-3 font-normal">Status</th>
                    <th className="pb-3 text-right font-normal">Seu ganho</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale) => (
                    <tr
                      key={sale.id}
                      className="border-b border-line last:border-0"
                    >
                      <td className="py-3 font-semibold text-ink">
                        {sale.digitalModel.title}
                      </td>
                      <td className="py-3 text-ink-muted">
                        {sale.soldAt ? formatDate(sale.soldAt) : "—"}
                      </td>
                      <td className="py-3">
                        <Badge tone={saleStatusInfo[sale.status].tone}>
                          {saleStatusInfo[sale.status].label}
                        </Badge>
                      </td>
                      <td className="py-3 text-right font-semibold text-ink">
                        {formatPrice(sale.sellerEarningCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </>
  );
};

export default SellerOverviewPage;
