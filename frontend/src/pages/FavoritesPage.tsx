import { ArrowRight } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import FavoriteItem from "../components/favorites/FavoriteItem";
import Button from "../components/ui/Button";
import Pagination from "../components/ui/Pagination";
import useFavorites from "../hooks/useFavorites";
import CardListSkeleton from "../components/ui/CardListSkeleton";

const PAGE_SIZE = 10;

const parsePage = (value: string | null): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
};

const FavoritesPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parsePage(searchParams.get("pagina"));
  const { favorites, loading, error, refresh } = useFavorites(page, PAGE_SIZE);

  const goToPage = (next: number) => {
    setSearchParams(next === 1 ? {} : { pagina: String(next) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Removeu o último item de uma página que não é a primeira: volta uma página.
  const handleRemoved = () => {
    if (favorites?.items.length === 1 && page > 1) goToPage(page - 1);
    else refresh();
  };

  const total = favorites?.pagination.totalItems ?? 0;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Ideias que você guardou
        </h1>
        <p className="text-[15px] text-ink-muted">
          Seus próximos achados, reunidos em um só lugar.
        </p>
      </div>

      {loading && <CardListSkeleton label="Carregando favoritos..." />}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {favorites && (
        <>
          <p className="text-[15px] font-semibold text-ink">
            {total} {total === 1 ? "produto favorito" : "produtos favoritos"}
          </p>

          {favorites.items.length === 0 ? (
            <p className="text-[15px] text-ink-muted">
              Você ainda não favoritou nenhum modelo. Toque em “Favoritar” na
              página de um produto para guardá-lo aqui.
            </p>
          ) : (
            <div className="animate-fade-up flex flex-col gap-6">
              {favorites.items.map((model) => (
                <FavoriteItem
                  key={model.id}
                  model={model}
                  onRemoved={handleRemoved}
                />
              ))}
            </div>
          )}

          {favorites.pagination.totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={favorites.pagination.totalPages}
              onChange={goToPage}
            />
          )}

          <div>
            <Button
              variant="secondary"
              icon={<ArrowRight size={16} aria-hidden />}
              onClick={() => navigate("/catalogo")}
            >
              Continuar explorando
            </Button>
          </div>
        </>
      )}
    </>
  );
};

export default FavoritesPage;
