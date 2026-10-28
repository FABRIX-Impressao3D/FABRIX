import { Info, Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import TextField from "../components/ui/TextField";
import useResource from "../hooks/useResource";
import { applicationStatusInfo } from "../lib/applicationStatus";
import { formatApplicationProtocol, formatDate } from "../lib/format";
import { listSellerApplications } from "../services/adminService";
import type { ApplicationStatus } from "../types/sellerApplication";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const TABS: { value: "all" | ApplicationStatus; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "pending", label: "Aguardando análise" },
  { value: "approved", label: "Aprovadas" },
  { value: "rejected", label: "Precisam de ajustes" },
];

// Estável (fora do componente), como o useResource exige.
const loadApplications = (_: null, signal: AbortSignal) =>
  listSellerApplications(undefined, signal);

const AdminApplicationsPage = () => {
  const {
    data: applications,
    loading,
    error,
  } = useResource(
    loadApplications,
    null,
    "Não foi possível carregar as solicitações.",
  );

  const [tab, setTab] = useState<"all" | ApplicationStatus>("pending");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);

  const normalized = term.trim().toLowerCase();

  const visible = (applications ?? [])
    .filter((app) => tab === "all" || app.status === tab)
    .filter(
      (app) =>
        !normalized ||
        [
          formatApplicationProtocol(app),
          app.storeName ?? "",
          app.user?.name ?? "",
          app.user?.email ?? "",
        ].some((value) => value.toLowerCase().includes(normalized)),
    );

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Solicitações de vendedores
        </h1>
        <p className="text-[15px] text-ink-muted">
          Avalie novos criadores, acompanhe pendências e registre cada decisão.
        </p>
      </div>

      {loading && !applications && (
        <div className="rounded-xl border border-line bg-card">
          <TableSkeleton label="Carregando solicitações..." columns={5} />
        </div>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {applications && (
        <>
          <div
            role="group"
            aria-label="Filtrar por estado"
            className="flex gap-6 border-b border-line"
          >
            {TABS.map((item) => {
              const active = tab === item.value;
              const count = applications.filter(
                (app) => item.value === "all" || app.status === item.value,
              ).length;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setTab(item.value);
                    setPage(1);
                  }}
                  className={`-mb-px border-b-2 pb-3 text-[15px] ${
                    active
                      ? "border-action font-semibold text-action"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="max-w-md">
            <TextField
              label="Buscar"
              type="search"
              value={term}
              onChange={(event) => {
                setTerm(event.target.value);
                setPage(1);
              }}
              placeholder="Protocolo, loja ou solicitante"
              icon={<Search size={18} className="text-ink-muted" aria-hidden />}
            />
          </div>

          <section className="rounded-xl border border-line bg-card">
            {pageItems.length === 0 ? (
              <p className="p-6 text-[15px] text-ink-muted">
                Nenhuma solicitação encontrada.
              </p>
            ) : (
              <table className="animate-fade-up w-full text-left text-sm">
                <thead className="bg-page text-xs text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Protocolo</th>
                    <th className="px-4 py-3 font-semibold">
                      Loja / responsável
                    </th>
                    <th className="px-4 py-3 font-semibold">Recebida em</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 font-semibold">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((app) => {
                    const status = applicationStatusInfo[app.status];
                    return (
                      <tr key={app.id} className="border-t border-line">
                        <td className="px-4 py-4 font-semibold text-ink">
                          {formatApplicationProtocol(app)}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-ink">{app.storeName}</p>
                          <p className="text-xs text-ink-muted">
                            {app.user?.name ?? "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-ink-muted">
                          {formatDate(app.createdAt)}
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Link
                            to={`/admin/vendedores/${app.id}`}
                            className="font-semibold text-action"
                          >
                            {app.status === "pending"
                              ? "Abrir análise"
                              : "Ver decisão"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            <div className="flex items-center justify-between border-t border-line px-4 py-3">
              <p className="text-xs text-ink-muted">
                {visible.length}{" "}
                {visible.length === 1 ? "solicitação" : "solicitações"}
              </p>
              {totalPages > 1 && (
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onChange={setPage}
                />
              )}
            </div>
          </section>

          <section className="flex flex-col gap-2 rounded-xl border border-line bg-card p-6">
            <h2 className="text-xl font-semibold text-ink">
              Uma análise consistente
            </h2>
            <p className="text-[13px] text-ink-muted">
              Confira identificação, apresentação, portfólio e direitos de uso.
              Pedir ajustes exige uma justificativa, que aparece para o
              solicitante.
            </p>
          </section>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Cadastro não é aprovação"
          >
            Receber uma solicitação não permite publicar modelos. Apenas a
            aprovação libera o papel de vendedor.
          </Notice>
        </>
      )}
    </>
  );
};

export default AdminApplicationsPage;
