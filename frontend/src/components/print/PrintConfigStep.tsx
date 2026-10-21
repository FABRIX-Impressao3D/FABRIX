import { Box } from "lucide-react";
import { useState } from "react";
import {
  COLORS,
  FINISHES,
  formatSizeMm,
  formatVolumeCm3,
  INFILLS,
  isValidQuantity,
  isValidScale,
  MATERIAL_OPTIONS,
  MATERIALS,
  MAX_SCALE_PERCENT,
  MIN_SCALE_PERCENT,
} from "../../lib/printOptions";
import type {
  PrintConfig,
  PrintEstimate,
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
  estimate?: PrintEstimate;
  estimateError?: string;
  scaleAvailable: boolean;
};

const PrintConfigStep = ({
  source,
  config,
  onChange,
  onBack,
  onContinue,
  estimate,
  estimateError,
  scaleAvailable,
}: PrintConfigStepProps) => {
  const [error, setError] = useState<string | null>(null);
  const thumbnail = source?.kind === "model" ? source.model.thumbnailUrl : null;

  const handleContinue = () => {
    if (!isValidQuantity(config.quantity)) {
      setError("A quantidade deve ser um número inteiro entre 1 e 100.");
      return;
    }
    if (!isValidScale(config)) {
      setError(
        config.scaleMode === "percent"
          ? `A escala deve ficar entre ${MIN_SCALE_PERCENT}% e ${MAX_SCALE_PERCENT}%.`
          : "Informe uma altura final maior que zero.",
      );
      return;
    }
    if (estimateError) {
      setError(estimateError);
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
          Visualização demonstrativa • o tamanho final é definido em “Tamanho final”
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

      {scaleAvailable && (
        <section className={`${cardClass} flex flex-col gap-5`}>
          <h2 className="text-xl font-semibold text-ink">Tamanho final</h2>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
              Definir o tamanho por
              <select
                value={config.scaleMode}
                onChange={(event) =>
                  onChange({
                    scaleMode: event.target.value as PrintConfig["scaleMode"],
                  })
                }
                className={selectClass}
              >
                <option value="percent">Percentual do arquivo</option>
                <option value="height">Altura final (mm)</option>
              </select>
            </label>

            {config.scaleMode === "percent" ? (
              <TextField
                label={`Escala (%) — de ${MIN_SCALE_PERCENT} a ${MAX_SCALE_PERCENT}`}
                type="number"
                min={MIN_SCALE_PERCENT}
                max={MAX_SCALE_PERCENT}
                step={1}
                value={Number.isNaN(config.scalePercent) ? "" : config.scalePercent}
                onChange={(event) =>
                  onChange({ scalePercent: event.target.valueAsNumber })
                }
              />
            ) : (
              <TextField
                label="Altura final (mm)"
                type="number"
                min={1}
                step={1}
                value={
                  Number.isNaN(config.targetHeightMm) ? "" : config.targetHeightMm
                }
                onChange={(event) =>
                  onChange({ targetHeightMm: event.target.valueAsNumber })
                }
              />
            )}
          </div>

          {estimate?.scale && (
            <dl className="flex flex-col gap-2 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Escala aplicada</dt>
                <dd className="text-ink">
                  {estimate.scale.scalePercent.toLocaleString("pt-BR")}%
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Medidas finais</dt>
                <dd className="text-ink">
                  {formatSizeMm(estimate.scale.finalSizeMm)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Volume por peça</dt>
                <dd className="text-ink">
                  {formatVolumeCm3(estimate.scale.volumeCm3)}
                </dd>
              </div>
            </dl>
          )}

          {estimateError && (
            <p role="alert" className="text-xs font-semibold text-warning">
              {estimateError}
            </p>
          )}

          {estimate?.scale?.warnings.map((warning) => (
            <p
              key={warning.code}
              role="note"
              className="text-xs font-semibold text-warning"
            >
              {warning.message}
            </p>
          ))}

          <p className="text-xs text-ink-muted">
            O arquivo não guarda unidade: consideramos milímetros. Dobrar a
            escala custa cerca de 8 vezes mais material, e o preço já considera
            isso.
          </p>
        </section>
      )}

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
