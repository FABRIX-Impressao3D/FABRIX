import { Box, Clock, Info, PackageCheck, PackageX, Ban } from "lucide-react";
import { Fragment, useState, type SubmitEvent } from "react";
import { useSearchParams } from "react-router";
import ModelReviewPanel from "../components/admin/ModelReviewPanel";
import StatCard from "../components/admin/StatCard";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import useCategories from "../hooks/useCategories";
import useResource from "../hooks/useResource";
import { formatDate, formatPrice } from "../lib/format";
import {
  MODERATION_STATUSES,
  MODERATION_STATUS_INFO,
  moderationNote,
} from "../lib/modelStatus";
import { listModerationModels } from "../services/adminService";
import type {
  AdminModel,
  ModerationSort,
  ModerationStatus,
} from "../types/admin";

const PAGE_SIZE = 10;

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

// Texto do botão de cada linha, conforme a ação esperada no estado.
const ACTION_LABELS: Record<ModerationStatus, string> = {
  pending_review: "Analisar",
  published: "Suspender",
  rejected: "Ver motivo",
  suspended: "Restaurar",
};

const loadPage = (
  arg: {
    status: ModerationStatus | "all";
    q: string;
    category: string;
    sort: ModerationSort;
    page: number;
  },
  signal: AbortSignal,
) => listModerationModels({ ...arg, limit: PAGE_SIZE }, signal);

const parseStatus = (value: string | null): ModerationStatus | "all" =>
  MODERATION_STATUSES.find((status) => status === value) ?? "all";

const creatorLine = (model: AdminModel) =>
  [
    model.seller?.storeName ?? model.seller?.name ?? "Criador removido",
    model.fileFormat,
    formatPrice(model.priceCents),
  ]
    .filter(Boolean)
    .join(" • ");

const AdminModelsPage = () => {
  const categories = useCategories();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get("status"));
  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("categoria") ?? "";
  const sort: ModerationSort =
    searchParams.get("ordem") === "recentes" ? "newest" : "oldest";
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const [term, setTerm] = useState(q);
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const { data, loading, error, refresh } = useResource(
    loadPage,
    { status, q, category, sort, page },
    "Não foi possível carregar os modelos.",
  );

  // Mudar aba ou filtro volta para a primeira página e fecha o painel aberto.
  const updateFilters = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    next.delete("pagina");
    setOpenId(null);
    setNotice(null);
    setSearchParams(next);
  };

  const changePage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("pagina", String(next));
    setOpenId(null);
    setSearchParams(params);
  };

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ q: term.trim() });
  };

  const handleChanged = (message: string) => {
    setNotice(message);
    setOpenId(null);
    refresh();
  };

  const counts = data?.counts;
  const total = counts
    ? MODERATION_STATUSES.reduce((sum, value) => sum + counts[value], 0)
    : undefined;

  const tabs: { value: ModerationStatus | "all"; label: string; count?: number }[] =
    [
      { value: "all", label: "Todos", count: total },
      ...MODERATION_STATUSES.map((value) => ({
        value,
        label: MODERATION_STATUS_INFO[value].plural,
        count: counts?.[value],
      })),
    ];

  const overdue = data?.pendingOverdue ?? 0;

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

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Em análise"
          value={counts?.pending_review ?? "—"}
          hint={
            overdue > 0
              ? `${overdue} ${overdue === 1 ? "aguarda" : "aguardam"} há mais de 48h`
              : "nenhum atrasado"
          }
          icon={Clock}
        />
        <StatCard
          label="Publicados"
          value={counts?.published ?? "—"}
          hint="visíveis no catálogo"
          icon={PackageCheck}
        />
        <StatCard
          label="Rejeitados"
          value={counts?.rejected ?? "—"}
          hint="aguardando ajustes do criador"
          icon={PackageX}
        />
        <StatCard
          label="Suspensos"
          value={counts?.suspended ?? "—"}
          hint="fora do catálogo"
          icon={Ban}
        />
      </div>

      <div
        role="group"
        aria-label="Filtrar por situação"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {tabs.map((tab) => {
          const active = tab.value === status;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() =>
                updateFilters({ status: tab.value === "all" ? "" : tab.value })
              }
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && ` (${tab.count})`}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-[1fr_220px_220px] items-end gap-4">
        <form role="search" onSubmit={handleSearch} className="flex gap-3">
          <SearchField
            className="flex-1"
            aria-label="Buscar por modelo ou criador"
            placeholder="Nome do modelo, criador ou loja"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <Button type="submit" variant="secondary">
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
            value={sort === "newest" ? "recentes" : ""}
            onChange={(event) => updateFilters({ ordem: event.target.value })}
            className={selectClass}
          >
            <option value="">Mais antigos primeiro</option>
            <option value="recentes">Mais recentes primeiro</option>
          </select>
        </label>
      </div>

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
            Nenhum modelo encontrado com esses filtros.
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
                <th className="px-4 py-3 text-right font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((model) => {
                const isOpen = openId === model.id;
                const info = MODERATION_STATUS_INFO[model.status as ModerationStatus];
                return (
                  <Fragment key={model.id}>
                    <tr className="border-t border-line">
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
                          <div className="min-w-0">
                            <p className="font-semibold text-ink">
                              {model.title}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {creatorLine(model)}
                            </p>
                            {model.seller && !model.seller.sellerAuthorized && (
                              <Badge tone="warning" className="mt-1">
                                Venda revogada
                              </Badge>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-ink">
                        {formatDate(model.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        {info && <Badge tone={info.tone}>{info.label}</Badge>}
                      </td>
                      <td className="max-w-xs px-4 py-4">
                        <p className="line-clamp-2 text-[13px] text-ink-muted">
                          {moderationNote(model)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenId(isOpen ? null : model.id)}
                          className="font-semibold whitespace-nowrap text-action"
                        >
                          {isOpen
                            ? "Fechar"
                            : `${ACTION_LABELS[model.status as ModerationStatus]} →`}
                        </button>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td
                          colSpan={5}
                          className="border-t border-line bg-page p-4"
                        >
                          <ModelReviewPanel
                            model={model}
                            onChanged={handleChanged}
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

        {data && data.items.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            <p className="text-xs text-ink-muted">
              Mostrando {data.items.length} de {data.pagination.totalItems}{" "}
              modelos
            </p>
            {data.pagination.totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={data.pagination.totalPages}
                onChange={changePage}
              />
            )}
          </div>
        )}
      </section>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">Critérios de aprovação</h2>
        <p className="text-[15px] text-ink-muted">
          Aprove quando o arquivo abre sem erros, as fotos representam o
          modelo, a licença permite a venda e não há indícios de cópia. Edições
          de modelos publicados voltam para análise e saem do catálogo até a
          nova aprovação.
        </p>
        <p className="text-[13px] text-ink-muted">
          Modelos de quem teve a venda revogada não aparecem no catálogo, mesmo
          publicados. Para isso, restaure o acesso em Usuários.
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