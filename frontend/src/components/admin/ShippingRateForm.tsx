import { useState, type SubmitEvent } from "react";
import { getErrorMessage } from "../../lib/api";
import { centsToInput, parsePriceToCents } from "../../lib/format";
import { REGION_INFO } from "../../lib/shippingRegions";
import { updateShippingRate } from "../../services/adminService";
import type { ShippingRate } from "../../types/admin";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextField from "../ui/TextField";
import { useConfirm } from "../../contexts/ConfirmContext";

type ShippingRateFormProps = {
  rate: ShippingRate;
  onSaved: (message: string) => void;
  onCancel: () => void;
};

const ShippingRateForm = ({
  rate,
  onSaved,
  onCancel,
}: ShippingRateFormProps) => {
  const [price, setPrice] = useState(centsToInput(rate.priceCents));
  const [days, setDays] = useState(String(rate.deliveryDays));
  const [active, setActive] = useState(rate.active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = useConfirm();

  const name = REGION_INFO[rate.region].name;

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const priceCents = parsePriceToCents(price);
    if (priceCents === undefined) {
      setError("Informe o valor do frete em reais (0 = grátis).");
      return;
    }

    const deliveryDays = Number(days);
    if (
      !Number.isInteger(deliveryDays) ||
      deliveryDays < 1 ||
      deliveryDays > 90
    ) {
      setError("O prazo deve ficar entre 1 e 90 dias úteis.");
      return;
    }

    const changes: Partial<Omit<ShippingRate, "region">> = {};
    if (priceCents !== rate.priceCents) changes.priceCents = priceCents;
    if (deliveryDays !== rate.deliveryDays) changes.deliveryDays = deliveryDays;
    if (active !== rate.active) changes.active = active;

    if (Object.keys(changes).length === 0) {
      onCancel();
      return;
    }

    if (
      changes.active === false &&
      !(await confirm({
        title: `Pausar o frete para a região ${name}?`,
        message:
          "Novos pedidos de impressão com entrega lá ficam bloqueados até você reativar.",
        confirmLabel: "Pausar frete",
        danger: true,
      }))
    ) {
      return;
    }

    setBusy(true);

    try {
      await updateShippingRate(rate.region, changes);
      onSaved(`Frete da região ${name} atualizado. Vale para novos pedidos.`);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível salvar o frete."));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-3 items-end gap-4">
        <TextField
          label="Valor do frete (R$) *"
          inputMode="decimal"
          value={price}
          disabled={busy}
          onChange={(event) => setPrice(event.target.value)}
        />
        <TextField
          label="Prazo (dias úteis) *"
          inputMode="numeric"
          value={days}
          disabled={busy}
          onChange={(event) => setDays(event.target.value)}
        />
        <div className="pb-3.5">
          <Checkbox
            label="Entregar nesta região"
            checked={active}
            disabled={busy}
            onChange={(event) => setActive(event.target.checked)}
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={busy}>
          {busy ? "Salvando..." : "Salvar região"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={onCancel}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
};

export default ShippingRateForm;
