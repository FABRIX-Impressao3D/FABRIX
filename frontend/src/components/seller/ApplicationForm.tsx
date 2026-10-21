import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { Paperclip, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { getErrorMessage } from "../../lib/api";
import {
  formatDocument,
  formatFileSize,
  formatPhone,
  isValidDocument,
  onlyDigits,
} from "../../lib/format";
import {
  saveApplicationDraft,
  submitApplication,
  uploadPortfolioFile,
} from "../../services/sellerApplicationService";
import type {
  ApplicationPayload,
  SellerApplication,
  UploadedPortfolioFile,
} from "../../types/sellerApplication";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";

type ApplicationFormProps = {
  // Rascunho salvo, ou uma solicitação reprovada para corrigir e reenviar.
  initial?: SellerApplication;
  submitLabel: string;
  onSubmitted: () => void;
};

const cardClass = "rounded-xl border border-line bg-card p-6";

const MAX_FILES = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".pdf"];

const isHttpUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

const parseMaterials = (value: string): string[] =>
  [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];

const ApplicationForm = ({
  initial,
  submitLabel,
  onSubmitted,
}: ApplicationFormProps) => {
  const { user } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);

  const [storeName, setStoreName] = useState(initial?.storeName ?? "");
  const [bio, setBio] = useState(initial?.bio ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(initial?.portfolioUrl ?? "");
  const [document, setDocument] = useState(
    formatDocument(initial?.document ?? ""),
  );
  const [city, setCity] = useState(initial?.city ?? "");
  const [experience, setExperience] = useState(initial?.experience ?? "");
  const [materials, setMaterials] = useState(
    (initial?.materials ?? []).join(", "),
  );
  const [capacity, setCapacity] = useState(initial?.capacity ?? "");
  const [files, setFiles] = useState<UploadedPortfolioFile[]>(
    (initial?.portfolioFiles ?? []).map(({ fileKey, originalName, sizeBytes }) => ({
      fileKey,
      originalName,
      sizeBytes,
    })),
  );
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const buildPayload = (): ApplicationPayload => ({
    storeName: storeName.trim() || null,
    bio: bio.trim() || null,
    portfolioUrl: portfolioUrl.trim() || null,
    document: onlyDigits(document) || null,
    city: city.trim() || null,
    experience: experience.trim() || null,
    materials: parseMaterials(materials),
    capacity: capacity.trim() || null,
    portfolioFileKeys: files.map((file) => file.fileKey),
  });

  // Erros que valem tanto para salvar quanto para enviar.
  const validateShared = (): string | null => {
    if (portfolioUrl.trim() && !isHttpUrl(portfolioUrl.trim())) {
      return "O link do portfólio deve começar com http:// ou https://.";
    }
    if (document.trim() && !isValidDocument(document)) {
      return "Informe um CPF ou CNPJ válido.";
    }
    if (parseMaterials(materials).length > 10) {
      return "Informe até 10 materiais.";
    }
    return null;
  };

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError(null);

    if (files.length + selected.length > MAX_FILES) {
      setError(`Envie no máximo ${MAX_FILES} arquivos.`);
      return;
    }

    for (const file of selected) {
      const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;

      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        setError(`“${file.name}”: use imagem (PNG, JPG, WEBP) ou PDF.`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`“${file.name}” passa de 10 MB.`);
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: UploadedPortfolioFile[] = [];
      for (const file of selected) {
        uploaded.push(await uploadPortfolioFile(file));
      }
      setFiles((current) => [...current, ...uploaded]);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar o arquivo."));
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDraft = async () => {
    setError(null);
    setNotice(null);

    const problem = validateShared();
    if (problem) return setError(problem);

    setBusy(true);
    try {
      await saveApplicationDraft(buildPayload());
      setNotice(
        "Rascunho salvo. Você pode voltar depois e continuar de onde parou.",
      );
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível salvar o rascunho."));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!storeName.trim()) return setError("Informe o nome da loja ou marca.");
    if (!bio.trim())
      return setError("Conte sobre a sua loja e a sua experiência.");
    if (!document.trim()) return setError("Informe o seu CPF ou CNPJ.");
    if (!city.trim()) return setError("Informe a sua cidade.");

    const problem = validateShared();
    if (problem) return setError(problem);

    if (!accepted)
      return setError("Aceite os termos de venda para enviar a solicitação.");

    setBusy(true);

    try {
      // Salva o que está na tela e envia esse mesmo rascunho.
      const draft = await saveApplicationDraft(buildPayload());
      await submitApplication(draft.id);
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
            label="CPF ou CNPJ *"
            inputMode="numeric"
            maxLength={18}
            placeholder="000.000.000-00"
            value={document}
            onChange={(event) =>
              setDocument(formatDocument(event.target.value))
            }
          />
          <TextField
            label="Nome da loja *"
            value={storeName}
            maxLength={100}
            onChange={(event) => setStoreName(event.target.value)}
          />
          <TextField
            label="Cidade *"
            value={city}
            maxLength={100}
            autoComplete="address-level2"
            onChange={(event) => setCity(event.target.value)}
          />
        </div>
        <p className="text-xs text-ink-muted">
          Nome, e-mail e telefone vêm da sua conta. Para alterá-los, use “Minha
          conta”. O CPF ou CNPJ só é visto por você e pela equipe Fabrix.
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
        <TextArea
          label="Experiência (opcional)"
          value={experience}
          maxLength={2000}
          rows={3}
          placeholder="Há quanto tempo modela ou imprime, projetos de destaque..."
          onChange={(event) => setExperience(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          <TextField
            label="Materiais que domina (opcional)"
            placeholder="PLA, PETG, resina"
            value={materials}
            onChange={(event) => setMaterials(event.target.value)}
          />
          <TextField
            label="Capacidade de produção (opcional)"
            placeholder="Ex.: 20 peças por semana"
            maxLength={200}
            value={capacity}
            onChange={(event) => setCapacity(event.target.value)}
          />
        </div>
      </section>

      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">Portfólio</h2>
        <TextField
          label="Link do portfólio (opcional)"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={portfolioUrl}
          onChange={(event) => setPortfolioUrl(event.target.value)}
        />

        <div className="flex flex-col gap-3">
          <p className="text-[13px] font-semibold text-ink">
            Anexos (opcional)
          </p>
          <p className="text-xs text-ink-muted">
            Até {MAX_FILES} arquivos de 10 MB: imagens (PNG, JPG, WEBP) ou PDF.
          </p>

          {files.length > 0 && (
            <ul className="flex flex-col gap-2">
              {files.map((file) => (
                <li
                  key={file.fileKey}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Paperclip size={15} className="shrink-0 text-ink-muted" aria-hidden />
                    <span className="truncate text-ink">{file.originalName}</span>
                    <span className="shrink-0 text-ink-muted">
                      {formatFileSize(file.sizeBytes)}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Remover ${file.originalName}`}
                    onClick={() =>
                      setFiles((current) =>
                        current.filter((item) => item.fileKey !== file.fileKey),
                      )
                    }
                    className="text-ink-muted hover:text-warning"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <input
            ref={fileInput}
            type="file"
            multiple
            accept={ALLOWED_EXTENSIONS.join(",")}
            className="sr-only"
            aria-label="Anexar arquivos do portfólio"
            onChange={handleFiles}
          />
          <div>
            <Button
              variant="secondary"
              size="sm"
              disabled={uploading || files.length >= MAX_FILES}
              onClick={() => fileInput.current?.click()}
            >
              {uploading ? "Enviando..." : "Anexar arquivos"}
            </Button>
          </div>
        </div>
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
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-blue-soft px-4 py-3 text-[13px] font-semibold text-navy"
        >
          {notice}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy || uploading}>
          {busy ? "Aguarde..." : submitLabel}
        </Button>
        <Button
          variant="secondary"
          disabled={busy || uploading}
          onClick={handleSaveDraft}
        >
          Salvar e continuar depois
        </Button>
      </div>
    </form>
  );
};

export default ApplicationForm;
