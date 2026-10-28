import { Info } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import ModelPost from "../components/catalog/ModelPost";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import { useAuth } from "../contexts/AuthContext";
import useResource from "../hooks/useResource";
import { getInitials } from "../lib/format";
import {
  getCreator,
  getFollowState,
  listCreatorModels,
} from "../services/creatorService";
import type { CreatorProfile, FollowState } from "../types/creator";
import Container from "../components/ui/Container";
import MessageCreatorButton from "../components/messages/MessageCreatorButton";
import FollowButton from "../components/social/FollowButton";
import LoadingState from "../components/ui/LoadingState";
import ModelPostSkeleton from "../components/catalog/ModelPostSkeleton";
import usePageTitle from "../hooks/usePageTitle";

const PAGE_SIZE = 10;

const cardClass = "rounded-xl border border-line bg-card p-6";

const loadCreator = (id: string, signal: AbortSignal) => getCreator(id, signal);

const loadModels = (arg: { id: string; page: number }, signal: AbortSignal) =>
  listCreatorModels(arg.id, arg.page, PAGE_SIZE, signal);

// null = visitante sem login: não há estado de "seguir" para buscar.
const loadFollow = (id: string | null, signal: AbortSignal) =>
  id ? getFollowState(id, signal) : Promise.resolve(null);

const formatMonthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

const CreatorFacts = ({ creator }: { creator: CreatorProfile }) => {
  const facts = [
    ["Cidade", creator.city],
    ["Materiais", creator.materials.join(", ")],
    ["Produção", creator.capacity],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  if (facts.length === 0) return null;

  return (
    <dl className="flex flex-col gap-3 text-[13px]">
      {facts.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="text-right text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const CreatorProfileContent = ({ id }: { id: string }) => {
  const { status, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const creator = useResource(loadCreator, id, "Criador não encontrado.");
  usePageTitle(creator.data?.storeName ?? "Criador");
  const models = useResource(
    loadModels,
    { id, page },
    "Não foi possível carregar os modelos.",
  );
  const followState = useResource(
    loadFollow,
    status === "authenticated" ? id : null,
    "",
  );

  const [tab, setTab] = useState<"models" | "about">("models");
  // Resposta do último clique em Seguir; antes dele vale o que veio da API.
  const [followOverride, setFollowOverride] = useState<FollowState | null>(
    null,
  );

  if (creator.loading && !creator.data) {
    return (
      <LoadingState
        label="Carregando perfil..."
        className="flex flex-col gap-6"
      >
        <ModelPostSkeleton />
        <ModelPostSkeleton />
      </LoadingState>
    );
  }
  if (creator.error || !creator.data) {
    return (
      <p
        role="alert"
        className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
      >
        {creator.error ?? "Criador não encontrado."}
      </p>
    );
  }

  const profile = creator.data;
  const isOwner = user?.id === profile.id;
  const following =
    followOverride?.following ?? followState.data?.following ?? false;
  const followersCount =
    followOverride?.followersCount ?? profile.followersCount;

  const meta = [
    profile.city,
    profile.joinedAt && `Na Fabrix desde ${formatMonthYear(profile.joinedAt)}`,
  ].filter(Boolean);

  const tabs = [
    {
      value: "models" as const,
      label: `Modelos publicados (${profile.modelsCount})`,
    },
    { value: "about" as const, label: "Sobre o criador" },
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          {profile.storeName}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Criador verificado • modelos digitais prontos para imprimir
        </p>
      </div>

      {profile.coverUrl ? (
        <img
          src={profile.coverUrl}
          alt={`Capa de ${profile.storeName}`}
          className="h-40 w-full rounded-xl object-cover"
        />
      ) : (
        <div
          aria-hidden
          className="flex h-40 items-end rounded-xl bg-linear-to-r from-navy to-action p-6"
        >
          <span className="text-5xl font-bold text-white/20">
            {getInitials(profile.storeName)}
          </span>
        </div>
      )}

      <section className={`${cardClass} flex items-start gap-6`}>
        {profile.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt=""
            className="size-14 shrink-0 rounded-full border border-line object-cover"
          />
        ) : (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-blue-soft text-lg font-semibold text-action">
            {getInitials(profile.storeName)}
          </span>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 className="text-2xl font-semibold text-ink">
            {profile.storeName}
          </h2>
          {profile.bio && (
            <p className="line-clamp-2 text-[15px] text-ink-muted">
              {profile.bio}
            </p>
          )}
          {meta.length > 0 && (
            <p className="text-[13px] text-ink">{meta.join(" • ")}</p>
          )}
          <p className="flex flex-wrap gap-x-2 text-[13px] font-semibold text-action">
            <Link to={`/criadores/${profile.id}/conexoes?aba=seguidores`}>
              {followersCount.toLocaleString("pt-BR")}{" "}
              {followersCount === 1 ? "seguidor" : "seguidores"}
            </Link>
            <span aria-hidden>•</span>
            <Link to={`/criadores/${profile.id}/conexoes?aba=seguindo`}>
              {profile.followingCount.toLocaleString("pt-BR")} seguindo
            </Link>
            <span aria-hidden>•</span>
            <span>
              {profile.modelsCount}{" "}
              {profile.modelsCount === 1
                ? "modelo publicado"
                : "modelos publicados"}
            </span>
          </p>
        </div>

        <div className="flex w-56 shrink-0 flex-col gap-2">
          {isOwner ? (
            <p className="text-[13px] text-ink-muted">
              Este é o seu perfil público: é assim que os compradores veem a sua
              loja.{" "}
              <Link
                to="/vendedor/vitrine"
                className="font-semibold text-action"
              >
                Editar vitrine
              </Link>
            </p>
          ) : (
            <>
              <FollowButton
                creatorId={profile.id}
                following={following}
                onChange={setFollowOverride}
                fullWidth
              />
              <MessageCreatorButton creatorId={profile.id} fullWidth />
              <p className="text-xs text-ink-muted">
                {following
                  ? "Os novos modelos aparecem no seu feed."
                  : "Siga para ver os novos modelos no seu feed."}
              </p>
            </>
          )}
        </div>
      </section>

      <div
        role="group"
        aria-label="Conteúdo do perfil"
        className="flex gap-x-6 border-b border-line"
      >
        {tabs.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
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
          {tab === "models" ? (
            <>
              {models.error && (
                <p role="alert" className="text-sm font-semibold text-warning">
                  {models.error}
                </p>
              )}
              {!models.data ? (
                <LoadingState
                  label="Carregando modelos..."
                  className="flex flex-col gap-6"
                >
                  <ModelPostSkeleton />
                  <ModelPostSkeleton />
                </LoadingState>
              ) : models.data.items.length === 0 ? (
                <p className={`${cardClass} text-[15px] text-ink-muted`}>
                  Este criador ainda não publicou modelos.
                </p>
              ) : (
                models.data.items.map((model) => (
                  <ModelPost key={model.id} model={model} />
                ))
              )}

              {models.data && models.data.pagination.totalPages > 1 && (
                <div className="flex justify-end">
                  <Pagination
                    page={page}
                    totalPages={models.data.pagination.totalPages}
                    onChange={(next) =>
                      setSearchParams({ pagina: String(next) })
                    }
                  />
                </div>
              )}
            </>
          ) : (
            <section className={`${cardClass} flex flex-col gap-4`}>
              <h2 className="text-xl font-semibold text-ink">
                Sobre {profile.storeName}
              </h2>
              <p className="text-[15px] whitespace-pre-line text-ink-muted">
                {profile.bio ||
                  "O criador ainda não escreveu uma apresentação."}
              </p>
              {profile.portfolioUrl && (
                <a
                  href={profile.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] font-semibold text-action"
                >
                  Ver portfólio externo →
                </a>
              )}
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Sobre o criador</h2>
            <p className="line-clamp-4 text-[13px] text-ink-muted">
              {profile.bio || "Sem apresentação ainda."}
            </p>
            <CreatorFacts creator={profile} />
          </section>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Seguir é gratuito"
          >
            Quem você segue aparece na aba “Seguindo” da Comunidade. Você pode
            deixar de seguir a qualquer momento.
          </Notice>
        </aside>
      </div>
    </>
  );
};

const CreatorProfilePage = () => {
  const { id = "" } = useParams();
  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <CreatorProfileContent key={id} id={id} />
    </Container>
  );
};

export default CreatorProfilePage;
