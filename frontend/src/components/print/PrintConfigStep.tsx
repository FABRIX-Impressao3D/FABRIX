import { Box } from "lucide-react";
import { useState } from "react";
import {
  COLORS,
  FINISHES,
  INFILLS,
  isValidQuantity,
  MATERIAL_OPTIONS,
  MATERIALS,
} from "../../lib/printOptions";
import type {
  PrintConfig,
  PrintMaterial,
  PrintSource,
} from "../../types/print";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";

const cardClass = "rounded-xl border border-line bg-card p-6";
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

type PrintConfigStepProps = {
  source: PrintSource | null;
  config: PrintConfig;
  onChange: (changes: Partial<PrintConfig>) => void;
  onBack: () => void;
  onContinue: () => void;
};

const PrintConfigStep = ({
  source,
  config,
  onChange,
  onBack,
  onContinue,
}: PrintConfigStepProps) => {
  const [error, setError] = useState<string | null>(null);
  const thumbnail = source?.kind === "model" ? source.model.thumbnailUrl : null;

  const handleContinue = () => {
    if (!isValidQuantity(config.quantity)) {
      setError("A quantidade deve ser um número inteiro entre 1 e 100.");
      return;
    }
    setError(null);
    onContinue();
  };

  return (
    <>
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">Prévia do modelo</h2>
        <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
          {thumbnail ? (
            <img src={thumbnail} alt="" className="size-full object-cover" />
          ) : (
            <Box size={64} className="text-action/40" aria-hidden />
          )}
        </div>
        <p className="text-xs text-ink-muted">
          Visualização demonstrativa • a escala é a do arquivo enviado
        </p>
      </section>

      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">
          Material e acabamento
        </h2>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Material *
          <select
            value={config.material}
            onChange={(event) =>
              onChange({ material: event.target.value as PrintMaterial })
            }
            className={selectClass}
          >
            {MATERIAL_OPTIONS.map((material) => (
              <option key={material} value={material}>
                {MATERIALS[material].label}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.75 text-[13px] font-semibold text-ink">
            Cor: {config.color}
          </legend>
          <div className="flex gap-3">
            {COLORS.map((color) => (
              <label
                key={color.name}
                title={color.name}
                className="flex size-10 cursor-pointer items-center justify-center rounded-full border border-line has-checked:border-2 has-checked:border-action"
              >
                <input
                  type="radio"
                  name="color"
                  className="sr-only"
                  checked={config.color === color.name}
                  onChange={() => onChange({ color: color.name })}
                />
                <span
                  aria-hidden
                  className={`size-7 rounded-full ${color.className}`}
                />
                <span className="sr-only">{color.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Acabamento *
            <select
              value={config.layerHeightMm}
              onChange={(event) =>
                onChange({ layerHeightMm: Number(event.target.value) })
              }
              className={selectClass}
            >
              {FINISHES.map((finish) => (
                <option key={finish.value} value={finish.value}>
                  {finish.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
            Preenchimento *
            <select
              value={config.infillPercentage}
              onChange={(event) =>
                onChange({ infillPercentage: Number(event.target.value) })
              }
              className={selectClass}
            >
              {INFILLS.map((infill) => (
                <option key={infill.value} value={infill.value}>
                  {infill.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="text-xs text-ink-muted">
          Linhas de camada são características da impressão FDM. Camadas menores
          dão mais detalhe e custam mais.
        </p>
      </section>

      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">
          Quantidade e observações
        </h2>
        <div className="max-w-60">
          <TextField
            label="Quantidade *"
            type="number"
            min={1}
            max={100}
            step={1}
            value={Number.isNaN(config.quantity) ? "" : config.quantity}
            onChange={(event) =>
              onChange({ quantity: event.target.valueAsNumber })
            }
          />
        </div>
        <TextArea
          label="Observações para a produção"
          rows={4}
          maxLength={1000}
          value={config.notes}
          placeholder="Ex.: manter os encaixes firmes; as unidades devem ter a mesma cor."
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleContinue}>Revisar solicitação</Button>
        <Button variant="secondary" onClick={onBack}>
          Voltar ao arquivo
        </Button>
      </div>
    </>
  );
};

export default PrintConfigStep;
