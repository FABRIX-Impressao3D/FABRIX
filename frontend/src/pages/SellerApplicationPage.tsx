import { useEffect } from "react";
import ApplicationApproved from "../components/seller/ApplicationApproved";
import ApplicationForm from "../components/seller/ApplicationForm";
import ApplicationPending from "../components/seller/ApplicationPending";
import ApplicationRejected from "../components/seller/ApplicationRejected";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";
import Notice from "../components/ui/Notice";
import { useAuth } from "../contexts/AuthContext";
import useMyApplications from "../hooks/useMyApplications";
import { getMe } from "../services/userService";
import { Info } from "lucide-react";
import ApplicationAside from "../components/seller/ApplicationAside";

const TITLES = {
  form: [
    "Sua próxima camada é uma loja",
    "Apresente sua loja à Fabrix. Nossa equipe avalia o cadastro antes de liberar a publicação.",
  ],
  pending: [
    "Estamos conhecendo sua loja",
    "Acompanhe aqui o andamento da sua solicitação.",
  ],
  approved: [
    "Bem-vindo à Fabrix",
    "Sua loja está liberada para publicar modelos digitais.",
  ],
  rejected: [
    "Falta pouco para sua loja ganhar forma",
    "A equipe pediu alguns ajustes na sua solicitação.",
  ],
} as const;

const SellerApplicationPage = () => {
  const { user, updateUser } = useAuth();
  const { applications, loading, error, refresh } = useMyApplications();

  const latest = applications?.find(({ status }) => status !== "draft");
  const draft = applications?.find(({ status }) => status === "draft");
  const isSeller = Boolean(user?.sellerAuthorized);
  const approved = isSeller || latest?.status === "approved";

  // Aprovada, mas o usuário em memória ainda não sabe: atualiza sem novo login.
  const needsRefresh =
    latest?.status === "approved" && user && !user.sellerAuthorized;

  useEffect(() => {
    if (!needsRefresh) return;

    let active = true;
    getMe()
      .then((fresh) => {
        if (active) updateUser(fresh);
      })
      .catch(() => {
        // o painel libera no próximo login
      });

    return () => {
      active = false;
    };
  }, [needsRefresh, updateUser]);

  const view = approved
    ? "approved"
    : latest?.status === "pending"
      ? "pending"
      : latest?.status === "rejected"
        ? "rejected"
        : "form";

  const [title, subtitle] = TITLES[view];

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb
        items={[{ label: "Início", to: "/" }, { label: "Venda na Fabrix" }]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          {title}
        </h1>
        <p className="text-[15px] text-ink-muted">{subtitle}</p>
      </div>

      {loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando...
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {applications && (
        <>
          {view === "form" && (
            <>
              <Notice
                compact
                icon={<Info size={20} className="text-action" aria-hidden />}
                title="Publicação depende de aprovação"
              >
                Enviar a solicitação não ativa a loja. Você poderá cadastrar e
                publicar modelos depois da aprovação da equipe Fabrix.
              </Notice>

              <div className="grid grid-cols-[1fr_380px] items-start gap-6">
                <ApplicationForm
                  initial={draft}
                  submitLabel="Enviar solicitação"
                  onSubmitted={refresh}
                />
                <ApplicationAside />
              </div>
            </>
          )}

          {view === "pending" && latest && (
            <ApplicationPending application={latest} />
          )}

          {view === "approved" && (
            <ApplicationApproved
              application={latest?.status === "approved" ? latest : undefined}
            />
          )}

          {view === "rejected" && latest && (
            <ApplicationRejected
              application={latest}
              draft={draft}
              onResubmitted={refresh}
            />
          )}
        </>
      )}
    </Container>
  );
};

export default SellerApplicationPage;
