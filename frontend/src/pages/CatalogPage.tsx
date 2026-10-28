import { useSearchParams } from "react-router";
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

  const total = models?.pagination.totalItems ?? 0;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = from + (models?.items.length ?? 0) - 1;

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[{ label: "Início", to: "/" }, { label: "Catálogo" }]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-[34px] leading-[1.45] font-bold text-ink">
          Encontre sua próxima ideia
        </h1>
        <p className="text-[15px] text-ink-muted">
          Explore objetos impressos em 3D, de peças funcionais a designs
          autorais.
        </p>
      </div>

      <div className="flex items-start gap-6">
        <aside className="flex w-60 shrink-0 flex-col gap-5">
          <CatalogFilters
            key={`${filters.busca}|${filters.categoria}|${filters.min}|${filters.max}`}
            categories={categories}
            values={filters}
            onApply={(values) => updateParams({ ...values })}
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
              className="grid grid-cols-2 gap-6"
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
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-semibold text-ink">
                  {total}{" "}
                  {total === 1 ? "produto encontrado" : "produtos encontrados"}
                </p>

                <label className="flex items-center gap-3 text-[13px] text-ink-muted">
                  Ordernar por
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
                  Nenhum produto encontrado para esse filtros.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-6 animate-fade-up">
                  {models.items.map((model) => (
                    <ModelPost key={model.id} model={model} />
                  ))}
                </div>
              )}

              {total > 0 && (
                <div className="flex items-center justify-between">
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
