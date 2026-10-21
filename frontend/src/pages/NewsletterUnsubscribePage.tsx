import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";
import { getErrorMessage } from "../lib/api";
import { unsubscribeNewsletter } from "../services/newsletterService";

// Cancelar exige um clique: abrir o link (ou um pré-carregamento do e-mail)
// não cancela sozinho.
const NewsletterUnsubscribePage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(
    token ? null : "Link inválido.",
  );

  const handleUnsubscribe = async () => {
    if (!token) return;

    setBusy(true);
    setError(null);
    try {
      await unsubscribeNewsletter(token);
      setDone(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível cancelar a inscrição."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container className="flex flex-col gap-4 py-16">
      <h1 className="text-[34px] leading-tight font-bold text-ink">
        Cancelar inscrição
      </h1>

      {done ? (
        <p
          role="status"
          className="rounded-lg bg-blue-soft px-4 py-3 text-[15px] font-semibold text-navy"
        >
          Inscrição cancelada. Você não receberá mais novidades por e-mail.
        </p>
      ) : (
        <>
          <p className="text-[15px] text-ink-muted">
            Tem certeza de que não quer mais receber novidades e inspirações da
            FABRIX por e-mail?
          </p>
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-warning-soft px-4 py-3 text-[15px] font-semibold text-warning"
            >
              {error}
            </p>
          )}
          {token && (
            <div>
              <Button onClick={handleUnsubscribe} disabled={busy}>
                {busy ? "Cancelando..." : "Cancelar inscrição"}
              </Button>
            </div>
          )}
        </>
      )}

      <Link to="/" className="font-semibold text-action">
        ← Voltar para o início
      </Link>
    </Container>
  );
};

export default NewsletterUnsubscribePage;
