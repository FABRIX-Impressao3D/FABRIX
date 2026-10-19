import { useState, type SubmitEvent } from "react";
import Button from "../ui/Button";
import Container from "../ui/Container";
import TextField from "../ui/TextField";
import { getErrorMessage } from "../../lib/api";
import { subscribeNewsletter } from "../../services/newsletterService";

const HomeNewsletter = () => {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await subscribeNewsletter(email);
      setSubmitted(true);
      setEmail("");
    } catch (err) {
      setSubmitted(false);
      setError(
        getErrorMessage(err, "Não foi possível enviar. Tente novamente."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-blue-soft">
      <Container className="grid items-center gap-12 py-12 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h2 className="text-[32px] leading-tight font-bold text-ink">
            Sua próxima ideia começa aqui.
          </h2>
          <p className="text-[15px] text-ink-muted">
            Receba novidades e inspirações de modelos digitais 3D no seu e-mail.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <TextField
                label="E-mail"
                type="email"
                name="email"
                placeholder="Seu melhor e-mail"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Enviando..." : "Quero receber"}
            </Button>
          </div>

          {error ? (
            <p role="alert" className="text-xs font-semibold text-warning">
              {error}
            </p>
          ) : submitted ? (
            <p role="status" className="text-xs font-semibold text-navy">
              Quase lá! Enviamos um e-mail para confirmar sua inscrição.
            </p>
          ) : (
            <p className="text-xs text-ink-muted">
              Ao se inscrever, você concorda com a política de privacidade.
              Cancele quando quiser.
            </p>
          )}
        </form>
      </Container>
    </section>
  );
};

export default HomeNewsletter;