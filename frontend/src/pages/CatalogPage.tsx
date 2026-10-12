import ModelPost from "../components/catalog/ModelPost";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";
import useModels from "../hooks/useModel";

const CatalogPage = () => {
  const { models, loading, error } = useModels({});

  const total = models?.pagination.totalItems ?? 0;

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
        {/*Coluna Filtros*/}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {loading && (
            <p role="status" className="text-sm text-ink-muted">
              Carregando produtos...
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

          {models && models.items.length === 0 && (
            <p className="text-[15px] text-ink-muted">
              Nenhum produto encontrado.
            </p>
          )}

          {models && models.items.length > 0 && (
            <>
              <p className="text-[15px] font-semibold text-ink">
                {total}{" "}
                {total === 1 ? "produto encontrado" : "produtos encontrados"}
              </p>

              <div className="grid grid-cols-2 gap-6">
                {models.items.map((model) => (
                  <ModelPost key={model.id} model={model} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </Container>
  );
};

export default CatalogPage;
