import { useSearchParams } from "react-router";
import Badge from "../components/ui/Badge";
import Pagination from "../components/ui/Pagination";
import usePagedResource from "../hooks/usePagedResource";
import { formatDate, formatPrice } from "../lib/format";
import { saleStatusInfo } from "../lib/saleStatus";
import { getSales } from "../services/sellerService";
import type { Sale } from "../types/seller";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const parsePage = (value: string | null): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
};

const SellerSalesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("pagina"));

  const { data, loading, error } = usePagedResource<Sale>(
    getSales,
    page,
    PAGE_SIZE,
    "Não foi possível carregar suas vendas.",
  );

  const goToPage = (next: number) => {
    setSearchParams(next === 1 ? {} : { pagina: String(next) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const total = data?.pagination.totalItems ?? 0;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">Vendas</h1>
        <p className="text-[15px] text-ink-muted">
          Cada venda confirmada, com a comissão da Fabrix e o seu ganho.
        </p>
      </div>

      {loading && (
        <div className="rounded-xl border border-line bg-card">
          <TableSkeleton label="Carregando vendas..." columns={6} />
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

      {data && (
        <>
          <section className="rounded-xl border border-line bg-card p-6">
            {data.items.length === 0 ? (
              <p className="text-[15px] text-ink-muted">
                Você ainda não tem vendas confirmadas.
              </p>
            ) : (
              <table className="animate-fade-up w-full text-left text-sm">
                <thead className="text-xs text-ink-muted">
                  <tr className="border-b border-line">
                    <th className="pb-3 font-normal">Modelo</th>
                    <th className="pb-3 font-normal">Data</th>
                    <th className="pb-3 text-right font-normal">Preço</th>
                    <th className="pb-3 text-right font-normal">Comissão</th>
                    <th className="pb-3 text-right font-normal">Seu ganho</th>
                    <th className="pb-3 pl-6 font-normal">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((sale) => (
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
                      <td className="py-3 text-right text-ink">
                        {formatPrice(sale.priceCents)}
                      </td>
                      <td className="py-3 text-right text-ink-muted">
                        {formatPrice(sale.platformFeeCents)} (
                        {sale.commissionBps / 100}%)
                      </td>
                      <td className="py-3 text-right font-semibold text-ink">
                        {formatPrice(sale.sellerEarningCents)}
                      </td>
                      <td className="py-3 pl-6">
                        <Badge tone={saleStatusInfo[sale.status].tone}>
                          {saleStatusInfo[sale.status].label}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <div className="flex items-center justify-between">
            <p className="text-[13px] text-ink-muted">
              {total} {total === 1 ? "venda" : "vendas"}
            </p>
            {data.pagination.totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={data.pagination.totalPages}
                onChange={goToPage}
              />
            )}
          </div>
        </>
      )}
    </>
  );
};

export default SellerSalesPage;
