import { useState, type SubmitEvent } from "react";
import { getErrorMessage } from "../../lib/api";
import { fromDateInput, toDateInput } from "../../lib/couponStatus";
import { centsToInput, parsePriceToCents } from "../../lib/format";
import { createCoupon, updateCoupon } from "../../services/adminService";
import type { AdminCoupon, CouponPayload, CouponType } from "../../types/admin";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextField from "../ui/TextField";

const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const CODE_PATTERN = /^[A-Z0-9_-]{3,32}$/;

type FormState = {
  code: string;
  type: CouponType;
  value: string;
  minOrder: string;
  maxRedemptions: string;
  maxPerUser: string;
  startsAt: string;
  expiresAt: string;
  active: boolean;
};

const toForm = (coupon?: AdminCoupon): FormState => ({
  code: coupon?.code ?? "",
  type: coupon?.type ?? "percent",
  value: !coupon
    ? ""
    : coupon.type === "percent"
      ? String(coupon.value)
      : centsToInput(coupon.value),
  minOrder: coupon?.minOrderCents ? centsToInput(coupon.minOrderCents) : "",
  maxRedemptions: coupon?.maxRedemptions ? String(coupon.maxRedemptions) : "",
  maxPerUser: String(coupon?.maxPerUser ?? 1),
  startsAt: coupon?.startsAt ? toDateInput(coupon.startsAt) : "",
  expiresAt: coupon?.expiresAt ? toDateInput(coupon.expiresAt) : "",
  active: coupon?.active ?? true,
});

const isPositiveInt = (value: number) => Number.isInteger(value) && value >= 1;

// Formulário -> corpo da API. Devolve a mensagem do primeiro erro encontrado.
const toPayload = (form: FormState): CouponPayload | string => {
  const value =
    form.type === "percent"
      ? Number(form.value)
      : (parsePriceToCents(form.value) ?? 0);

  if (!isPositiveInt(value) || (form.type === "percent" && value > 100)) {
    return form.type === "percent"
      ? "O desconto percentual vai de 1 a 100."
      : "Informe o valor do desconto em reais.";
  }

  const minOrderCents = form.minOrder.trim()
    ? parsePriceToCents(form.minOrder)
    : 0;
  if (minOrderCents === undefined) return "O pedido mínimo é inválido.";

  const maxRedemptions = form.maxRedemptions.trim()
    ? Number(form.maxRedemptions)
    : null;
  if (maxRedemptions !== null && !isPositiveInt(maxRedemptions)) {
    return "O limite total de usos deve ser um número inteiro.";
  }

  const maxPerUser = Number(form.maxPerUser);
  if (!isPositiveInt(maxPerUser)) {
    return "O limite por pessoa deve ser um número inteiro.";
  }

  if (form.startsAt && form.expiresAt && form.expiresAt < form.startsAt) {
    return "A validade deve terminar depois do início.";
  }

  return {
    type: form.type,
    value,
    minOrderCents,
    maxRedemptions,
    maxPerUser,
    startsAt: form.startsAt ? fromDateInput(form.startsAt, "start") : null,
    expiresAt: form.expiresAt ? fromDateInput(form.expiresAt, "end") : null,
    active: form.active,
  };
};

type CouponFormProps = {
  coupon?: AdminCoupon;
  onSaved: (message: string) => void;
  onCancel: () => void;
};

const CouponForm = ({ coupon, onSaved, onCancel }: CouponFormProps) => {
  const [form, setForm] = useState(() => toForm(coupon));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!coupon && !CODE_PATTERN.test(form.code)) {
      setError(
        "O código deve ter de 3 a 32 caracteres (letras, números, _ e -).",
      );
      return;
    }

    const payload = toPayload(form);
    if (typeof payload === "string") {
      setError(payload);
      return;
    }

    setBusy(true);

    try {
      if (coupon) {
        await updateCoupon(coupon.id, payload);
        onSaved(`Cupom ${coupon.code} atualizado.`);
      } else {
        const created = await createCoupon({ ...payload, code: form.code });
        onSaved(`Cupom ${created.code} criado.`);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível salvar o cupom."));
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-xl border border-action/40 bg-card p-6"
    >
      <h2 className="text-xl font-semibold text-ink">
        {coupon ? `Gerenciar ${coupon.code}` : "Criar cupom"}
      </h2>

      <div className="grid grid-cols-3 gap-4">
        <TextField
          label="Código *"
          value={form.code}
          maxLength={32}
          disabled={busy || Boolean(coupon)}
          placeholder="BEMVINDO10"
          onChange={(event) => update("code", event.target.value.toUpperCase())}
        />

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Tipo de desconto *
          <select
            value={form.type}
            disabled={busy}
            onChange={(event) =>
              update("type", event.target.value as CouponType)
            }
            className={selectClass}
          >
            <option value="percent">Percentual (%)</option>
            <option value="fixed">Valor fixo (R$)</option>
          </select>
        </label>

        <TextField
          label={form.type === "percent" ? "Desconto (%) *" : "Desconto (R$) *"}
          inputMode="decimal"
          value={form.value}
          disabled={busy}
          placeholder={form.type === "percent" ? "10" : "15,00"}
          onChange={(event) => update("value", event.target.value)}
        />

        <TextField
          label="Pedido mínimo (R$)"
          inputMode="decimal"
          value={form.minOrder}
          disabled={busy}
          placeholder="Sem mínimo"
          onChange={(event) => update("minOrder", event.target.value)}
        />

        <TextField
          label="Limite total de usos"
          inputMode="numeric"
          value={form.maxRedemptions}
          disabled={busy}
          placeholder="Sem limite"
          onChange={(event) => update("maxRedemptions", event.target.value)}
        />

        <TextField
          label="Usos por pessoa *"
          inputMode="numeric"
          value={form.maxPerUser}
          disabled={busy}
          onChange={(event) => update("maxPerUser", event.target.value)}
        />

        <TextField
          label="Início"
          type="date"
          value={form.startsAt}
          disabled={busy}
          onChange={(event) => update("startsAt", event.target.value)}
        />

        <TextField
          label="Validade (encerra às 23h59)"
          type="date"
          value={form.expiresAt}
          disabled={busy}
          onChange={(event) => update("expiresAt", event.target.value)}
        />
      </div>

      <Checkbox
        label="Cupom ativo (desmarque para pausar novos usos)"
        checked={form.active}
        disabled={busy}
        onChange={(event) => update("active", event.target.checked)}
      />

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
          {busy ? "Salvando..." : coupon ? "Salvar alterações" : "Criar cupom"}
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

export default CouponForm;
