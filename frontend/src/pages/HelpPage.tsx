import { ChevronDown, Info, Mail, Search } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import {
  FAQ,
  HELP_CATEGORIES,
  normalizeSearch,
  type HelpCategory,
} from "../lib/helpContent";
import ContactForm from "../components/help/ContactForm";

const cardClass = "rounded-xl border border-line bg-card p-6";

const HelpPage = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<HelpCategory | null>(null);

  const term = normalizeSearch(search);
  const visible = FAQ.filter(
    (item) =>
      (!category || item.category === category) &&
      (!term ||
        normalizeSearch(`${item.question} ${item.answer}`).includes(term)),
  );

  const activeCategory = HELP_CATEGORIES.find(
    (item) => item.value === category,
  );

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[{ label: "Início", to: "/" }, { label: "Ajuda e contato" }]}
      />

      <section className="flex flex-col gap-4 rounded-2xl bg-navy px-10 py-12">
        <p className="text-xs font-semibold tracking-wide text-action-on-dark uppercase">
          Estamos aqui para ajudar
        </p>
        <h1 className="text-[40px] leading-[1.2] font-bold text-white">
          Como podemos ajudar sua ideia?
        </h1>
        <p className="text-[15px] text-ink-on-dark-muted">
          Encontre respostas sobre compras, impressão, conta e vendas.
        </p>
        <label className="flex max-w-xl flex-col gap-2 text-[13px] font-semibold text-white">
          Buscar na ajuda
          <span className="flex h-12 items-center gap-2.5 rounded-lg bg-card px-4 text-ink-muted focus-within:ring-2 focus-within:ring-action/40">
            <input
              type="search"
              value={search}
              placeholder="Digite sua dúvida ou uma palavra-chave"
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm font-normal text-ink outline-none placeholder:text-ink-muted"
            />
            <Search size={18} aria-hidden />
          </span>
        </label>
      </section>

      <section
        aria-label="Categorias de ajuda"
        className="grid grid-cols-4 gap-4"
      >
        {HELP_CATEGORIES.map(({ value, label, hint, icon: Icon }) => {
          const active = category === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(active ? null : value)}
              className={`flex flex-col gap-3 rounded-xl border p-5 text-left ${
                active
                  ? "border-action bg-blue-soft"
                  : "border-line bg-card hover:border-action"
              }`}
            >
              <Icon size={22} className="text-action" aria-hidden />
              <span className="text-[15px] font-semibold text-ink">
                {label}
              </span>
              <span className="text-xs text-ink-muted">{hint}</span>
            </button>
          );
        })}
      </section>

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <section aria-labelledby="faq-titulo" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2
              id="faq-titulo"
              className="text-[28px] leading-[1.2] font-bold text-ink"
            >
              Perguntas frequentes
            </h2>
            <p className="text-[15px] text-ink-muted">
              {activeCategory
                ? `${activeCategory.label} • ${visible.length} ${visible.length === 1 ? "resposta" : "respostas"}`
                : "Respostas rápidas para as dúvidas mais comuns."}
            </p>
          </div>

          {visible.length === 0 ? (
            <div className={`${cardClass} flex flex-col items-start gap-3`}>
              <p className="text-[15px] text-ink-muted">
                Nenhuma resposta encontrada para essa busca.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory(null);
                }}
                className="text-[13px] font-semibold text-action"
              >
                Limpar busca e filtros
              </button>
              <a
                href="#fale-conosco"
                className="text-[13px] font-semibold text-action"
              >
                Não achou? Fale com a Fabrix →
              </a>
            </div>
          ) : (
            visible.map((item, index) => (
              <details
                key={item.id}
                open={index === 0}
                className="group rounded-xl border border-line bg-card"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <ChevronDown
                    size={18}
                    aria-hidden
                    className="shrink-0 text-action transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="flex flex-col gap-3 px-5 pb-5 group-open:animate-fade-up">
                  <p className="text-[13px] leading-relaxed text-ink-muted">
                    {item.answer}
                  </p>
                  {item.link && (
                    <Link
                      to={item.link.to}
                      className="text-[13px] font-semibold text-action"
                    >
                      {item.link.label} →
                    </Link>
                  )}
                </div>
              </details>
            ))
          )}
        </section>

        <aside className="flex flex-col gap-6">
          <ContactForm category={category} />

          <section className={`${cardClass} flex flex-col gap-4`}>
            <h2 className="text-xl font-semibold text-ink">Outros canais</h2>
            <div className="flex items-start gap-3">
              <Mail size={18} className="mt-0.5 text-action" aria-hidden />
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-semibold text-ink">
                  E-mail de demonstração
                </p>
                <p className="text-[13px] text-ink-muted">
                  ajuda@fabrix.example
                </p>
              </div>
            </div>
            <p className="text-xs text-ink-muted">
              Atendimento ilustrativo: segunda a sexta, das 9h às 18h. Este
              projeto não oferece suporte comercial real.
            </p>
            <div className="h-px bg-line" />
            <p className="text-sm font-semibold text-ink">
              Dúvidas sobre um modelo específico?
            </p>
            <p className="text-[13px] text-ink-muted">
              Fale com o criador pela página do modelo ou continue a conversa em
              Mensagens.
            </p>
            <Button
              variant="secondary"
              fullWidth
              onClick={() => navigate("/mensagens")}
            >
              Ir para mensagens
            </Button>
          </section>

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Problema com outra pessoa?"
          >
            Para conteúdo ofensivo ou abuso, use “Denunciar” no próprio post,
            comentário ou conversa: o relato vai direto para a moderação.
          </Notice>
        </aside>
      </div>
    </Container>
  );
};

export default HelpPage;
