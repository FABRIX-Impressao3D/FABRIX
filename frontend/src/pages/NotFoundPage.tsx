import { SearchX } from "lucide-react";
import { useNavigate } from "react-router";
import Button from "../components/ui/Button";
import PageMessage from "../components/ui/PageMessage";

const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <PageMessage
      icon={SearchX}
      title="Página não encontrada"
      description="O endereço que você acessou não existe ou foi removido."
      actions={
        <>
          <Button onClick={() => navigate("/", { viewTransition: true })}>
            Voltar para o início
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate("/catalogo", { viewTransition: true })}
          >
            Ver catálogo
          </Button>
        </>
      }
    />
  );
};

export default NotFoundPage;
