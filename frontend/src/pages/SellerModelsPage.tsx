import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import SellerModelRow from "../components/seller/SellerModelRow";
import Button from "../components/ui/Button";
import TextField from "../components/ui/TextField";
import useCategories from "../hooks/useCategories";
import useMyModels from "../hooks/useMyModels";
import type { SortOption } from "../types/catalog";
import type { ModelStatus, SellerModel } from "../types/seller";
import TableSkeleton from "../components/ui/TableSkeleton";

type Tab = "all" | "published" | "pending_review" | "draft" | "archived";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "published", label: "Publicados" },
  { value: "pending_review", label: "Em análise" },
  { value: "draft", label: "Rascunhos" },
  { value: "archived", label: "Arquivados" },
];

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Mais recentes",
  oldest: "Mais antigos",
  price_asc: "Menor preço",
  price_desc: "Maior preço",
};

const SORT_OPTIONS = Object.keys(SORT_LABELS) as SortOption[];

const inTab = (status: ModelStatus, tab: Tab): boolean =>
  tab === "all" ? status !== "archived" : status === tab;

const compare = (sort: SortOption) => (a: SellerModel, b: SellerModel) => {
  switch (sort) {
    case "price_asc":
      return a.priceCents - b.priceCents;
    case "price_desc":
      return b.priceCents - a.priceCents;
    case "oldest":
      return a.createdAt.localeCompare(b.createdAt);
    default:
      return b.createdAt.localeCompare(a.createdAt);
  }
};

const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const SellerModelsPage = () => {
  const navigate = useNavigate();
  const categories = useCategories();
  const { models, loading, error, refresh } = useMyModels();

  const [tab, setTab] = useState<Tab>("all");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");

  const normalizedTerm = term.trim().toLowerCase();

  const visible = (models ?? [])
    .filter((model) => inTab(model.status, tab))
    .filter(
      (model) =>
        !normalizedTerm || model.title.toLowerCase().includes(normalizedTerm),
    )
    .filter(
      (model) =>
        !category || model.categories.some((item) => item.slug === category),
    )
    .sort(compare(sort));

  const published = models?.filter((m) => m.status === "published").length ?? 0;

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Meus modelos
          </h1>
          <p className="text-[15px] text-ink-muted">
            Gerencie seus modelos digitais, preços e publicação.
          </p>
        </div>
        <Button
          icon={<Plus size={18} aria-hidden />}
          onClick={() => navigate("/vendedor/novo-modelo")}
        >
          Adicionar modelo
        </Button>
      </div>

      {loading && (
        <div className="rounded-xl border border-line bg-card">
          <TableSkeleton label="Carregando modelos..." columns={5} />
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

      {models && (
        <>
          <div
            role="group"
            aria-label="Filtrar por status"
            className="flex flex-wrap gap-2"
          >
            {TABS.map((item) => {
              const count = models.filter((model) =>
                inTab(model.status, item.value),
              ).length;
              const active = tab === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(item.value)}
                  className={`h-10 rounded-lg border px-4 text-[13px] font-semibold ${
                    active
                      ? "border-action bg-action text-white"
                      : "border-line bg-card text-navy hover:bg-page"
                  }`}
                >
                  {item.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-[1fr_220px_200px] items-end gap-4">
            <TextField
              label="Buscar modelo"
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Nome do modelo"
              icon={<Search size={18} className="text-ink-muted" aria-hidden />}
            />

            <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
              Categoria
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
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
              Ordenar
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOption)}
                className={selectClass}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {SORT_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <section className="rounded-xl border border-line bg-card px-6 pt-4 pb-2">
            <div
              aria-hidden
              className="grid grid-cols-[1fr_120px_90px_130px_220px] gap-4 border-b border-line pb-3 text-[11px] font-semibold tracking-wide text-ink-muted uppercase"
            >
              <span>Modelo</span>
              <span>Preço</span>
              <span>Formato</span>
              <span>Status</span>
              <span className="text-right">Ações</span>
            </div>

            {visible.length === 0 ? (
              <p className="py-8 text-[15px] text-ink-muted">
                {models.length === 0
                  ? "Você ainda não criou nenhum modelo."
                  : "Nenhum modelo encontrado para esses filtros."}
              </p>
            ) : (
              <ul>
                {visible.map((model) => (
                  <SellerModelRow
                    key={model.id}
                    model={model}
                    onChanged={refresh}
                  />
                ))}
              </ul>
            )}
          </section>

          <p className="text-[13px] text-ink-muted">
            {models.length} {models.length === 1 ? "modelo" : "modelos"} •{" "}
            {published} {published === 1 ? "publicado" : "publicados"} no
            catálogo
          </p>
        </>
      )}
    </>
  );
};

export default SellerModelsPage;
