import { RefreshCw, TriangleAlert } from "lucide-react";
import { useNavigate, useRouteError } from "react-router";
import Button from "../components/ui/Button";
import PageMessage from "../components/ui/PageMessage";

// Depois de uma atualização do site, os arquivos antigos das páginas deixam
// de existir e o download falha (mensagens do Chrome, Firefox e Safari).
const isOutdatedBuild = (error: unknown) =>
  error instanceof Error &&
  /dynamically imported module|module script failed/i.test(error.message);

const ErrorPage = () => {
  const error = useRouteError();
  const navigate = useNavigate();
  const outdated = isOutdatedBuild(error);

  return (
    <PageMessage
      icon={TriangleAlert}
      title={outdated ? "O Fabrix foi atualizado" : "Algo deu errado"}
      description={
        outdated
          ? "Recarregue a página para abrir a versão mais recente."
          : "Não foi possível exibir esta página. Tente recarregar ou volte para o início."
      }
      actions={
        <>
          <Button
            icon={<RefreshCw size={16} aria-hidden />}
            onClick={() => window.location.reload()}
          >
            Recarregar página
          </Button>
          <Button variant="secondary" onClick={() => navigate("/")}>
            Voltar para o início
          </Button>
        </>
      }
    >
      {/* Só em desenvolvimento: o detalhe técnico ajuda a achar o problema. */}
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="mt-2 w-full overflow-auto rounded-lg bg-page p-4 text-left text-xs whitespace-pre-wrap text-ink-muted">
          {error.message}
        </pre>
      )}
    </PageMessage>
  );
};

export default ErrorPage;
