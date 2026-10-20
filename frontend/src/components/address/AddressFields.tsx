import { useState } from "react";
import { getErrorMessage } from "../../lib/api";
import { formatCep, formatPhone } from "../../lib/format";
import { lookupCep } from "../../services/addressService";
import type { ShippingAddress } from "../../types/print";
import TextField from "../ui/TextField";

type AddressFieldsProps = {
  address: ShippingAddress;
  onChange: (changes: Partial<ShippingAddress>) => void;
};

// Campos do endereço. Com 8 dígitos no CEP, preenche rua, bairro, cidade e UF;
// se a consulta falhar, o preenchimento manual segue valendo.
const AddressFields = ({ address, onChange }: AddressFieldsProps) => {
  const [cepStatus, setCepStatus] = useState<string | null>(null);

  const handleCep = async (value: string) => {
    const masked = formatCep(value);
    onChange({ cep: masked });
    setCepStatus(null);

    if (masked.replace(/\D/g, "").length !== 8) return;

    setCepStatus("Buscando CEP...");

    try {
      const info = await lookupCep(masked);
      onChange({
        street: info.street || address.street,
        district: info.district || address.district,
        city: info.city || address.city,
        state: info.state || address.state,
      });
      setCepStatus(null);
    } catch (err) {
      setCepStatus(
        getErrorMessage(err, "Não foi possível buscar o CEP. Preencha à mão."),
      );
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Quem vai receber *"
          autoComplete="name"
          value={address.recipient}
          onChange={(event) => onChange({ recipient: event.target.value })}
        />
        <TextField
          label="Telefone para contato"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={15}
          value={address.phone}
          onChange={(event) =>
            onChange({ phone: formatPhone(event.target.value) })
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
          onChange={(event) => void handleCep(event.target.value)}
        />
        <TextField
          label="Rua *"
          autoComplete="address-line1"
          value={address.street}
          onChange={(event) => onChange({ street: event.target.value })}
        />
        <TextField
          label="Número *"
          value={address.number}
          onChange={(event) => onChange({ number: event.target.value })}
        />
      </div>
      {cepStatus && (
        <p role="status" className="-mt-2 text-xs text-ink-muted">
          {cepStatus}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <TextField
          label="Complemento"
          autoComplete="address-line2"
          value={address.complement}
          onChange={(event) => onChange({ complement: event.target.value })}
        />
        <TextField
          label="Bairro *"
          value={address.district}
          onChange={(event) => onChange({ district: event.target.value })}
        />
      </div>

      <div className="grid grid-cols-[1fr_120px] gap-4">
        <TextField
          label="Cidade *"
          autoComplete="address-level2"
          value={address.city}
          onChange={(event) => onChange({ city: event.target.value })}
        />
        <TextField
          label="UF *"
          autoComplete="address-level1"
          maxLength={2}
          value={address.state}
          onChange={(event) =>
            onChange({ state: event.target.value.toUpperCase() })
          }
        />
      </div>
    </>
  );
};

export default AddressFields;
