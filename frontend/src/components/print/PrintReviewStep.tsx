import { Info } from "lucide-react";
import { useEffect, useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatCep, formatFileSize } from "../../lib/format";
import {
  finishLabel,
  materialName,
  scalePayload,
  validateAddress,
} from "../../lib/printOptions";
import useAddresses from "../../hooks/useAddresses";
import { createAddress, toAddressPayload } from "../../services/addressService";
import {
  createPrintRequest,
  getShippingQuote,
} from "../../services/printService";
import AddressFields from "../address/AddressFields";
import type {
  PrintConfig,
  PrintRequest,
  PrintSource,
  ShippingAddress,
  ShippingQuote,
} from "../../types/print";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import Notice from "../ui/Notice";

const NEW_ADDRESS = "__new__";
const cardClass = "rounded-xl border border-line bg-card p-6";

type PrintReviewStepProps = {
  source: PrintSource;
  config: PrintConfig;
  address: ShippingAddress;
  onAddressChange: (changes: Partial<ShippingAddress>) => void;
  onEditConfig: () => void;
  onCreated: (request: PrintRequest) => void;
  onShippingChange: (shipping: ShippingQuote | null) => void;
};

const PrintReviewStep = ({
  source,
  config,
  address,
  onAddressChange,
  onEditConfig,
  onCreated,
  onShippingChange,
}: PrintReviewStepProps) => {
  const { addresses: savedAddresses } = useAddresses();
  // Endereço escolhido: o id de um cadastrado ou NEW_ADDRESS (digitar outro).
  // Sem escolha explícita vale o principal.
  const [choice, setChoice] = useState<string | null>(null);
  const [saveNew, setSaveNew] = useState(false);
  const defaultSaved =
    savedAddresses?.find((item) => item.isDefault) ?? savedAddresses?.[0];
  const selectedId =
    choice === NEW_ADDRESS
      ? null
      : (choice ?? defaultSaved?.id ?? null);
  // UF do destino: a do endereço escolhido ou a que está sendo digitada.
  const state =
    selectedId === null
      ? address.state.trim().toUpperCase()
      : (savedAddresses?.find((item) => item.id === selectedId)?.state ?? "");

  useEffect(() => {
    if (state.length !== 2) {
      onShippingChange(null);
      return;
    }

    const controller = new AbortController();

    getShippingQuote(state, controller.signal)
      .then(onShippingChange)
      .catch(() => {
        if (!controller.signal.aborted) onShippingChange(null);
      });

    return () => controller.abort();
  }, [state, onShippingChange]);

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
    if (selectedId === null) {
      const addressError = validateAddress(address);
      if (addressError) return setError(addressError);
    }
    if (!confirmed)
      return setError("Confirme que revisou o arquivo e as especificações.");

    setError(null);
    setBusy(true);

    try {
      let addressId = selectedId;

      // "Salvar este endereço": cadastra antes e já usa o cadastro.
      if (addressId === null && saveNew) {
        const saved = await createAddress({
          ...toAddressPayload(address),
          isDefault: false,
        });
        addressId = saved.id;
      }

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
        ...(addressId
          ? { addressId }
          : { address: toAddressPayload(address) }),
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

        {savedAddresses && savedAddresses.length > 0 && (
          <div className="flex flex-col gap-3">
            {savedAddresses.map((saved) => (
              <label
                key={saved.id}
                className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4 has-checked:border-action has-checked:bg-blue-soft"
              >
                <input
                  type="radio"
                  name="address"
                  className="mt-1"
                  checked={selectedId === saved.id}
                  onChange={() => setChoice(saved.id)}
                />
                <span className="flex flex-col gap-0.5 text-[13px] text-ink">
                  <span className="font-semibold">
                    {saved.label || "Endereço"}
                    {saved.isDefault ? " • Principal" : ""}
                  </span>
                  <span>{saved.recipient}</span>
                  <span className="text-ink-muted">
                    {saved.street}, {saved.number}
                    {saved.complement ? ` • ${saved.complement}` : ""} •{" "}
                    {saved.district} • {saved.city}/{saved.state} • CEP{" "}
                    {formatCep(saved.cep)}
                  </span>
                </span>
              </label>
            ))}
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-line p-4 has-checked:border-action has-checked:bg-blue-soft">
              <input
                type="radio"
                name="address"
                checked={selectedId === null}
                onChange={() => setChoice(NEW_ADDRESS)}
              />
              <span className="text-[13px] font-semibold text-ink">
                Usar outro endereço
              </span>
            </label>
          </div>
        )}

        {selectedId === null && (
          <>
            <AddressFields address={address} onChange={onAddressChange} />
            <Checkbox
              label="Salvar este endereço na minha conta"
              checked={saveNew}
              onChange={(event) => setSaveNew(event.target.checked)}
            />
          </>
        )}
      </fieldset>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Pagamento depois da cotação"
      >
        Ao enviar, a equipe valida o arquivo e confirma o preço (o frete já considera a região de entrega). O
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
