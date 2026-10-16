import { useLocation, useNavigate, useParams } from "react-router";
import ModelForm from "../components/seller/ModelForm";
import Button from "../components/ui/Button";
import useMyModels from "../hooks/useMyModels";

const SellerModelFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { models, loading, error } = useMyModels();

  const notice = (location.state as { notice?: string } | null)?.notice;
  const model = id ? models?.find((item) => item.id === id) : undefined;
  const ready = !id || Boolean(models);

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          {id ? "Editar modelo" : "Publique seu modelo digital 3D"}
        </h1>
        <p className="text-[15px] text-ink-muted">
          Os campos com * são obrigatórios. Este formulário é para o arquivo
          digital; a impressão acontece em outra tela.
        </p>
      </div>

      {notice && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {notice}
        </p>
      )}

      {id && loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando modelo...
        </p>
      )}
      {error && (
        <p role="alert" className="text-[13px] font-semibold text-warning">
          {error}
        </p>
      )}

      {id && models && !model && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-[15px] text-ink-muted">Modelo não encontrado.</p>
          <Button
            variant="secondary"
            onClick={() => navigate("/vendedor/modelos")}
          >
            Voltar para meus modelos
          </Button>
        </div>
      )}

      {ready && (!id || model) && (
        <ModelForm key={id ?? "novo"} model={model} />
      )}
    </>
  );
};

export default SellerModelFormPage;
