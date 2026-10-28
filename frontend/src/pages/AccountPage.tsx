import { useState, type SubmitEvent } from "react";
import { Store } from "lucide-react";
import { Link } from "react-router";
import AddressBook from "../components/account/AddressBook";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Checkbox from "../components/ui/Checkbox";
import Notice from "../components/ui/Notice";
import TextField from "../components/ui/TextField";
import { useAuth } from "../contexts/AuthContext";
import { getErrorMessage } from "../lib/api";
import {
  formatCpf,
  formatPhone,
  isValidCpf,
  isValidPhone,
  onlyDigits,
} from "../lib/format";
import { uploadStorefrontImage } from "../services/storefrontService";
import { updateMe, type UpdateProfilePayload } from "../services/userService";
import type { User } from "../types/auth";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const AvatarSection = ({ user }: { user: User }) => {
  const { updateUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const save = async (avatarKey: string | null, done: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      updateUser(await updateMe({ avatarKey }));
      setMessage(done);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível salvar a foto."));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;

    if (file.size > MAX_AVATAR_BYTES) {
      setError("A foto deve ter no máximo 2 MB.");
      setMessage(null);
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const { fileKey } = await uploadStorefrontImage("avatar", file);
      await save(fileKey, "Foto de perfil atualizada.");
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar a foto."));
      setBusy(false);
    }
  };

  return (
    <section className="flex items-center gap-6 rounded-xl border border-line bg-card p-6">
      <Avatar
        name={user.name}
        url={user.avatarUrl}
        className="size-20 text-2xl"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="text-xl font-semibold text-ink">Foto de perfil</h2>
        <p className="text-[13px] text-ink-muted">
          PNG, JPG ou WebP, até 2 MB. Sem foto, mostramos as suas iniciais.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <label
            className={`inline-flex h-[38px] cursor-pointer items-center rounded-lg border border-line bg-card px-3.5 text-[13px] font-semibold text-navy hover:bg-page focus-within:ring-2 focus-within:ring-action/30 ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            {user.avatarUrl ? "Trocar foto" : "Adicionar foto"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              className="sr-only"
              onChange={(event) => {
                void handleFile(event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
          </label>
          {user.avatarUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => save(null, "Foto removida.")}
              className="text-[13px] font-semibold text-action disabled:opacity-60"
            >
              Remover foto
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-[13px] font-semibold text-warning">
            {error}
          </p>
        )}
        {message && !error && (
          <p role="status" className="text-[13px] font-semibold text-navy">
            {message}
          </p>
        )}
      </div>
    </section>
  );
};

const PersonalDataForm = ({ user }: { user: User }) => {
  const { updateUser } = useAuth();

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(formatPhone(user.phone ?? ""));
  const [cpf, setCpf] = useState(formatCpf(user.cpf ?? ""));
  const [newsletter, setNewsletter] = useState(user.newsletter ?? false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (!name.trim()) {
      setError("O nome não pode estar vazio.");
      return;
    }
    if (!isValidPhone(phone)) {
      setError("Informe um telefone válido com DDD.");
      return;
    }
    if (cpf && !isValidCpf(cpf)) {
      setError("Informe um CPF válido.");
      return;
    }

    // Envia só o que mudou.
    const payload: UpdateProfilePayload = {};
    if (name.trim() !== user.name) payload.name = name.trim();
    if (onlyDigits(phone) !== (user.phone ?? "")) {
      payload.phone = onlyDigits(phone);
    }
    if (onlyDigits(cpf) !== (user.cpf ?? "")) {
      payload.cpf = cpf ? onlyDigits(cpf) : null;
    }
    if (newsletter !== (user.newsletter ?? false)) {
      payload.newsletter = newsletter;
    }

    if (Object.keys(payload).length === 0) {
      setSaved(true);
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateMe(payload);
      updateUser(updated);
      setName(updated.name);
      setPhone(formatPhone(updated.phone ?? ""));
      setCpf(formatCpf(updated.cpf ?? ""));
      setNewsletter(updated.newsletter ?? false);
      setSaved(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Não foi possível salvar as alterações."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-xl border border-line bg-card p-6"
    >
      <h2 className="text-xl font-semibold text-ink">Dados pessoais</h2>
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        <TextField
          label="Nome completo"
          autoComplete="name"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField label="E-mail" value={user.email} readOnly />
        <TextField
          label="Telefone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={15}
          required
          placeholder="(11) 99999-1234"
          value={phone}
          onChange={(e) => setPhone(formatPhone(e.target.value))}
        />
        <TextField
          label="CPF (opcional)"
          inputMode="numeric"
          maxLength={14}
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(e) => setCpf(formatCpf(e.target.value))}
        />
      </div>

      <Checkbox
        label="Quero receber novidades e inspirações por e-mail."
        checked={newsletter}
        onChange={(e) => setNewsletter(e.target.checked)}
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}
      {saved && !error && (
        <p
          role="status"
          className="rounded-lg bg-blue-soft px-4 py-3 text-[13px] font-semibold text-navy"
        >
          Alterações salvas.
        </p>
      )}

      <div>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Salvando..." : "Salvar alterações"}
        </Button>
      </div>
    </form>
  );
};

const AccountPage = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Sua conta, do seu jeito
        </h1>
        <p className="text-[15px] text-ink-muted">
          Gerencie suas informações, endereços e preferências.
        </p>
      </div>

      <AvatarSection user={user} />

      <PersonalDataForm user={user} />

      <AddressBook />

      {user.sellerAuthorized && (
        <Notice
          icon={<Store size={20} className="text-action" aria-hidden />}
          title="Você também pode vender"
        >
          Seu acesso de vendedor está ativo.{" "}
          <Link to="/vendedor" className="font-semibold text-action">
            Abrir painel do vendedor
          </Link>
        </Notice>
      )}
    </>
  );
};

export default AccountPage;
