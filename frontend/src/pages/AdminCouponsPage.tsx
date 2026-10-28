import { BadgePercent, CalendarClock, Ticket, TicketCheck } from "lucide-react";
import { useState } from "react";
import CouponForm from "../components/admin/CouponForm";
import StatCard from "../components/admin/StatCard";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import SearchField from "../components/ui/SearchField";
import useResource from "../hooks/useResource";
import {
  COUPON_STATUS_INFO,
  couponStatus,
  formatCouponValidity,
  formatCouponValue,
  type CouponStatus,
} from "../lib/couponStatus";
import { formatDate, formatPrice } from "../lib/format";
import { listCoupons } from "../services/adminService";
import type { AdminCoupon } from "../types/admin";
import TableSkeleton from "../components/ui/TableSkeleton";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const STATUSES = Object.keys(COUPON_STATUS_INFO) as CouponStatus[];

const loadCoupons = async (_: null, signal: AbortSignal) => ({
  coupons: await listCoupons(signal),
  // Momento da carga: agendado e expirado são calculados contra ele.
  now: Date.now(),
});

type Editing = AdminCoupon | "new" | null;

const AdminCouponsPage = () => {
  const { data, error, refresh } = useResource(
    loadCoupons,
    null,
    "Não foi possível carregar os cupons.",
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CouponStatus | "">("");
  const [editing, setEditing] = useState<Editing>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const now = data?.now ?? 0;
  const rows = (data?.coupons ?? []).map((coupon) => ({
    coupon,
    status: couponStatus(coupon, now),
  }));

  const term = search.trim().toUpperCase();
  const visible = rows.filter(
    ({ coupon, status }) =>
      (!term || coupon.code.includes(term)) &&
      (!statusFilter || status === statusFilter),
  );

  const active = rows.filter(({ status }) => status === "active");
  const expiringSoon = active
    .filter(
      ({ coupon }) =>
        coupon.expiresAt &&
        new Date(coupon.expiresAt).getTime() - now <= SEVEN_DAYS_MS,
    )
    .sort(
      (a, b) =>
        new Date(a.coupon.expiresAt ?? 0).getTime() -
        new Date(b.coupon.expiresAt ?? 0).getTime(),
    );
  const nextToExpire = expiringSoon[0]?.coupon;

  const totalUsed = rows.reduce((sum, { coupon }) => sum + coupon.used, 0);
  const totalDiscount = rows.reduce(
    (sum, { coupon }) => sum + coupon.discountCents,
    0,
  );

  const openEditor = (value: Editing) => {
    setNotice(null);
    setEditing(value);
  };

  const handleSaved = (message: string) => {
    setNotice(message);
    setEditing(null);
    refresh();
  };

  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Cupons de desconto
          </h1>
          <p className="text-[15px] text-ink-muted">
            Crie campanhas e acompanhe a validade e o uso dos cupons da Fabrix.
          </p>
        </div>
        <Button onClick={() => openEditor("new")}>Criar cupom</Button>
      </div>

      <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
        <StatCard
          label="Cupons ativos"
          value={active.length}
          hint="disponíveis para uso"
          icon={TicketCheck}
        />
        <StatCard
          label="Usos registrados"
          value={totalUsed}
          hint="pedidos pendentes e pagos"
          icon={Ticket}
        />
        <StatCard
          label="Descontos concedidos"
          value={formatPrice(totalDiscount)}
          hint="em pedidos pagos"
          icon={BadgePercent}
        />
        <StatCard
          label="Vencem em 7 dias"
          value={expiringSoon.length}
          hint={
            nextToExpire?.expiresAt
              ? `${nextToExpire.code} • até ${formatDate(nextToExpire.expiresAt)}`
              : "nenhum cupom ativo"
          }
          icon={CalendarClock}
        />
      </section>

      {notice && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          {notice}
        </p>
      )}

      {editing && (
        <CouponForm
          key={editing === "new" ? "new" : editing.id}
          coupon={editing === "new" ? undefined : editing}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      <section className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">Gerenciar cupons</h2>
        <div className="flex items-end gap-4">
          <SearchField
            className="flex-1"
            aria-label="Buscar cupom pelo código"
            placeholder="Digite o código do cupom"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Status
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as CouponStatus | "")
              }
              className={selectClass}
            >
              <option value="">Todos os status</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {COUPON_STATUS_INFO[status].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <section className="rounded-xl border border-line bg-card">
        {!data ? (
          <TableSkeleton label="Carregando cupons..." columns={5} />
        ) : visible.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            {rows.length === 0
              ? "Nenhum cupom criado ainda."
              : "Nenhum cupom com esses filtros."}
          </p>
        ) : (
          <table className="animate-fade-up w-full text-left text-sm">
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Cupom</th>
                <th className="px-4 py-3 font-semibold">Desconto</th>
                <th className="px-4 py-3 font-semibold">Validade</th>
                <th className="px-4 py-3 font-semibold">Uso e limites</th>
                <th className="px-4 py-3 font-semibold">Status / ação</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ coupon, status }) => {
                const info = COUPON_STATUS_INFO[status];
                return (
                  <tr key={coupon.id} className="border-t border-line">
                    <td className="px-4 py-4 font-semibold text-ink">
                      {coupon.code}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-ink">{formatCouponValue(coupon)}</p>
                      <p className="text-xs text-ink-muted">
                        {coupon.minOrderCents > 0
                          ? `Pedido mínimo: ${formatPrice(coupon.minOrderCents)}`
                          : "Sem valor mínimo"}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-ink">
                      {formatCouponValidity(coupon)}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-ink">
                        {coupon.maxRedemptions
                          ? `${coupon.used} de ${coupon.maxRedemptions} usos`
                          : `${coupon.used} usos • sem limite`}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {coupon.maxPerUser}{" "}
                        {coupon.maxPerUser === 1 ? "uso" : "usos"} por pessoa
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <Badge tone={info.tone}>{info.label}</Badge>
                        <button
                          type="button"
                          onClick={() => openEditor(coupon)}
                          className="text-[13px] font-semibold text-action"
                        >
                          Gerenciar →
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {data && visible.length > 0 && (
          <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
            Mostrando {visible.length} de {rows.length} cupons
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">Regras dos cupons</h2>
        <p className="text-[15px] text-ink-muted">
          Os cupons valem para modelos digitais (não para impressão), não são
          cumulativos e respeitam o limite total e o limite por pessoa. Pedidos
          pendentes contam como uso; cancelar o pedido devolve o uso. Pausar
          impede novos usos sem alterar pedidos já feitos. O desconto sai da
          margem da plataforma: o vendedor recebe sobre o preço cheio.
        </p>
      </section>
    </>
  );
};

export default AdminCouponsPage;
