import { Box, Info } from "lucide-react";
import { Fragment, useState } from "react";
import { useSearchParams } from "react-router";
import ModelReviewPanel from "../components/admin/ModelReviewPanel";
import Badge from "../components/ui/Badge";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import useResource from "../hooks/useResource";
import { formatDate, formatPrice } from "../lib/format";
import { listModerationModels } from "../services/adminService";
import type { ModelStatus } from "../types/seller";

const PAGE_SIZE = 10;

const TABS: { value: ModelStatus; label: string }[] = [
  { value: "pending_review", label: "Aguardando análise" },
  { value: "published", label: "Publicados" },
  { value: "suspended", label: "Suspensos" },
  { value: "rejected", label: "Recusados" },
];

const loadCounts = async (_: null, signal: AbortSignal) => {
  const pages = await Promise.all(
    TABS.map(({ value }) => listModerationModels(value, 1, 1, signal)),
  );
  return Object.fromEntries(
    TABS.map(({ value }, index) => [value, pages[index].pagination.totalItems]),
  ) as Partial<Record<ModelStatus, number>>;
};

const loadPage = (
  arg: { status: ModelStatus; page: number },
  signal: AbortSignal,
) => listModerationModels(arg.status, arg.page, PAGE_SIZE, signal);

const parseStatus = (value: string | null): ModelStatus =>
  TABS.find((tab) => tab.value === value)?.value ?? "pending_review";

const AdminModelsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get("status"));
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const counts = useResource(loadCounts, null, "");
  const { data, loading, error, refresh } = useResource(
    loadPage,
    { status, page },
    "Não foi possível carregar os modelos.",
  );

  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const changeTab = (value: ModelStatus) => {
    setNotice(null);
    setOpenId(null);
    setSearchParams({ status: value });
  };

  const handleChanged = (message: string) => {
    setNotice(message);
    setOpenId(null);
    refresh();
    counts.refresh();
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Moderação de modelos
        </h1>
        <p className="text-[15px] text-ink-muted">
          Revise arquivo, descrição e preço antes de publicar. O envio mais
          antigo aparece primeiro.
        </p>
      </div>

      <div
        role="group"
        aria-label="Filtrar por situação"
        className="flex flex-wrap gap-x-6 border-b border-line"
      >
        {TABS.map(({ value, label }) => {
          const active = value === status;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => changeTab(value)}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {label}
              {counts.data && ` (${counts.data[value] ?? 0})`}
            </button>
          );
        })}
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
            Nenhum modelo nesta situação.
          </p>
        ) : (
          <table
            className={`w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Modelo</th>
                <th className="px-4 py-3 font-semibold">Vendedor</th>
                <th className="px-4 py-3 font-semibold">Preço</th>
                <th className="px-4 py-3 font-semibold">Atualizado em</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((model) => {
                const isOpen = openId === model.id;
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
                          <div>
                            <p className="font-semibold text-ink">
                              {model.title}
                            </p>
                            <p className="text-xs text-ink-muted">
                              {model.categories
                                .map((category) => category.name)
                                .join(", ") || "Sem categoria"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-ink">{model.seller?.name ?? "—"}</p>
                        {model.seller && !model.seller.sellerAuthorized && (
                          <Badge tone="warning">Venda revogada</Badge>
                        )}
                      </td>
                      <td className="px-4 py-4 text-ink">
                        {formatPrice(model.priceCents)}
                      </td>
                      <td className="px-4 py-4 text-ink-muted">
                        {formatDate(model.updatedAt)}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenId(isOpen ? null : model.id)}
                          className="font-semibold text-action"
                        >
                          {isOpen
                            ? "Fechar"
                            : status === "pending_review"
                              ? "Analisar"
                              : "Abrir"}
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
        title="Vendedor sem autorização"
      >
        Modelos de quem teve a venda revogada não aparecem no catálogo, mesmo
        publicados. Para isso, restaure o acesso em Usuários.
      </Notice>
    </>
  );
};

export default AdminModelsPage;
