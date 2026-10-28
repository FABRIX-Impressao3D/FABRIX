import { ChevronDown } from "lucide-react";
import { Link, useParams } from "react-router";
import ContactForm from "../components/help/ContactForm";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";
import { FAQ, HELP_CATEGORIES, helpTopicPath } from "../lib/helpContent";
import NotFoundPage from "./NotFoundPage";
import usePageTitle from "../hooks/usePageTitle";

const cardClass = "rounded-xl border border-line bg-card p-6";

const HelpTopicPage = () => {
  const { tema } = useParams();
  const topic = HELP_CATEGORIES.find((item) => item.value === tema);
  usePageTitle(topic?.label ?? "Página não encontrada");

  if (!topic) return <NotFoundPage />;

  const { label, hint, intro, shortcuts, icon: Icon } = topic;
  const items = FAQ.filter((item) => item.category === topic.value);
  const others = HELP_CATEGORIES.filter((item) => item.value !== topic.value);

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[
          { label: "Início", to: "/" },
          { label: "Ajuda e contato", to: "/ajuda" },
          { label },
        ]}
      />

      <section className="flex flex-col gap-4 rounded-2xl bg-navy px-10 py-12">
        <span className="flex size-12 items-center justify-center rounded-full bg-white/10 text-action-on-dark">
          <Icon size={24} aria-hidden />
        </span>
        <h1 className="text-[40px] leading-[1.2] font-bold text-white">
          {label}
        </h1>
        <p className="max-w-2xl text-[15px] text-ink-on-dark-muted">{intro}</p>
        <p className="text-xs text-ink-on-dark-muted">{hint}</p>
      </section>

      <div className="grid grid-cols-[1fr_380px] items-start gap-6">
        <section
          aria-labelledby="tema-faq-titulo"
          className="flex flex-col gap-4"
        >
          <h2
            id="tema-faq-titulo"
            className="text-[28px] leading-[1.2] font-bold text-ink"
          >
            Perguntas sobre {label.toLowerCase()}
          </h2>

          {items.map((item, index) => (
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
              <div className="flex flex-col gap-3 px-5 pb-5">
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
          ))}
        </section>

        <aside className="flex flex-col gap-6">
          <ContactForm category={topic.value} />

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Atalhos</h2>
            {shortcuts.map((shortcut) => (
              <Link
                key={shortcut.to}
                to={shortcut.to}
                className="text-[13px] font-semibold text-action"
              >
                {shortcut.label} →
              </Link>
            ))}
          </section>

          <section className={`${cardClass} flex flex-col gap-3`}>
            <h2 className="text-xl font-semibold text-ink">Outros temas</h2>
            {others.map((other) => (
              <Link
                key={other.value}
                to={helpTopicPath(other.value)}
                className="text-[13px] font-semibold text-action"
              >
                {other.label} →
              </Link>
            ))}
            <Link to="/ajuda" className="text-[13px] font-semibold text-action">
              Ver toda a ajuda →
            </Link>
          </section>
        </aside>
      </div>
    </Container>
  );
};

export default HelpTopicPage;
