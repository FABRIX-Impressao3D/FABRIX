import { Info } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatCep, formatFileSize, formatPhone } from "../../lib/format";
import {
  finishLabel,
  formatShippingAddress,
  materialName,
  scalePayload,
  validateAddress,
} from "../../lib/printOptions";
import { createPrintRequest } from "../../services/printService";
import type {
  PrintConfig,
  PrintRequest,
  PrintSource,
  ShippingAddress,
} from "../../types/print";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import Notice from "../ui/Notice";
import TextField from "../ui/TextField";

const cardClass = "rounded-xl border border-line bg-card p-6";

type PrintReviewStepProps = {
  source: PrintSource;
  config: PrintConfig;
  address: ShippingAddress;
  onAddressChange: (changes: Partial<ShippingAddress>) => void;
  onEditConfig: () => void;
  onCreated: (request: PrintRequest) => void;
};

const PrintReviewStep = ({
  source,
  config,
  address,
  onAddressChange,
  onEditConfig,
  onCreated,
}: PrintReviewStepProps) => {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name =
    source.kind === "model"
      ? source.model.title
      : `${source.fileName} • ${formatFileSize(source.sizeBytes)}`;

  const rows = [
    {
      label: "Material / cor",
      value: `${materialName(config.material)} / ${config.color}`,
    },
    { label: "Acabamento", value: finishLabel(config.layerHeightMm) },
    { label: "Preenchimento", value: `${config.infillPercentage}%` },
    {
      label: "Quantidade",
      value: `${config.quantity} ${config.quantity === 1 ? "unidade" : "unidades"}`,
    },
  ];

  const handleSubmit = async () => {
    const addressError = validateAddress(address);
    if (addressError) return setError(addressError);
    if (!confirmed)
      return setError("Confirme que revisou o arquivo e as especificações.");

    setError(null);
    setBusy(true);

    try {
      const request = await createPrintRequest({
        ...(source.kind === "model"
          ? { digitalModelId: source.model.id }
          : { customFileKey: source.fileKey }),
        material: config.material,
        color: config.color,
        infillPercentage: config.infillPercentage,
        layerHeightMm: config.layerHeightMm,
        quantity: config.quantity,
        ...scalePayload(config),
        ...(config.notes.trim() && { notes: config.notes.trim() }),
        shippingAddress: formatShippingAddress(address),
      });
      onCreated(request);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar a solicitação."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">
          Arquivo e especificações
        </h2>
        <p className="text-[15px] font-semibold text-ink">{name}</p>
        <dl className="flex flex-col gap-3 text-[13px]">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4">
              <dt className="text-ink-muted">{row.label}</dt>
              <dd className="text-right text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
        {config.notes.trim() && (
          <p className="text-[13px] text-ink-muted">
            Observações: {config.notes.trim()}
          </p>
        )}
        <div>
          <Button variant="secondary" disabled={busy} onClick={onEditConfig}>
            Editar configuração
          </Button>
        </div>
      </section>

      <fieldset
        disabled={busy}
        className={`${cardClass} flex min-w-0 flex-col gap-5`}
      >
        <legend className="sr-only">Endereço de entrega</legend>
        <h2 className="text-xl font-semibold text-ink">Endereço de entrega</h2>

        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Quem vai receber *"
            autoComplete="name"
            value={address.recipient}
            onChange={(event) =>
              onAddressChange({ recipient: event.target.value })
            }
          />
          <TextField
            label="Telefone para contato"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={15}
            value={address.phone}
            onChange={(event) =>
              onAddressChange({ phone: formatPhone(event.target.value) })
            }
          />
        </div>

        <div className="grid grid-cols-[160px_1fr_120px] gap-4">
          <TextField
            label="CEP *"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={9}
            value={address.cep}
            onChange={(event) =>
              onAddressChange({ cep: formatCep(event.target.value) })
            }
          />
          <TextField
            label="Rua *"
            autoComplete="address-line1"
            value={address.street}
            onChange={(event) =>
              onAddressChange({ street: event.target.value })
            }
          />
          <TextField
            label="Número *"
            value={address.number}
            onChange={(event) =>
              onAddressChange({ number: event.target.value })
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <TextField
            label="Complemento"
            autoComplete="address-line2"
            value={address.complement}
            onChange={(event) =>
              onAddressChange({ complement: event.target.value })
            }
          />
          <TextField
            label="Bairro *"
            value={address.district}
            onChange={(event) =>
              onAddressChange({ district: event.target.value })
            }
          />
        </div>

        <div className="grid grid-cols-[1fr_120px] gap-4">
          <TextField
            label="Cidade *"
            autoComplete="address-level2"
            value={address.city}
            onChange={(event) => onAddressChange({ city: event.target.value })}
          />
          <TextField
            label="UF *"
            autoComplete="address-level1"
            maxLength={2}
            value={address.state}
            onChange={(event) =>
              onAddressChange({ state: event.target.value.toUpperCase() })
            }
          />
        </div>
      </fieldset>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Pagamento depois da cotação"
      >
        Ao enviar, a equipe valida o arquivo e confirma o preço e o frete. O
        pagamento fica disponível em “Minhas impressões” quando a cotação
        estiver pronta. Nada é cobrado agora.
      </Notice>

      <Checkbox
        label="Revisei o arquivo, a configuração e o endereço. Autorizo a equipe a preparar a cotação. *"
        checked={confirmed}
        disabled={busy}
        onChange={(event) => setConfirmed(event.target.checked)}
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
        <Button disabled={busy} onClick={handleSubmit}>
          {busy ? "Enviando..." : "Enviar solicitação"}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={onEditConfig}>
          Voltar à configuração
        </Button>
      </div>
    </>
  );
};

export default PrintReviewStep;
