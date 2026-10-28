import type { ReactNode } from "react";
import useModels from "../../hooks/useModels";
import type { ModelsQuery } from "../../types/catalog";
import ProductCard from "../catalog/ProductCard";
import SectionHeader from "./SectionHeader";
import LoadingState from "../ui/LoadingState";
import ProductCardSkeleton from "../catalog/ProductCardSkeleton";

type ProductSectionProps = {
  title: string;
  description: string;
  query: ModelsQuery;
  action?: ReactNode;
};

const ProductSection = ({
  title,
  description,
  query,
  action,
}: ProductSectionProps) => {
  const { models, loading, error } = useModels(query);

  return (
    <section className="flex flex-col gap-6">
      <SectionHeader title={title} description={description} action={action} />

      {loading && (
        <LoadingState
          label="Carregando produtos..."
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5"
        >
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="rounded-xl border border-line bg-card p-2"
            >
              <ProductCardSkeleton />
            </div>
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

      {models &&
        (models.items.length === 0 ? (
          <p className="text-[15px] text-ink-muted">
            Ainda não há modelos publicados.
          </p>
        ) : (
          <ul className="grid animate-fade-up grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
            {models.items.map((model) => (
              <li
                key={model.id}
                className="rounded-xl border border-line bg-card p-2"
              >
                <ProductCard model={model} />
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
};

export default ProductSection;
