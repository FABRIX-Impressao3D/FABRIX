import { Box, Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router";
import StatCard from "../components/admin/StatCard";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import useCategories from "../hooks/useCategories";
import useResource from "../hooks/useResource";
import { formatDate, formatPrice } from "../lib/format";
import { modelStatusInfo } from "../lib/modelStatus";
import { listModerationModels } from "../services/adminService";
import type { AdminModel, ModerationStatus } from "../types/admin";

const PAGE_SIZE = 10;

type Tab = ModerationStatus | "all";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending_review", label: "Em análise" },
  { value: "published", label: "Publicados" },
  { value: "rejected", label: "Rejeitados" },
  { value: "suspended", label: "Suspensos" },
];

const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

type Arg = {
  tab: Tab;
  page: number;
  q: string;
  category: string;
  sort: "oldest" | "newest";
};

const loadPage = (arg: Arg, signal: AbortSignal) =>
  listModerationModels(
    {
      status: arg.tab,
      q: arg.q,
      category: arg.category || undefined,
      sort: arg.sort,
      page: arg.page,
      limit: PAGE_SIZE,
    },
    signal,
  );

const parseTab = (value: string | null): Tab =>
  TABS.find((tab) => tab.value === value)?.value ?? "pending_review";

// Observação da linha: o que a equipe registrou na última decisão.
const observation = (model: AdminModel): string => {
  if (model.status === "pending_review") return "Aguardando análise";
  if (model.reviewNote) return model.reviewNote;
  if (model.status === "published") {
    return model.reviewedByName
      ? `Aprovado por ${model.reviewedByName}${model.reviewedAt ? ` em ${formatDate(model.reviewedAt)}` : ""}`
      : "Aprovado";
  }
  return "—";
};

const actionLabel = (status: ModerationStatus): string =>
  status === "pending_review"
    ? "Analisar"
    : status === "published"
      ? "Suspender"
      : status === "suspended"
        ? "Restaurar"
        : "Ver motivo";

const AdminModelsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("status"));
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);
  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("categoria") ?? "";
  const sort = searchParams.get("ordem") === "newest" ? "newest" : "oldest";

  const categories = useCategories();
  const [term, setTerm] = useState(q);

  const { data, loading, error, refresh } = useResource(
    loadPage,
    { tab, page, q, category, sort },
    "Não foi possível carregar os modelos.",
  );

  // Mudar aba, busca, categoria ou ordem volta para a primeira página.
  const updateFilters = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    next.delete("pagina");
    setSearchParams(next);
  };

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ q: term.trim() });
  };

  const counts = data?.counts;
  const total = counts
    ? counts.pending_review +
      counts.published +
      counts.rejected +
      counts.suspended
    : undefined;
  const tabCount = (value: Tab) =>
    value === "all" ? total : counts?.[value];

  return (
    <>
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Moderação de modelos
          </h1>
          <p className="text-[15px] text-ink-muted">
            Revise envios e edições antes de entrarem no catálogo.
          </p>
        </div>
        <Button variant="secondary" disabled={loading} onClick={refresh}>
          Atualizar fila
        </Button>
      </div>

      {data && counts && (
        <section aria-label="Resumo" className="grid grid-cols-4 gap-4">
          <StatCard
            label="Em análise"
            value={counts.pending_review}
            icon={Box}
            hint={
              data.summary.overdue > 0
                ? `${data.summary.overdue} aguardam há mais de ${data.summary.overdueHours}h`
                : "Nenhum parado há mais de 48h"
            }
          />
          <StatCard
            label="Publicados no mês"
            value={data.summary.publishedThisMonth}
            icon={Box}
            hint={`${counts.published} no catálogo agora`}
          />
          <StatCard
            label="Rejeitados"
            value={counts.rejected}
            icon={Box}
            hint="aguardando ajustes do criador"
          />
          <StatCard
            label="Suspensos"
            value={counts.suspended}
            icon={Box}
            hint="fora do catálogo"
          />
        </section>
      )}

      <div
        role="group"
        aria-label="Filtrar por situação"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {TABS.map(({ value, label }) => {
          const active = value === tab;
          const count = tabCount(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => updateFilters({ status: value })}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {label}
              {count !== undefined && ` (${count})`}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-[1fr_240px_240px] items-end gap-4">
        <form onSubmit={handleSearch} className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Buscar
            <SearchField
              aria-label="Buscar modelos"
              placeholder="Nome do modelo ou criador"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </label>
          <Button type="submit" variant="secondary" className="self-end">
            Buscar
          </Button>
        </form>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Categoria
          <select
            value={category}
            onChange={(event) => updateFilters({ categoria: event.target.value })}
            className={selectClass}
          >
            <option value="">Todas as categorias</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Ordenar por
          <select
            value={sort}
            onChange={(event) =>
              updateFilters({
                ordem: event.target.value === "newest" ? "newest" : "",
              })
            }
            className={selectClass}
          >
            <option value="oldest">Mais antigos primeiro</option>
            <option value="newest">Mais recentes primeiro</option>
          </select>
        </label>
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
          <p role="status" className="p-6 text-sm text-ink-muted">
            Carregando modelos...
          </p>
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            {q || category
              ? "Nenhum modelo encontrado com esses filtros."
              : "Nenhum modelo nesta situação."}
          </p>
        ) : (
          <table
            className={`w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Modelo / criador</th>
                <th className="px-4 py-3 font-semibold">Enviado em</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Observação</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((model) => {
                const info = modelStatusInfo[model.status];
                return (
                  <tr key={model.id} className="border-t border-line">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-soft">
                          {model.thumbnailUrl ? (
                            <img
                              src={model.thumbnailUrl}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            <Box
                              size={20}
                              className="text-action/40"
                              aria-hidden
                            />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-ink">
                            {model.title}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {[
                              model.seller?.name,
                              model.fileFormat,
                              formatPrice(model.priceCents),
                            ]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                          {model.seller && !model.seller.sellerAuthorized && (
                            <Badge tone="warning">Venda revogada</Badge>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-ink-muted">
                      {formatDate(model.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={info.tone}>{info.label}</Badge>
                    </td>
                    <td className="max-w-64 px-4 py-4 text-ink-muted">
                      {observation(model)}
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/admin/modelos/${model.id}`}
                        className="font-semibold text-action"
                      >
                        {actionLabel(model.status as ModerationStatus)} →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="flex justify-end border-t border-line px-4 py-3">
            <Pagination
              page={page}
              totalPages={data.pagination.totalPages}
              onChange={(next) => {
                const params = new URLSearchParams(searchParams);
                params.set("pagina", String(next));
                setSearchParams(params);
              }}
            />
          </div>
        )}
        {data && (
          <p className="border-t border-line px-4 py-3 text-xs text-ink-muted">
            Mostrando {data.items.length} de {data.pagination.totalItems}{" "}
            {data.pagination.totalItems === 1 ? "modelo" : "modelos"}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold text-ink">
          Critérios de aprovação
        </h2>
        <p className="text-[15px] text-ink-muted">
          Aprove quando o arquivo abre sem erros, a descrição representa o
          modelo, a licença permite a venda e não há indícios de cópia.
          Modelos de quem teve a venda revogada não aparecem no catálogo, mesmo
          publicados.
        </p>
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Toda decisão notifica o criador"
      >
        A observação escrita na análise aparece para o criador em Notificações
        e na página do modelo no painel do vendedor.
      </Notice>
    </>
  );
};

export default AdminModelsPage;
