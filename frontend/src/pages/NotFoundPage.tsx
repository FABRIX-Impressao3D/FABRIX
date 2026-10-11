import { Link } from "react-router";
import Container from "../components/ui/Container";

const NotFoundPage = () => {
  return (
    <Container className="py-12">
      <h1 className="text-4xl font-bold text-navy">Página não encontrada</h1>
      <p className="mt-2 text-ink-muted">
        O endereço que você acessou não existe.
      </p>
      <Link to="/">Voltar para o início</Link>
    </Container>
  );
};

export default NotFoundPage;
