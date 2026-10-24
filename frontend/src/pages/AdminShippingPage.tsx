import { CirclePause, Info, MapPinned, Package, Truck } from "lucide-react";
import { Fragment, useState } from "react";
import ShippingRateForm from "../components/admin/ShippingRateForm";
import StatCard from "../components/admin/StatCard";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { formatDateTime } from "../lib/format";
import {
  formatShippingPrice,
  REGION_INFO,
  TOTAL_STATES,
} from "../lib/shippingRegions";
import {
  listActivity,
  listAdminPrintRequests,
  listShippingRates,
} from "../services/adminService";
import type { ShippingRegion } from "../types/admin";

const cardClass = "rounded-xl border border-line bg-card";

const loadShipping = async (_: null, signal: AbortSignal) => {
  const [rates, inProduction, changes] = await Promise.all([
    listShippingRates(signal),
    listAdminPrintRequests("in_production", 1, 1, signal),
    listActivity({ page: 1, limit: 1, targetType: "shipping_rate" }, signal),
  ]);

  return {
    rates,
    awaitingShipment: inProduction.pagination.totalItems,
    lastChange: changes.items[0] ?? null,
  };
};

const AdminShippingPage = () => {
  const { data, error, refresh } = useResource(
    loadShipping,
    null,
    "Não foi possível carregar o frete.",
  );

  const [editing, setEditing] = useState<ShippingRegion | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const rates = data?.rates ?? [];
  const active = rates.filter((rate) => rate.active);
  const paused = rates.filter((rate) => !rate.active);
  const coveredStates = active.reduce(
    (sum, rate) => sum + REGION_INFO[rate.region].states.length,
    0,
  );

  const openEditor = (region: ShippingRegion | null) => {
    setNotice(null);
    setEditing(region);
  };

  const handleSaved = (message: string) => {
    setNotice(message);
    setEditing(null);
    refresh();
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Frete e entrega
        </h1>
        <p className="text-[15px] text-ink-muted">
          Valor fixo e prazo por região para os pedidos de impressão 3D.
        </p>
      </div>

      <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
        <StatCard
          label="Regiões ativas"
          value={`${active.length} de ${rates.length || 5}`}
          hint="regiões do Brasil"
          icon={Truck}
        />
        <StatCard
          label="Cobertura de envio"
          value={`${coveredStates} UFs`}
          hint={`de ${TOTAL_STATES}, pela UF do endereço`}
          icon={MapPinned}
        />
        <StatCard
          label="Aguardando envio"
          value={data?.awaitingShipment ?? 0}
          hint="impressões em produção"
          icon={Package}
        />
        <StatCard
          label="Regiões pausadas"
          value={paused.length}
          hint={
            paused.length
              ? paused.map((rate) => REGION_INFO[rate.region].name).join(", ")
              : "nenhuma"
          }
          icon={CirclePause}
        />
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Frete exclusivo para impressões físicas"
      >
        Modelos digitais são liberados por download. O prazo de entrega começa
        depois da produção e da postagem da impressão.
      </Notice>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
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

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold text-ink">Regiões de entrega</h2>
          {data && (
            <p className="text-[13px] text-ink-muted">
              {rates.length} regiões • {active.length} ativas
            </p>
          )}
        </div>

        <div className={cardClass}>
          {!data ? (
            <p role="status" className="p-6 text-sm text-ink-muted">
              Carregando regiões...
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-page text-xs text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Região</th>
                  <th className="px-4 py-3 font-semibold">Cobertura</th>
                  <th className="px-4 py-3 font-semibold">Valor do frete</th>
                  <th className="px-4 py-3 font-semibold">Prazo estimado</th>
                  <th className="px-4 py-3 font-semibold">Status / ação</th>
                </tr>
              </thead>
              <tbody>
                {rates.map((rate) => {
                  const info = REGION_INFO[rate.region];
                  const isOpen = editing === rate.region;
                  return (
                    <Fragment key={rate.region}>
                      <tr className="border-t border-line">
                        <td className="px-4 py-4">
                          <p className="font-semibold text-ink">{info.name}</p>
                          <p className="text-xs text-ink-muted">
                            Região {rate.region}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-ink">{info.states.join(", ")}</p>
                          <p className="text-xs text-ink-muted">
                            Pela UF do endereço de entrega
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-ink">
                            {formatShippingPrice(rate.priceCents)}
                          </p>
                          <p className="text-xs text-ink-muted">
                            Valor fixo por pedido
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-ink">
                            {rate.deliveryDays}{" "}
                            {rate.deliveryDays === 1
                              ? "dia útil"
                              : "dias úteis"}
                          </p>
                          <p className="text-xs text-ink-muted">
                            Após a postagem
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <Badge tone={rate.active ? "success" : "warning"}>
                              {rate.active ? "Ativa" : "Pausada"}
                            </Badge>
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() =>
                                openEditor(isOpen ? null : rate.region)
                              }
                              className="text-[13px] font-semibold text-action"
                            >
                              {isOpen ? "Fechar" : "Gerenciar →"}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td
                            colSpan={5}
                            className="border-t border-line bg-page p-4"
                          >
                            <ShippingRateForm
                              rate={rate}
                              onSaved={handleSaved}
                              onCancel={() => openEditor(null)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className={`${cardClass} flex flex-col gap-3 p-6`}>
        <h2 className="text-xl font-semibold text-ink">
          Como o frete é calculado
        </h2>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] text-ink-muted">
          <li>O valor e o prazo vêm da região da UF do endereço de entrega.</li>
          <li>
            O frete fica congelado no pedido: mudar uma região vale só para
            novos pedidos.
          </li>
          <li>
            Região pausada: o cliente não consegue pedir impressão com entrega
            lá.
          </li>
          <li>O prazo de produção é informado na cotação de cada impressão.</li>
        </ul>
      </section>

      {data?.lastChange && (
        <p className="text-xs text-ink-muted">
          Última alteração por {data.lastChange.actor?.name ?? "equipe"} •{" "}
          {formatDateTime(data.lastChange.createdAt)}
        </p>
      )}
    </>
  );
};

export default AdminShippingPage;
