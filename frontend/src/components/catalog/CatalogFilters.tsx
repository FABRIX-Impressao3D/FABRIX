import { Search } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import type { Category } from "../../types/catalog";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextField from "../ui/TextField";

export type FilterValues = {
  busca: string;
  categoria: string;
  min: string;
  max: string;
};

type CatalogFiltersProps = {
  categories: Category[];
  values: FilterValues;
  onApply: (values: FilterValues) => void;
  onClear: () => void;
};

const CatalogFilters = ({
  categories,
  values,
  onApply,
  onClear,
}: CatalogFiltersProps) => {
  const [draft, setDraft] = useState<FilterValues>(values);

  const setField = (field: keyof FilterValues, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply(draft);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6"
    >
      <h2 className="text-xl font-semibold text-ink">Filtros</h2>

      <div className="flex items-center justify-between text-xs">
        <span className="text-ink-muted">Refine sua busca</span>
        <button type="button" onClick={onClear} className="text-action">
          Limpar
        </button>
      </div>

      <TextField
        label="Buscar no catálogo"
        type="search"
        placeholder="Digite um produto"
        value={draft.busca}
        onChange={(e) => setField("busca", e.target.value)}
        icon={<Search size={18} className="text-ink-muted" aria-hidden />}
      />

      <div className="h-px bg-line" />

      <p id="filter-categories" className="text-sm font-semibold text-ink">
        Categorias
      </p>
      <div
        role="group"
        aria-labelledby="filter-categories"
        className="grid grid-cols-2 gap-4 lg:flex lg:flex-col lg:gap-5"
      >
        {categories.map((category) => (
          <Checkbox
            key={category.id}
            label={category.name}
            checked={draft.categoria === category.slug}
            onChange={() =>
              setField(
                "categoria",
                draft.categoria === category.slug ? "" : category.slug,
              )
            }
          />
        ))}
      </div>

      <div className="h-px bg-line" />

      <p className="text-sm font-semibold text-ink">Faixa de preço</p>
      <div className="grid grid-cols-2 gap-2">
        <TextField
          label="De"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          placeholder="R$ 0"
          value={draft.min}
          onChange={(e) => setField("min", e.target.value)}
        />
        <TextField
          label="Até"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          placeholder="R$ 200"
          value={draft.max}
          onChange={(e) => setField("max", e.target.value)}
        />
      </div>

      <Button type="submit" fullWidth>
        Aplicar filtros
      </Button>
    </form>
  );
};

export default CatalogFilters;
