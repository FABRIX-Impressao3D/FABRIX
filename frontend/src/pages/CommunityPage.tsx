import { Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import ModelPost from "../components/catalog/ModelPost";
import CreatorSuggestions from "../components/social/CreatorSuggestions";
import FollowButton from "../components/social/FollowButton";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import { useAuth } from "../contexts/AuthContext";
import useCategories from "../hooks/useCategories";
import useModels from "../hooks/useModels";
import useResource from "../hooks/useResource";
import { getInitials } from "../lib/format";
import {
  getCreatorSuggestions,
  listMyFollowingIds,
} from "../services/creatorService";
import type { ModelsQuery } from "../types/catalog";
import Container from "../components/ui/Container";
import LoadingState from "../components/ui/LoadingState";
import ModelPostSkeleton from "../components/catalog/ModelPostSkeleton";

const PAGE_SIZE = 10;

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

type Tab = "para-voce" | "seguindo" | "destaque";

const TABS: { value: Tab; label: string }[] = [
  { value: "para-voce", label: "Para você" },
  { value: "seguindo", label: "Seguindo" },
  { value: "destaque", label: "Em destaque" },
];

const parseTab = (value: string | null): Tab =>
  TABS.find((tab) => tab.value === value)?.value ?? "para-voce";

// "me" quando logado; null para visitante (não há quem seguir ainda).
const loadFollowing = (who: "me" | null, signal: AbortSignal) =>
  who ? listMyFollowingIds(signal) : Promise.resolve([]);

const loadSuggestions = (_who: string, signal: AbortSignal) =>
  getCreatorSuggestions(3, signal);

const CommunityPage = () => {
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const categories = useCategories();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = parseTab(searchParams.get("aba"));
  const search = searchParams.get("busca") ?? "";
  const category = searchParams.get("categoria") ?? "";
  const sort = searchParams.get("ordem") === "popular" ? "popular" : "newest";
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const loggedIn = status === "authenticated";
  const needsLogin = tab === "seguindo" && !loggedIn;

  // Sem login a aba "Seguindo" mostra um convite: a busca vira a de "Para
  // você" só para não chamar a API com following=true (que daria 401).
  const query: ModelsQuery = {
    search: search || undefined,
    category: category || undefined,
    sort: tab === "destaque" ? "popular" : sort,
    following: tab === "seguindo" && loggedIn ? true : undefined,
    page,
    limit: PAGE_SIZE,
  };
  const { models, loading, error } = useModels(query);

  const following = useResource(loadFollowing, loggedIn ? "me" : null, "");
  // A chave muda com o login: as sugestões tiram quem a pessoa já segue.
  const suggestions = useResource(loadSuggestions, status, "");

  const [term, setTerm] = useState(search);
  // Cliques em Seguir nesta tela (id do criador -> segue ou não).
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  const followedIds = new Set(following.data ?? []);
  const isFollowing = (id: string) => overrides[id] ?? followedIds.has(id);
  const followingCount =
    followedIds.size +
    Object.entries(overrides)
      .filter(([id, value]) => value !== followedIds.has(id))
      .reduce((sum, [, value]) => sum + (value ? 1 : -1), 0);

  const handleFollowChange = (id: string, value: boolean) =>
    setOverrides((current) => ({ ...current, [id]: value }));

  const updateParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    next.delete("pagina");
    setSearchParams(next);
  };

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ busca: term.trim() });
  };

  const changePage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("pagina", String(next));
    setSearchParams(params);
  };

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Ideias que conectam
        </h1>
        <p className="text-[15px] text-ink-muted">
          Descubra modelos, acompanhe criadores e leve suas peças favoritas para
          casa.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_220px_220px] items-end gap-4">
        <form role="search" onSubmit={handleSearch} className="flex gap-3">
          <SearchField
            className="flex-1"
            aria-label="Buscar modelos"
            placeholder="Busque modelos ou materiais"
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
            onChange={(event) =>
              updateParams({ categoria: event.target.value })
            }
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
            value={tab === "destaque" ? "popular" : sort}
            disabled={tab === "destaque"}
            onChange={(event) => updateParams({ ordem: event.target.value })}
            className={selectClass}
          >
            <option value="newest">Mais recentes</option>
            <option value="popular">Mais curtidos</option>
          </select>
        </label>
      </div>

      <div
        role="group"
        aria-label="Feed"
        className="flex gap-x-6 border-b border-line"
      >
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => updateParams({ aba: value })}
            className={`-mb-px border-b-2 pb-3 text-[15px] ${
              tab === value
                ? "border-action font-semibold text-action"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_340px] items-start gap-6">
        <div className="flex flex-col gap-6">
          {needsLogin ? (
            <section className={`${cardClass} flex flex-col items-start gap-4`}>
              <h2 className="text-xl font-semibold text-ink">
                Seu feed de quem você segue
              </h2>
              <p className="text-[15px] text-ink-muted">
                Entre na sua conta para ver os novos modelos dos criadores que
                você acompanha.
              </p>
              <Button onClick={() => navigate("/login")}>Entrar</Button>
            </section>
          ) : error ? (
            <p role="alert" className="text-sm font-semibold text-warning">
              {error}
            </p>
          ) : loading || !models ? (
            <LoadingState
              label="Carregando o feed..."
              className="flex flex-col gap-6"
            >
              <ModelPostSkeleton />
              <ModelPostSkeleton />
            </LoadingState>
          ) : models.items.length === 0 ? (
            <section className={cardClass}>
              <p className="text-[15px] text-ink-muted">
                {tab === "seguindo"
                  ? "Os criadores que você segue ainda não publicaram nada com esses filtros. Que tal conhecer novos criadores ao lado?"
                  : "Nenhum modelo encontrado com esses filtros."}
              </p>
            </section>
          ) : (
            models.items.map((model) => (
              <ModelPost
                key={model.id}
                model={model}
                headerAction={
                  <FollowButton
                    creatorId={model.sellerId}
                    following={isFollowing(model.sellerId)}
                    onChange={(state) =>
                      handleFollowChange(model.sellerId, state.following)
                    }
                    size="sm"
                  />
                }
              />
            ))
          )}

          {!needsLogin && models && models.pagination.totalPages > 1 && (
            <div className="flex justify-end">
              <Pagination
                page={page}
                totalPages={models.pagination.totalPages}
                onChange={changePage}
              />
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Sua comunidade</h2>
            {user ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action">
                    {getInitials(user.name)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate text-sm font-semibold text-ink">
                      {user.name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {user.sellerAuthorized ? "Criador" : "Comprador"} •
                      seguindo {followingCount}{" "}
                      {followingCount === 1 ? "criador" : "criadores"}
                    </p>
                  </div>
                </div>
                {user.sellerAuthorized && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/criadores/${user.id}`)}
                  >
                    Ver meu perfil
                  </Button>
                )}
                <p className="text-xs text-ink-muted">
                  Curta para apoiar um criador. Favorite para guardar uma peça e
                  comprar depois.
                </p>
              </>
            ) : (
              <>
                <p className="text-[13px] text-ink-muted">
                  Entre para seguir criadores, curtir e comentar modelos.
                </p>
                <Button size="sm" onClick={() => navigate("/login")}>
                  Entrar
                </Button>
              </>
            )}
          </section>

          {suggestions.data && (
            <CreatorSuggestions
              creators={suggestions.data}
              isFollowing={isFollowing}
              onFollowChange={(id, state) =>
                handleFollowChange(id, state.following)
              }
            />
          )}

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Compartilhe com respeito"
          >
            Comentários e modelos seguem as diretrizes da comunidade. Você pode
            denunciar conteúdo inadequado sem expor sua identidade.
          </Notice>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">
              Já tem um modelo 3D?
            </h2>
            <p className="text-[15px] text-ink-muted">
              Envie seu arquivo e a Fabrix cuida da impressão e da entrega.
            </p>
            <Button fullWidth onClick={() => navigate("/imprimir")}>
              Imprimir meu arquivo
            </Button>
          </section>
        </aside>
      </div>
    </Container>
  );
};

export default CommunityPage;
