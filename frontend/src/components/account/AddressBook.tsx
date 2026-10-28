import { useState } from "react";
import useAddresses from "../../hooks/useAddresses";
import { getErrorMessage } from "../../lib/api";
import { formatCep, formatPhone } from "../../lib/format";
import { EMPTY_ADDRESS, validateAddress } from "../../lib/printOptions";
import {
  createAddress,
  deleteAddress,
  toAddressPayload,
  updateAddress,
  type SavedAddress,
} from "../../services/addressService";
import type { ShippingAddress } from "../../types/print";
import AddressFields from "../address/AddressFields";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import TextField from "../ui/TextField";
import { useConfirm } from "../../contexts/ConfirmContext";

const toForm = (address: SavedAddress): ShippingAddress => ({
  recipient: address.recipient,
  phone: formatPhone(address.phone ?? ""),
  cep: formatCep(address.cep),
  street: address.street,
  number: address.number,
  complement: address.complement ?? "",
  district: address.district,
  city: address.city,
  state: address.state,
});

type Editing = { id: string | null; label: string; isDefault: boolean };

const AddressBook = () => {
  const { addresses, loading, error, refresh } = useAddresses();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [form, setForm] = useState<ShippingAddress>(EMPTY_ADDRESS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const confirm = useConfirm();

  const startNew = () => {
    setMessage(null);
    setForm(EMPTY_ADDRESS);
    setEditing({ id: null, label: "", isDefault: false });
  };

  const startEdit = (address: SavedAddress) => {
    setMessage(null);
    setForm(toForm(address));
    setEditing({
      id: address.id,
      label: address.label ?? "",
      isDefault: address.isDefault,
    });
  };

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setMessage(null);

    try {
      await action();
      refresh();
    } catch (err) {
      setMessage(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handleSave = () => {
    if (!editing) return;

    const problem = validateAddress(form);
    if (problem) return setMessage(problem);

    void run(async () => {
      const payload = {
        ...toAddressPayload(form),
        label: editing.label.trim() || null,
        isDefault: editing.isDefault,
      };

      if (editing.id) {
        await updateAddress(editing.id, {
          ...payload,
          // limpar o campo no formulário precisa limpar no servidor
          phone: form.phone.trim() ? payload.phone : "",
          complement: form.complement.trim() ? payload.complement : "",
        });
      } else {
        await createAddress(payload);
      }
      setEditing(null);
    }, "Não foi possível salvar o endereço.");
  };

  return (
    <section
      aria-label="Endereços"
      className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-ink">Endereços</h2>
        {!editing && (
          <Button variant="secondary" size="sm" onClick={startNew}>
            Adicionar endereço
          </Button>
        )}
      </div>

      {loading && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando endereços...
        </p>
      )}
      {error && (
        <p role="alert" className="text-[13px] font-semibold text-warning">
          {error}
        </p>
      )}

      {addresses && addresses.length === 0 && !editing && (
        <p className="text-[13px] text-ink-muted">
          Você ainda não cadastrou endereços. Eles aparecem na hora de pedir uma
          impressão.
        </p>
      )}

      {!editing && addresses && addresses.length > 0 && (
        <ul className="flex flex-col gap-3">
          {addresses.map((address) => (
            <li
              key={address.id}
              className="flex items-start justify-between gap-4 rounded-lg border border-line p-4"
            >
              <div className="flex flex-col gap-1 text-[13px] text-ink">
                <p className="flex items-center gap-2 font-semibold">
                  {address.label || "Endereço"}
                  {address.isDefault && (
                    <span className="rounded-full bg-blue-soft px-2 py-0.5 text-[11px] text-action">
                      Principal
                    </span>
                  )}
                </p>
                <p>{address.recipient}</p>
                <p className="text-ink-muted">
                  {address.street}, {address.number}
                  {address.complement ? ` • ${address.complement}` : ""}
                </p>
                <p className="text-ink-muted">
                  {address.district} • {address.city}/{address.state} • CEP{" "}
                  {formatCep(address.cep)}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                {!address.isDefault && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () =>
                          updateAddress(address.id, { isDefault: true }).then(
                            () => undefined,
                          ),
                        "Não foi possível definir o endereço principal.",
                      )
                    }
                  >
                    Tornar principal
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => startEdit(address)}
                >
                  Editar
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  aria-label={`Excluir ${address.label || "endereço"}`}
                  onClick={async () => {
                    const ok = await confirm({
                      title: "Excluir este endereço?",
                      message:
                        "Ele deixa de aparecer nas próximas impressões. Pedidos já feitos não mudam.",
                      confirmLabel: "Excluir endereço",
                      danger: true,
                    });
                    if (!ok) return;
                    void run(
                      () => deleteAddress(address.id),
                      "Não foi possível excluir o endereço.",
                    );
                  }}
                >
                  Excluir
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5">
          <legend className="sr-only">
            {editing.id ? "Editar endereço" : "Novo endereço"}
          </legend>
          <div className="max-w-60">
            <TextField
              label="Nome do endereço (Casa, Trabalho...)"
              maxLength={30}
              value={editing.label}
              onChange={(event) =>
                setEditing({ ...editing, label: event.target.value })
              }
            />
          </div>

          <AddressFields
            address={form}
            onChange={(changes) =>
              setForm((current) => ({ ...current, ...changes }))
            }
          />

          <Checkbox
            label="Usar como endereço principal"
            checked={editing.isDefault}
            onChange={(event) =>
              setEditing({ ...editing, isDefault: event.target.checked })
            }
          />

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSave}>
              {busy ? "Salvando..." : "Salvar endereço"}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
          </div>
        </fieldset>
      )}

      {message && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {message}
        </p>
      )}
    </section>
  );
};

export default AddressBook;
