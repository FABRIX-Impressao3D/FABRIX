import { useState, type SubmitEvent } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { formatPhone } from "../../lib/format";
import { createApplication } from "../../services/sellerApplicationService";
import type { SellerApplication } from "../../types/sellerApplication";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";

type ApplicationFormProps = {
  initial?: SellerApplication;
  submitLabel: string;
  onSubmitted: () => void;
};

const cardClass = "rounded-xl border border-line bg-card p-6";

const isHttpUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

const ApplicationForm = ({
  initial,
  submitLabel,
  onSubmitted,
}: ApplicationFormProps) => {
  const { user } = useAuth();

  const [storeName, setStoreName] = useState(initial?.storeName ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(initial?.portfolioUrl ?? "");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!storeName.trim()) return setError("Informe o nome da loja ou marca.");
    if (!bio.trim())
      return setError("Conte sobre a sua loja e a sua experiência.");
    if (portfolioUrl.trim() && !isHttpUrl(portfolioUrl.trim()))
      return setError(
        "O link do portfólio deve começar com http:// ou https://.",
      );
    if (!accepted)
      return setError("Aceite os termos de venda para enviar a solicitação.");

    setBusy(true);

    try {
      await createApplication({
        storeName: storeName.trim(),
        bio: bio.trim(),
        ...(portfolioUrl.trim() && { portfolioUrl: portfolioUrl.trim() }),
      });
      onSubmitted();
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar a solicitação."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">
          Identificação e contato
        </h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          <TextField label="Nome completo" value={user?.name ?? ""} readOnly />
          <TextField label="E-mail" value={user?.email ?? ""} readOnly />
          <TextField
            label="Telefone"
            value={formatPhone(user?.phone ?? "")}
            readOnly
          />
          <TextField
            label="Nome da loja *"
            value={storeName}
            maxLength={100}
            onChange={(event) => setStoreName(event.target.value)}
          />
        </div>
        <p className="text-xs text-ink-muted">
          Nome, e-mail e telefone vêm da sua conta. Para alterá-los, use “Minha
          conta”.
        </p>
      </section>

      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">Conte sua história</h2>
        <TextArea
          label="Apresentação da loja *"
          value={bio}
          maxLength={2000}
          rows={6}
          placeholder="O que você cria, sua experiência com modelagem 3D e como pretende vender."
          onChange={(event) => setBio(event.target.value)}
        />
        <TextField
          label="Link do portfólio (opcional)"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={portfolioUrl}
          onChange={(event) => setPortfolioUrl(event.target.value)}
        />
      </section>

      <Checkbox
        label="Aceito os termos de venda e confirmo que tenho direito de comercializar os modelos que vou publicar. *"
        checked={accepted}
        onChange={(event) => setAccepted(event.target.checked)}
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Enviando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default ApplicationForm;
