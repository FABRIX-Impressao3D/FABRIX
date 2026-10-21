import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import Container from "../components/ui/Container";
import { getErrorMessage } from "../lib/api";
import { confirmNewsletter } from "../services/newsletterService";

type State =
  | { status: "loading" }
  | { status: "done" }
  | { status: "error"; message: string };

const NewsletterConfirmPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [state, setState] = useState<State>(
    token
      ? { status: "loading" }
      : { status: "error", message: "Link inválido." },
  );

  useEffect(() => {
    if (!token) return;

    let active = true;

    confirmNewsletter(token)
      .then(() => {
        if (active) setState({ status: "done" });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          message: getErrorMessage(
            err,
            "Não foi possível confirmar a inscrição.",
          ),
        });
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <Container className="flex flex-col gap-4 py-16">
      <h1 className="text-[34px] leading-tight font-bold text-ink">
        Confirmação de inscrição
      </h1>

      {state.status === "loading" && (
        <p role="status" className="text-[15px] text-ink-muted">
          Confirmando...
        </p>
      )}
      {state.status === "done" && (
        <p
          role="status"
          className="rounded-lg bg-blue-soft px-4 py-3 text-[15px] font-semibold text-navy"
        >
          Inscrição confirmada! Você passará a receber as novidades da FABRIX.
        </p>
      )}
      {state.status === "error" && (
        <>
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[15px] font-semibold text-warning"
          >
            {state.message}
          </p>
          <p className="text-[15px] text-ink-muted">
            O link pode ter expirado. Faça a inscrição de novo na página
            inicial para receber outro.
          </p>
        </>
      )}

      <Link to="/" className="font-semibold text-action">
        ← Voltar para o início
      </Link>
    </Container>
  );
};

export default NewsletterConfirmPage;
