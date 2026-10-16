import { useState, type SubmitEvent } from "react";
import Button from "../ui/Button";
import Container from "../ui/Container";
import TextField from "../ui/TextField";

const HomeNewsletter = () => {
  const [submitted, setSubmitted] = useState(false);

  // TODO: sem endpoint de newsletter no backend; só visual por enquanto
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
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
              />
            </div>
            <Button type="submit">Quero receber</Button>
          </div>

          {submitted ? (
            <p role="status" className="text-xs font-semibold text-warning">
              O cadastro de e-mail ainda não está disponível. Em breve!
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