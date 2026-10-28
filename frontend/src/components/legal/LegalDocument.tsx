import { Link } from "react-router";
import type { LegalDocumentContent } from "../../lib/legalContent";
import Breadcrumb from "../ui/Breadcrumb";
import Container from "../ui/Container";

const cardClass = "rounded-xl border border-line bg-card p-5 sm:p-6";

type LegalDocumentProps = {
  content: LegalDocumentContent;
};

const LegalDocument = ({ content }: LegalDocumentProps) => {
  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[{ label: "Início", to: "/" }, { label: content.title }]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-[1.2] font-bold text-ink sm:text-[40px]">
          {content.title}
        </h1>
        <p className="text-[15px] text-ink-muted">{content.description}</p>
        <p className="text-xs text-ink-muted">
          Atualizada em {content.updatedAt}
        </p>
      </div>

      {/* No celular o índice fica acima do texto, sem acompanhar a rolagem. */}
      <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr]">
        <nav
          aria-label="Nesta página"
          className={`${cardClass} flex flex-col gap-3 lg:sticky lg:top-6`}
        >
          <p className="text-sm font-semibold text-ink">Nesta página</p>
          <ol className="flex flex-col gap-2 text-[13px]">
            {content.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-ink-muted hover:text-action"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className={`${cardClass} flex min-w-0 flex-col gap-8`}>
          {content.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="flex scroll-mt-6 flex-col gap-3"
            >
              <h2 className="text-xl font-semibold text-ink">
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-[15px] leading-relaxed text-ink-muted"
                >
                  {paragraph}
                </p>
              ))}
              {section.items && (
                <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] text-ink-muted">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <p className="border-t border-line pt-5 text-[13px] text-ink-muted">
            Ficou com dúvida?{" "}
            <Link
              to="/ajuda#fale-conosco"
              className="font-semibold text-action"
            >
              Fale com a Fabrix
            </Link>
            .
          </p>
        </article>
      </div>
    </Container>
  );
};

export default LegalDocument;
