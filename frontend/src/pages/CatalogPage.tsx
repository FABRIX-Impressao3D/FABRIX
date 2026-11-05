import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import type { FilterValues } from "../components/catalog/CatalogFilters";
import CatalogFilters from "../components/catalog/CatalogFilters";
import ModelPost from "../components/catalog/ModelPost";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";
import Pagination from "../components/ui/Pagination";
import useCategories from "../hooks/useCategories";
import useModels from "../hooks/useModels";
import type { ModelsQuery, SortOption } from "../types/catalog";
import ModelPostSkeleton from "../components/catalog/ModelPostSkeleton";
import LoadingState from "../components/ui/LoadingState";
import Button from "../components/ui/Button";

const PAGE_SIZE = 8;

const SORT_LABELS: Record<SortOption, string> = {
  newest: "Mais recentes",
  oldest: "Mais antigas",
  price_asc: "Menor preço",
  price_desc: "Maior preço",
};

const SORT_OPTIONS = Object.keys(SORT_LABELS) as SortOption[];

const parseSort = (value: string | null): SortOption =>
  SORT_OPTIONS.find((option) => option === value) ?? "newest";

const parsePage = (value: string | null): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
};

const toCents = (value: string): number | undefined => {
  if (!value) return undefined;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0
    ? Math.round(parsed * 100)
    : undefined;
};

const CatalogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const categories = useCategories();
  // No celular os filtros ficam recolhidos; no desktop, sempre à mostra.
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters: FilterValues = {
    busca: searchParams.get("busca") ?? "",
    categoria: searchParams.get("categoria") ?? "",
    min: searchParams.get("min") ?? "",
    max: searchParams.get("max") ?? "",
  };
  const sort = parseSort(searchParams.get("ordem"));
  const page = parsePage(searchParams.get("pagina"));

  const query: ModelsQuery = {
    search: filters.busca || undefined,
    category: filters.categoria || undefined,
    minPrice: toCents(filters.min),
    maxPrice: toCents(filters.max),
    sort,
    page,
    limit: PAGE_SIZE,
  };

  const { models, loading, error } = useModels(query);

  const updateParams = (changes: Record<string, string>, keepPage = false) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    if (!keepPage) next.delete("pagina");
    setSearchParams(next);
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ pagina: nextPage === 1 ? "" : String(nextPage) }, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Página além da última (link antigo ou digitada): vai para a última.
  const totalPages = models?.pagination.totalPages ?? 0;
  if (totalPages > 0 && page > totalPages) {
    const next = new URLSearchParams(searchParams);
    if (totalPages === 1) next.delete("pagina");
    else next.set("pagina", String(totalPages));
    return <Navigate to={{ search: next.toString() }} replace />;
  }

  const activeFilters = Object.values(filters).filter(Boolean).length;
  const total = models?.pagination.totalItems ?? 0;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = from + (models?.items.length ?? 0) - 1;

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[{ label: "Início", to: "/" }, { label: "Catálogo" }]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight font-bold text-ink sm:text-[34px] sm:leading-[1.45]">
          Encontre sua próxima ideia
        </h1>
        <p className="text-[15px] text-ink-muted">
          Explore objetos impressos em 3D, de peças funcionais a designs
          autorais.
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <Button
          variant="secondary"
          className="lg:hidden"
          icon={<SlidersHorizontal size={16} aria-hidden />}
          aria-expanded={filtersOpen}
          aria-controls="catalog-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {filtersOpen ? "Ocultar filtros" : "Mostrar filtros"}
          {activeFilters > 0 && ` (${activeFilters})`}
        </Button>

        <aside
          id="catalog-filters"
          className={`${filtersOpen ? "flex" : "hidden"} flex-col gap-5 lg:flex lg:w-60 lg:shrink-0`}
        >
          <CatalogFilters
            key={`${filters.busca}|${filters.categoria}|${filters.min}|${filters.max}`}
            categories={categories}
            values={filters}
            onApply={(values) => {
              updateParams({ ...values });
              setFiltersOpen(false);
            }}
            onClear={() =>
              updateParams({ busca: "", categoria: "", min: "", max: "" })
            }
          />
          <p className="text-xs">
            Consulte o prazo de produção e as medidas em cada anúncio.
          </p>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {loading && (
            <LoadingState
              label="Carregando produtos..."
              className="grid gap-4 sm:grid-cols-2 sm:gap-6"
            >
              {Array.from({ length: 4 }, (_, index) => (
                <ModelPostSkeleton key={index} />
              ))}
            </LoadingState>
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[15px] font-semibold text-ink">
                  {total}{" "}
                  {total === 1 ? "produto encontrado" : "produtos encontrados"}
                </p>

                <label className="flex items-center gap-3 text-[13px] text-ink-muted">
                  Ordenar por
                  <select
                    value={sort}
                    onChange={(e) =>
                      updateParams({
                        ordem:
                          e.target.value === "newest" ? "" : e.target.value,
                      })
                    }
                    className="h-9.5 rounded-lg border border-line bg-card px-3.5 text-[13px] font-semibold text-navy"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {SORT_LABELS[option]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {models.items.length === 0 ? (
                <p className="text-[15px] text-ink-muted">
                  Nenhum produto encontrado para esses filtros.
                </p>
              ) : (
                <div className="grid animate-fade-up gap-4 sm:grid-cols-2 sm:gap-6">
                  {models.items.map((model) => (
                    <ModelPost key={model.id} model={model} />
                  ))}
                </div>
              )}

              {total > 0 && (
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
                  <p className="text-[13px] text-ink-muted">
                    Mostrando {from}-{to} de {total}{" "}
                    {total === 1 ? "produto" : "produtos"}
                  </p>
                  <Pagination
                    page={page}
                    totalPages={models.pagination.totalPages}
                    onChange={handlePageChange}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Container>
  );
};

export default CatalogPage;
