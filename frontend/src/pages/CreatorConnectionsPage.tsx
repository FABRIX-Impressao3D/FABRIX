import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import ConnectionList from "../components/social/ConnectionList";
import Button from "../components/ui/Button";
import SearchField from "../components/ui/SearchField";
import useResource from "../hooks/useResource";
import { getCreator } from "../services/creatorService";
import type { ConnectionDirection } from "../types/creator";
import Container from "../components/ui/Container";
import usePageTitle from "../hooks/usePageTitle";

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadCreator = (id: string, signal: AbortSignal) => getCreator(id, signal);

const CreatorConnectionsContent = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const direction: ConnectionDirection =
    searchParams.get("aba") === "seguindo" ? "following" : "followers";
  const search = searchParams.get("busca") ?? "";

  const creator = useResource(loadCreator, id, "Criador não encontrado.");
  usePageTitle(
    creator.data ? `Conexões de ${creator.data.storeName}` : "Conexões",
  );
  const [term, setTerm] = useState(search);

  const changeTab = (next: ConnectionDirection) => {
    setTerm("");
    setSearchParams({ aba: next === "following" ? "seguindo" : "seguidores" });
  };

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (term.trim()) next.set("busca", term.trim());
    else next.delete("busca");
    setSearchParams(next);
  };

  if (creator.error) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {creator.error}
      </p>
    );
  }

  const profile = creator.data;
  const tabs = [
    {
      value: "followers" as const,
      label: `Seguidores${profile ? ` (${profile.followersCount.toLocaleString("pt-BR")})` : ""}`,
    },
    {
      value: "following" as const,
      label: `Seguindo${profile ? ` (${profile.followingCount.toLocaleString("pt-BR")})` : ""}`,
    },
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Conexões {profile ? `de ${profile.storeName}` : ""}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Conheça as pessoas que acompanham as criações e os perfis que inspiram
          a loja.
        </p>
      </div>

      <div className="grid grid-cols-[1fr_340px] items-start gap-6">
        <section className={`${cardClass} flex flex-col gap-5`}>
          <div
            role="group"
            aria-label="Tipo de conexão"
            className="flex gap-x-6 border-b border-line"
          >
            {tabs.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={direction === value}
                onClick={() => changeTab(value)}
                className={`-mb-px border-b-2 pb-3 text-[15px] ${
                  direction === value
                    ? "border-action font-semibold text-action"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form role="search" onSubmit={handleSearch} className="flex gap-3">
            <SearchField
              className="flex-1"
              aria-label="Buscar pessoas"
              placeholder="Nome do usuário ou da loja"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
            <Button type="submit" variant="secondary">
              Buscar
            </Button>
          </form>

          <ConnectionList
            key={`${id}-${direction}-${search}`}
            creatorId={id}
            direction={direction}
            search={search}
          />
        </section>

        <aside className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">
            Faça novas conexões
          </h2>
          <p className="text-[15px] text-ink-muted">
            Ao seguir um criador, os novos modelos aparecem no seu feed. “Já
            seguindo” indica uma conexão ativa: clique de novo para deixar de
            seguir.
          </p>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => navigate(`/criadores/${id}`)}
          >
            Voltar ao perfil
          </Button>
        </aside>
      </div>
    </>
  );
};

const CreatorConnectionsPage = () => {
  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <CreatorConnectionsContent />
    </Container>
  );
};

export default CreatorConnectionsPage;
