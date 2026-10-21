import { Info } from "lucide-react";
import { Fragment, useState } from "react";
import { useSearchParams } from "react-router";
import RegisterPayoutForm from "../components/admin/RegisterPayoutForm";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { formatDateTime, formatPrice } from "../lib/format";
import { PIX_LABELS } from "../lib/pixKeyType";
import { getPayoutSummary, listAdminPayouts } from "../services/adminService";

const PAGE_SIZE = 10;

const cardClass = "rounded-xl border border-line bg-card";

const loadSummary = (_: null, signal: AbortSignal) => getPayoutSummary(signal);

const loadHistory = (
  arg: { sellerId: string | undefined; page: number },
  signal: AbortSignal,
) => listAdminPayouts(arg.sellerId, arg.page, PAGE_SIZE, signal);

const AdminPayoutsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const sellerId = searchParams.get("vendedor") ?? undefined;
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const summary = useResource(
    loadSummary,
    null,
    "Não foi possível carregar os saldos.",
  );
  const history = useResource(
    loadHistory,
    { sellerId, page },
    "Não foi possível carregar o histórico.",
  );

  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const totalAvailable =
    summary.data?.reduce((sum, row) => sum + row.availableCents, 0) ?? 0;

  const handleRegistered = (message: string) => {
    setNotice(message);
    setOpenId(null);
    summary.refresh();
    history.refresh();
  };

  const changePage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("pagina", String(next));
    setSearchParams(params);
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Repasses
        </h1>
        <p className="text-[15px] text-ink-muted">
          Saldo liberado dos vendedores. Pague o Pix no banco e registre aqui.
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

      <section className={cardClass} aria-busy={summary.loading}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-xl font-semibold text-ink">Saldo a repassar</h2>
          <p className="text-sm text-ink-muted">
            Total disponível:{" "}
            <span className="font-semibold text-ink">
              {formatPrice(totalAvailable)}
            </span>
          </p>
        </div>

        {summary.error ? (
          <p role="alert" className="p-6 text-sm font-semibold text-warning">
            {summary.error}
          </p>
        ) : !summary.data ? (
          <p role="status" className="p-6 text-sm text-ink-muted">
            Carregando saldos...
          </p>
        ) : summary.data.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Nenhum vendedor com saldo disponível agora.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 font-semibold">Chave Pix</th>
                <th className="px-4 py-3 font-semibold">Disponível</th>
                <th className="px-4 py-3 font-semibold">A liberar</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {summary.data.map((row) => {
                const isOpen = openId === row.sellerId;
                return (
                  <Fragment key={row.sellerId}>
                    <tr className="border-t border-line">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-ink">{row.name}</p>
                        <p className="text-xs text-ink-muted">{row.email}</p>
                      </td>
                      <td className="px-4 py-4">
                        {row.pixKey && row.pixKeyType ? (
                          <p className="text-ink">
                            {PIX_LABELS[row.pixKeyType]}: {row.pixKey}
                          </p>
                        ) : (
                          <Badge tone="warning">Sem chave Pix</Badge>
                        )}
                      </td>
                      <td className="px-4 py-4 font-semibold text-ink">
                        {formatPrice(row.availableCents)}
                      </td>
                      <td className="px-4 py-4 text-ink-muted">
                        {formatPrice(row.pendingCents)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-start gap-1">
                          {row.pixKey && (
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() =>
                                setOpenId(isOpen ? null : row.sellerId)
                              }
                              className="font-semibold text-action"
                            >
                              {isOpen ? "Fechar" : "Registrar repasse"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setSearchParams({ vendedor: row.sellerId })
                            }
                            className="text-xs text-ink-muted hover:text-ink"
                          >
                            Ver histórico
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
                          <RegisterPayoutForm
                            key={row.sellerId}
                            row={row}
                            onRegistered={handleRegistered}
                            onRefresh={summary.refresh}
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
      </section>

      <section className={cardClass} aria-busy={history.loading}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-xl font-semibold text-ink">
            Histórico de repasses
          </h2>
          {sellerId && (
            <div className="flex items-center gap-3 text-[13px]">
              <span className="text-ink-muted">
                Só {history.data?.items[0]?.seller?.name ?? "este vendedor"}
              </span>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="font-semibold text-action"
              >
                Limpar filtro
              </button>
            </div>
          )}
        </div>

        {history.error ? (
          <p role="alert" className="p-6 text-sm font-semibold text-warning">
            {history.error}
          </p>
        ) : !history.data ? (
          <p role="status" className="p-6 text-sm text-ink-muted">
            Carregando histórico...
          </p>
        ) : history.data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Nenhum repasse registrado ainda.
          </p>
        ) : (
          <table
            className={`w-full text-left text-sm ${history.loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Pago em</th>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 font-semibold">Valor</th>
                <th className="px-4 py-3 font-semibold">Vendas</th>
                <th className="px-4 py-3 font-semibold">Chave Pix</th>
                <th className="px-4 py-3 font-semibold">Observação</th>
              </tr>
            </thead>
            <tbody>
              {history.data.items.map((payout) => (
                <tr key={payout.id} className="border-t border-line">
                  <td className="px-4 py-4 text-ink-muted">
                    {formatDateTime(payout.paidAt)}
                  </td>
                  <td className="px-4 py-4 text-ink">
                    {payout.seller?.name ?? "—"}
                  </td>
                  <td className="px-4 py-4 font-semibold text-ink">
                    {formatPrice(payout.amountCents)}
                  </td>
                  <td className="px-4 py-4 text-ink">{payout.itemCount}</td>
                  <td className="px-4 py-4 text-ink-muted">
                    {PIX_LABELS[payout.pixKeyType]}: {payout.pixKey}
                  </td>
                  <td className="px-4 py-4 text-ink-muted">
                    {payout.note ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {history.data && history.data.pagination.totalPages > 1 && (
          <div className="flex justify-end border-t border-line px-4 py-3">
            <Pagination
              page={page}
              totalPages={history.data.pagination.totalPages}
              onChange={changePage}
            />
          </div>
        )}
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="O Pix é feito fora da Fabrix"
      >
        Faça a transferência no banco e só depois registre. O registro baixa
        todo o saldo disponível do vendedor e não pode ser desfeito.
      </Notice>
    </>
  );
};

export default AdminPayoutsPage;
