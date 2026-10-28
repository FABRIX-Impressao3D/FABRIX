import { Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Link } from "react-router";
import Button from "../components/ui/Button";
import FileField from "../components/ui/FileField";
import Notice from "../components/ui/Notice";
import TextArea from "../components/ui/TextArea";
import TextField from "../components/ui/TextField";
import { useAuth } from "../contexts/AuthContext";
import useResource from "../hooks/useResource";
import { getErrorMessage } from "../lib/api";
import { getInitials } from "../lib/format";
import {
  getStorefront,
  updateStorefront,
  uploadStorefrontImage,
} from "../services/storefrontService";
import type { User } from "../types/auth";
import type { Storefront } from "../types/storefront";

const cardClass = "rounded-xl border border-line bg-card p-6";

const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";
const MAX_AVATAR = 2 * 1024 * 1024;
const MAX_COVER = 5 * 1024 * 1024;

const loadStorefront = (_: null, signal: AbortSignal) => getStorefront(signal);

const parseMaterials = (value: string): string[] => [
  ...new Set(
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  ),
];

type ImageState = { key: string | null; url: string | null };

const StorefrontForm = ({
  storefront,
  user,
}: {
  storefront: Storefront;
  user: User;
}) => {
  const { updateUser } = useAuth();
  const [bio, setBio] = useState(storefront.bio);
  const [city, setCity] = useState(storefront.city ?? "");
  const [materials, setMaterials] = useState(storefront.materials.join(", "));
  const [avatar, setAvatar] = useState<ImageState>({
    key: storefront.avatarKey,
    url: storefront.avatarUrl,
  });
  const [cover, setCover] = useState<ImageState>({
    key: storefront.coverKey,
    url: storefront.coverUrl,
  });
  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const busy = saving || uploading !== null;

  const handleImage = async (
    kind: "avatar" | "cover",
    file: File | null,
  ) => {
    if (!file) return;

    const limit = kind === "avatar" ? MAX_AVATAR : MAX_COVER;
    setError(null);
    setSaved(false);

    if (file.size > limit) {
      setError(
        `A imagem deve ter no máximo ${limit / (1024 * 1024)} MB.`,
      );
      return;
    }

    setUploading(kind);

    try {
      const { fileKey, url } = await uploadStorefrontImage(kind, file);
      (kind === "avatar" ? setAvatar : setCover)({ key: fileKey, url });
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível enviar a imagem."));
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (!bio.trim()) {
      setError("Escreva a apresentação da loja.");
      return;
    }

    const list = parseMaterials(materials);

    if (list.length > 10) {
      setError("Informe até 10 materiais.");
      return;
    }

    setSaving(true);

    try {
      const next = await updateStorefront({
        bio: bio.trim(),
        city: city.trim() || null,
        materials: list,
        avatarKey: avatar.key,
        coverKey: cover.key,
      });
      updateUser({ ...user, avatarUrl: next.avatarUrl });
      setAvatar({ key: next.avatarKey, url: next.avatarUrl });
      setCover({ key: next.coverKey, url: next.coverUrl });
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível salvar a vitrine."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">Imagens da loja</h2>

        <div className="flex items-center gap-5">
          {avatar.url ? (
            <img
              src={avatar.url}
              alt="Avatar da loja"
              className="size-20 shrink-0 rounded-full border border-line object-cover"
            />
          ) : (
            <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-blue-soft text-xl font-semibold text-action">
              {getInitials(storefront.storeName)}
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <FileField
              label="Avatar"
              hint="PNG, JPG ou WebP, até 2 MB. Quadrada fica melhor."
              accept={IMAGE_ACCEPT}
              file={null}
              disabled={busy}
              onChange={(file) => handleImage("avatar", file)}
            />
            {avatar.key && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setAvatar({ key: null, url: null })}
                className="self-start text-[13px] font-semibold text-action disabled:opacity-60"
              >
                Remover avatar
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {cover.url ? (
            <img
              src={cover.url}
              alt="Capa da loja"
              className="h-40 w-full rounded-xl border border-line object-cover"
            />
          ) : (
            <div
              aria-hidden
              className="flex h-40 items-end rounded-xl bg-linear-to-r from-navy to-action p-6"
            >
              <span className="text-5xl font-bold text-white/20">
                {getInitials(storefront.storeName)}
              </span>
            </div>
          )}
          <FileField
            label="Foto de capa"
            hint="PNG, JPG ou WebP, até 5 MB. Formato largo, como 1440 × 320."
            accept={IMAGE_ACCEPT}
            file={null}
            disabled={busy}
            onChange={(file) => handleImage("cover", file)}
          />
          {cover.key && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setCover({ key: null, url: null })}
              className="self-start text-[13px] font-semibold text-action disabled:opacity-60"
            >
              Remover capa
            </button>
          )}
        </div>
        {uploading && (
          <p role="status" className="text-[13px] text-ink-muted">
            Enviando imagem...
          </p>
        )}
      </section>

      <section className={`${cardClass} flex flex-col gap-5`}>
        <h2 className="text-xl font-semibold text-ink">Sobre a loja</h2>
        <TextArea
          label="Apresentação da loja *"
          value={bio}
          maxLength={2000}
          rows={6}
          disabled={busy}
          onChange={(event) => setBio(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          <TextField
            label="Cidade (opcional)"
            value={city}
            maxLength={100}
            disabled={busy}
            onChange={(event) => setCity(event.target.value)}
          />
          <TextField
            label="Materiais (opcional)"
            placeholder="PLA, PETG, resina"
            value={materials}
            disabled={busy}
            onChange={(event) => setMaterials(event.target.value)}
          />
        </div>
        <p className="text-[13px] text-ink-muted">
          O nome da loja vem da sua solicitação aprovada e não muda por aqui.
        </p>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}
      {saved && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-[13px] font-semibold text-success"
        >
          Vitrine atualizada.{" "}
          <Link to={`/criadores/${user.id}`} className="underline">
            Ver perfil público
          </Link>
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {saving ? "Salvando..." : "Salvar vitrine"}
        </Button>
      </div>
    </form>
  );
};

const SellerStorefrontPage = () => {
  const { user } = useAuth();
  const { data, error } = useResource(
    loadStorefront,
    null,
    "Não foi possível carregar a vitrine.",
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Minha vitrine
        </h1>
        <p className="text-[15px] text-ink-muted">
          Avatar, capa e texto que os compradores veem no seu perfil público.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}
      {!data && !error && (
        <p role="status" className="text-sm text-ink-muted">
          Carregando vitrine...
        </p>
      )}
      {data && user && <StorefrontForm storefront={data} user={user} />}

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Antes de publicar uma imagem"
      >
        Use só imagens suas ou que você tenha direito de usar. Imagens
        impróprias podem levar à revisão da conta.
      </Notice>
    </>
  );
};

export default SellerStorefrontPage;
