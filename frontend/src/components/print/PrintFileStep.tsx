import { useState } from "react";
import { useNavigate } from "react-router";
import { getErrorMessage } from "../../lib/api";
import { formatFileSize } from "../../lib/format";
import { uploadPrintFile } from "../../services/printService";
import type { PrintModel, PrintSource } from "../../types/print";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import FileField from "../ui/FileField";
import MeshAnalysisCard from "./MeshAnalysisCard";

const MAX_BYTES = 250 * 1024 * 1024;
const EXTENSIONS = [".stl", ".obj", ".3mf", ".zip"];

type PrintFileStepProps = {
  models: PrintModel[];
  loadingModels: boolean;
  source: PrintSource | null;
  onChange: (source: PrintSource | null) => void;
  onContinue: () => void;
};

const PrintFileStep = ({
  models,
  loadingModels,
  source,
  onChange,
  onContinue,
}: PrintFileStepProps) => {
  const navigate = useNavigate();
  const [rights, setRights] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setError(null);

    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

    if (!EXTENSIONS.includes(extension)) {
      setError("Envie um arquivo STL, OBJ, 3MF ou ZIP.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("O arquivo pode ter no máximo 250 MB.");
      return;
    }

    setUploading(true);

    try {
      const { fileKey, analysis } = await uploadPrintFile(file);
      onChange({
        kind: "upload",
        fileKey,
        fileName: file.name,
        sizeBytes: file.size,
        analysis,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar o arquivo."));
    } finally {
      setUploading(false);
    }
  };

  const handleContinue = () => {
    if (!source) return setError("Escolha um modelo ou envie um arquivo.");
    if (!rights)
      return setError(
        "Confirme que você tem os direitos para imprimir este arquivo.",
      );

    setError(null);
    onContinue();
  };

  const selectedModelId = source?.kind === "model" ? source.model.id : null;

  return (
    <div className="flex flex-col gap-6 rounded-xl border border-line bg-card p-6">
      <h2 className="text-xl font-semibold text-ink">
        Escolha o arquivo para impressão
      </h2>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1.75 text-[13px] font-semibold text-ink">
          Modelos que você comprou
        </legend>

        {loadingModels && (
          <p role="status" className="text-sm text-ink-muted">
            Carregando seus modelos...
          </p>
        )}

        {!loadingModels && models.length === 0 && (
          <p className="text-[13px] text-ink-muted">
            Você ainda não comprou nenhum modelo. Explore o catálogo ou envie um
            arquivo próprio abaixo.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          {models.map((model) => (
            <label
              key={model.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-line p-3 has-checked:border-action has-checked:bg-blue-soft"
            >
              <input
                type="radio"
                name="model"
                className="sr-only"
                checked={selectedModelId === model.id}
                onChange={() => onChange({ kind: "model", model })}
              />
              <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-blue-soft">
                {model.thumbnailUrl && (
                  <img
                    src={model.thumbnailUrl}
                    alt=""
                    className="size-full object-cover"
                  />
                )}
              </span>
              <span className="truncate text-sm font-semibold text-ink">
                {model.title}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <FileField
        label="Ou envie um arquivo próprio"
        hint="STL, OBJ, 3MF ou ZIP • até 250 MB • direitos autorais obrigatórios"
        accept={EXTENSIONS.join(",")}
        file={null}
        currentName={
          source?.kind === "upload"
            ? `${source.fileName} • ${formatFileSize(source.sizeBytes)}`
            : undefined
        }
        disabled={uploading}
        onChange={handleFile}
      />
      {uploading && (
        <p role="status" className="text-sm text-ink-muted">
          Enviando e analisando o arquivo...
        </p>
      )}
      {source?.kind === "upload" && source.analysis && (
        <MeshAnalysisCard analysis={source.analysis} />
      )}

      <Checkbox
        label="Tenho os direitos autorais necessários para solicitar a impressão deste modelo para uso próprio."
        checked={rights}
        onChange={(event) => setRights(event.target.checked)}
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button disabled={uploading} onClick={handleContinue}>
          Continuar para configuração
        </Button>
        <Button variant="secondary" onClick={() => navigate("/conta/pedidos")}>
          Meus pedidos
        </Button>
      </div>
    </div>
  );
};

export default PrintFileStep;
