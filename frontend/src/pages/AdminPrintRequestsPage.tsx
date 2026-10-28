import { Info } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { formatDate, formatPrice, formatPrintProtocol } from "../lib/format";
import { printStatusInfo } from "../lib/printStatus";
import { listAdminPrintRequests } from "../services/adminService";
import type { PrintRequestStatus } from "../types/print";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const STATUSES: PrintRequestStatus[] = [
  "requested",
  "quoted",
  "paid",
  "in_production",
  "shipped",
  "delivered",
  "canceled",
];

const loadCounts = async (_: null, signal: AbortSignal) => {
  const pages = await Promise.all(
    STATUSES.map((s) => listAdminPrintRequests(s, 1, 1, signal)),
  );
  return Object.fromEntries(
    STATUSES.map((status, index) => [
      status,
      pages[index].pagination.totalItems,
    ]),
  ) as Record<PrintRequestStatus, number>;
};

const loadPage = (
  arg: { status: PrintRequestStatus; page: number },
  signal: AbortSignal,
) => listAdminPrintRequests(arg.status, arg.page, PAGE_SIZE, signal);

const parseStatus = (value: string | null): PrintRequestStatus =>
  STATUSES.find((status) => status === value) ?? "requested";

const AdminPrintRequestsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get("status"));
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const { data: counts } = useResource(loadCounts, null, "");
  const { data, loading, error } = useResource(
    loadPage,
    { status, page },
    "Não foi possível carregar os pedidos de impressão.",
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Pedidos de impressão
        </h1>
        <p className="text-[15px] text-ink-muted">
          Fila da operação: cotação, produção e entrega. O mais antigo aparece
          primeiro.
        </p>
      </div>

      <div
        role="group"
        aria-label="Filtrar por etapa"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {STATUSES.map((value) => {
          const active = value === status;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setSearchParams({ status: value })}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {printStatusInfo[value].label}
              {counts && ` (${counts[value]})`}
            </button>
          );
        })}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <section
        className="rounded-xl border border-line bg-card"
        aria-busy={loading}
      >
        {!data ? (
          <TableSkeleton label="Carregando pedidos..." columns={6} />
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Nenhum pedido nesta etapa.
          </p>
        ) : (
          <table
            className={`animate-fade-up w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Pedido / arquivo</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Etapa</th>
                <th className="px-4 py-3 font-semibold">Valor</th>
                <th className="px-4 py-3 font-semibold">Recebido em</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((request) => (
                <tr key={request.id} className="border-t border-line">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-ink">
                      {formatPrintProtocol(request.id, request.createdAt)}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {request.digitalModel?.title ?? "Arquivo próprio"} •{" "}
                      {request.quantity} un.
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-ink">{request.user.name ?? "—"}</p>
                    <p className="text-xs text-ink-muted">
                      {request.user.email}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <Badge tone={printStatusInfo[request.status].tone}>
                      {printStatusInfo[request.status].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-4 text-ink">
                    {formatPrice(
                      request.quotedPriceCents ?? request.estimatedPriceCents,
                    )}
                    {request.quotedPriceCents === null && (
                      <span className="block text-xs text-ink-muted">
                        estimado
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-ink-muted">
                    {formatDate(request.createdAt)}
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      to={`/admin/impressoes/${request.id}`}
                      className="font-semibold text-action"
                    >
                      Abrir detalhe
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="flex justify-end border-t border-line px-4 py-3">
            <Pagination
              page={page}
              totalPages={data.pagination.totalPages}
              onChange={(next) =>
                setSearchParams({ status, pagina: String(next) })
              }
            />
          </div>
        )}
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Produção só após o pagamento"
      >
        Cote depois de validar o arquivo. A produção só pode começar quando o
        cliente pagar, e cancelar um pedido pago estorna o valor no Stripe.
      </Notice>
    </>
  );
};

export default AdminPrintRequestsPage;
