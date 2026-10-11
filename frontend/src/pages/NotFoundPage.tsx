import { Link } from "react-router";

const NotFoundPage = () => {
  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <h1 className="text-4xl font-bold text-navy">Página não encontrada</h1>
      <p className="mt-2 text-ink-muted">
        O endereço que você acessou não existe.
      </p>
      <Link to="/">Voltar para o início</Link>
    </section>
  );
};

export default NotFoundPage;
