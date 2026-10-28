import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import AccountBlockPanel from "../components/admin/AccountBlockPanel";
import AdminAccessPanel from "../components/admin/AdminAccessPanel";
import SellerAccessPanel from "../components/admin/SellerAccessPanel";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import useResource from "../hooks/useResource";
import { applicationStatusInfo } from "../lib/applicationStatus";
import {
  formatDate,
  formatDateTime,
  formatPhone,
  getInitials,
} from "../lib/format";
import { modelStatusInfo } from "../lib/modelStatus";
import {
  MODERATION_EVENT_LABELS,
  userAccessInfo,
  userRoleLabel,
} from "../lib/userRole";
import { getAdminUser } from "../services/adminService";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadUser = (id: string, signal: AbortSignal) => getAdminUser(id, signal);

const AdminUserDetailPage = () => {
  const { id = "" } = useParams();
  const {
    data: user,
    loading,
    error,
    refresh,
  } = useResource(loadUser, id, "Não foi possível carregar o usuário.");

  const [notice, setNotice] = useState<string | null>(null);

  if (loading && !user) {
    return (
      <p role="status" className="text-sm text-ink-muted">
        Carregando usuário...
      </p>
    );
  }
  if (error || !user) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {error ?? "Usuário não encontrado."}
      </p>
    );
  }

  const access = userAccessInfo(user);
  const application = user.sellerApplication;
  const totalModels = Object.values(user.modelCounts).reduce(
    (sum, count) => sum + (count ?? 0),
    0,
  );

  const handleChanged = (message: string) => {
    setNotice(message);
    refresh();
  };

  const identity = [
    ["Telefone", user.phone ? formatPhone(user.phone) : "—"],
    ["Cadastro", formatDate(user.createdAt)],
    ["Papéis", userRoleLabel(user)],
  ];

  const activity = [
    ["Compras pagas", user.activity.paidOrders],
    ["Pedidos de impressão", user.activity.printRequests],
    [
      "Modelos (publicados / total)",
      `${user.modelCounts.published ?? 0} / ${totalModels}`,
    ],
    ["Denúncias feitas", user.activity.reportsMade],
    ["Denúncias contra o conteúdo", user.activity.reportsReceived],
    ["Comentários ocultados", user.activity.hiddenComments],
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Detalhe de {user.name}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Identidade, atividade e histórico de moderação
        </p>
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
              Identidade e conta
            </h2>
            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                {getInitials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold text-ink">{user.name}</p>
                <p className="text-[13px] text-ink-muted">{user.email}</p>
              </div>
              <Badge tone={access.tone}>{access.label}</Badge>
            </div>
            <dl className="flex flex-col gap-3 text-[13px]">
              {identity.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="text-right text-ink">{value}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Loja vinculada</dt>
                <dd className="text-right text-ink">
                  {application ? (
                    <Link
                      to={`/admin/vendedores/${application.id}`}
                      className="font-semibold text-action"
                    >
                      {application.storeName} •{" "}
                      {applicationStatusInfo[
                        application.status
                      ].label.toLowerCase()}
                    </Link>
                  ) : (
                    "Nenhuma solicitação"
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">
              Atividade pertinente
            </h2>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-[13px]">
              {activity.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>

            {user.recentModels.length > 0 && (
              <table className="w-full overflow-hidden rounded-lg border border-line text-left text-sm">
                <thead className="bg-page text-xs text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Modelo recente</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 font-semibold">Criado em</th>
                  </tr>
                </thead>
                <tbody>
                  {user.recentModels.map((model) => (
                    <tr key={model.id} className="border-t border-line">
                      <td className="px-4 py-3 text-ink">{model.title}</td>
                      <td className="px-4 py-3">
                        <Badge tone={modelStatusInfo[model.status].tone}>
                          {modelStatusInfo[model.status].label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {formatDate(model.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Histórico de moderação
            </h2>
            {user.moderationHistory.length === 0 ? (
              <p className="text-[13px] text-ink-muted">
                Sem medidas aplicadas à conta.
              </p>
            ) : (
              <ul className="flex flex-col gap-3 text-[13px]">
                {user.moderationHistory.map((event) => (
                  <li key={event.id} className="flex flex-col gap-0.5">
                    <p className="text-ink">
                      {formatDateTime(event.createdAt)} —{" "}
                      {MODERATION_EVENT_LABELS[event.type]}
                      {event.data.title && ` (“${event.data.title}”)`}
                      {event.actor && ` por ${event.actor.name}`}
                    </p>
                    {event.data.reason && event.type !== "comment_hidden" && (
                      <p className="text-ink-muted">
                        Motivo: {event.data.reason}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <SellerAccessPanel
            key={String(user.sellerAuthorized)}
            user={user}
            onChanged={handleChanged}
          />

          <AdminAccessPanel user={user} onChanged={handleChanged} />

          <AccountBlockPanel user={user} onChanged={handleChanged} />

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="O que a moderação alcança hoje"
          >
            O papel de vendedor, os modelos, os comentários, o acesso de
            administrador e o bloqueio da conta inteira (login e compras).
          </Notice>
        </aside>
      </div>
    </>
  );
};

export default AdminUserDetailPage;
