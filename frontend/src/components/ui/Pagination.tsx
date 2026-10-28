import Button from "./Button";

type PaginationProps = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

const getVisiblePages = (page: number, total: number): (number | "gap")[] => {
  const wanted = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...wanted]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);

  const result: (number | "gap")[] = [];
  sorted.forEach((n, index) => {
    if (index > 0 && n - sorted[index - 1] > 1) result.push("gap");
    result.push(n);
  });
  return result;
};

const Pagination = ({ page, totalPages, onChange }: PaginationProps) => {
  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      {/* No celular só a seta aparece; o leitor de tela ouve o texto todo. */}
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ←<span className="sr-only sm:not-sr-only">Anterior</span>
      </Button>

      {getVisiblePages(page, totalPages).map((item, index) =>
        item === "gap" ? (
          <span
            key={`gap-${index}`}
            aria-hidden
            className="px-1 text-ink-muted"
          >
            ...
          </span>
        ) : (
          <Button
            key={item}
            size="sm"
            variant={item === page ? "primary" : "secondary"}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
          >
            {item}
          </Button>
        ),
      )}

      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <span className="sr-only sm:not-sr-only">Próxima</span>→
      </Button>
    </nav>
  );
};

export default Pagination;
