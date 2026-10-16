import { Box, Check, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";
import useCategories from "../../hooks/useCategories";
import { getErrorMessage } from "../../lib/api";
import { formatPrice, parsePriceToCents } from "../../lib/format";
import { modelStatusInfo } from "../../lib/modelStatus";
import {
  createModel,
  updateModel,
  updateModelStatus,
  uploadModelFile,
  uploadThumbnail,
} from "../../services/sellerService";
import type { SellerModel } from "../../types/seller";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Checkbox from "../ui/Checkbox";
import FileField from "../ui/FileField";
import Notice from "../ui/Notice";
import TextArea from "../ui/TextArea";
import TextField from "../ui/TextField";

const MAX_MODEL_BYTES = 250 * 1024 * 1024;
const MAX_THUMB_BYTES = 10 * 1024 * 1024;

const EDITABLE = ["draft", "rejected", "published"];

const cardClass = "rounded-xl border border-line bg-card p-6";

const priceToInput = (cents: number): string =>
  (cents / 100).toFixed(2).replace(".", ",");

type Intent = "draft" | "review";

const ModelForm = ({ model }: { model?: SellerModel }) => {
  const navigate = useNavigate();
  const categories = useCategories();

  const [title, setTitle] = useState(model?.title ?? "");
  const [description, setDescription] = useState(model?.description ?? "");
  const [price, setPrice] = useState(
    model ? priceToInput(model.priceCents) : "",
  );
  const [categoryIds, setCategoryIds] = useState<string[]>(
    model?.categories.map((category) => category.id) ?? [],
  );
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const locked = Boolean(model) && !EDITABLE.includes(model?.status ?? "");
  const isPublished = model?.status === "published";
  const primaryIntent: Intent = isPublished ? "draft" : "review";

  const handleThumb = (file: File | null) => {
    if (file && file.size > MAX_THUMB_BYTES) {
      setError("A miniatura pode ter no máximo 10 MB.");
      return;
    }
    setError(null);
    setThumbFile(file);

    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = file ? URL.createObjectURL(file) : null;
    setThumbPreview(previewRef.current);
  };

  const handleModelFile = (file: File | null) => {
    if (file && file.size > MAX_MODEL_BYTES) {
      setError("O arquivo do modelo pode ter no máximo 250 MB.");
      return;
    }
    setError(null);
    setModelFile(file);
  };

  const toggleCategory = (id: string) =>
    setCategoryIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  const validate = (): number | null => {
    const priceCents = parsePriceToCents(price);

    if (!title.trim()) setError("Informe o nome do modelo.");
    else if (title.trim().length > 150)
      setError("O nome pode ter no máximo 150 caracteres.");
    else if (!description.trim()) setError("Informe a descrição.");
    else if (categoryIds.length === 0)
      setError("Escolha ao menos uma categoria.");
    else if (priceCents === undefined)
      setError("Informe um preço válido, por exemplo 74,90.");
    else if (!model && !modelFile) setError("Envie o arquivo 3D do modelo.");
    else return priceCents;

    return null;
  };

  const submit = async (intent: Intent) => {
    setError(null);

    const priceCents = validate();
    if (priceCents === null) return;

    setBusy(true);

    try {
      let fileKey: string | undefined;
      let thumbnailKey: string | undefined;

      if (modelFile) {
        setStep("Enviando o arquivo 3D...");
        fileKey = await uploadModelFile(modelFile);
      }
      if (thumbFile) {
        setStep("Enviando a miniatura...");
        thumbnailKey = await uploadThumbnail(thumbFile);
      }

      setStep("Salvando...");

      const payload = {
        title: title.trim(),
        description: description.trim(),
        priceCents,
        categoryIds,
        ...(fileKey && { fileKey }),
        ...(thumbnailKey && { thumbnailKey }),
      };

      const saved = model
        ? await updateModel(model.id, payload)
        : await createModel({ ...payload, fileKey: fileKey! });

      if (intent === "review" && saved.status !== "pending_review") {
        try {
          await updateModelStatus(saved.id, "pending_review");
        } catch (err) {
          navigate(`/vendedor/modelos/${saved.id}/editar`, {
            replace: true,
            state: {
              notice: `Modelo salvo como rascunho, mas não foi possível enviar para análise: ${getErrorMessage(err, "tente novamente.")}`,
            },
          });
          return;
        }
      }

      navigate("/vendedor/modelos", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Não foi possível salvar o modelo."));
    } finally {
      setBusy(false);
      setStep(null);
    }
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!locked) submit(primaryIntent);
  };

  const previewImage = thumbPreview ?? model?.thumbnailUrl ?? null;
  const previewCategory = categories.find((item) => item.id === categoryIds[0]);
  const previewPrice = parsePriceToCents(price);
  const status = modelStatusInfo[model?.status ?? "draft"];

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-[1fr_300px] items-start gap-6"
    >
      <div className="flex flex-col gap-6">
        {locked && (
          <Notice
            compact
            icon={<ShieldCheck size={20} className="text-action" aria-hidden />}
            title="Este modelo não pode ser editado agora"
          >
            Ele está “{status.label.toLowerCase()}”. Para editar, volte o modelo
            para rascunho na lista de modelos.
          </Notice>
        )}
        {isPublished && (
          <Notice
            compact
            icon={<ShieldCheck size={20} className="text-action" aria-hidden />}
            title="Editar um modelo publicado"
          >
            Ao salvar, o modelo volta para análise e sai do catálogo até ser
            aprovado novamente.
          </Notice>
        )}

        <fieldset
          disabled={locked || busy}
          className="flex min-w-0 flex-col gap-6"
        >
          <section className={`${cardClass} flex flex-col gap-5`}>
            <h2 className="text-xl font-semibold text-ink">
              Arquivo digital e prévia
            </h2>
            <FileField
              label={
                model
                  ? "Arquivo 3D (envie outro para substituir)"
                  : "Arquivo 3D *"
              }
              hint="STL, OBJ, 3MF ou ZIP • até 250 MB"
              accept=".stl,.obj,.3mf,.zip"
              file={modelFile}
              currentName={
                model
                  ? `Arquivo atual (${model.fileFormat ?? "3D"})`
                  : undefined
              }
              onChange={handleModelFile}
            />
            <FileField
              label="Miniatura do anúncio"
              hint="JPG, PNG ou WEBP • até 10 MB"
              accept=".jpg,.jpeg,.png,.webp"
              file={thumbFile}
              currentName={model?.thumbnailUrl ? "Miniatura atual" : undefined}
              onChange={handleThumb}
            />
          </section>

          <section className={`${cardClass} flex flex-col gap-5`}>
            <h2 className="text-xl font-semibold text-ink">
              Informações básicas
            </h2>
            <TextField
              label="Nome do modelo *"
              value={title}
              maxLength={150}
              onChange={(event) => setTitle(event.target.value)}
            />
            <TextArea
              label="Descrição *"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1.75 text-[13px] font-semibold text-ink">
                Categorias *
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {categories.map((category) => (
                  <Checkbox
                    key={category.id}
                    label={category.name}
                    checked={categoryIds.includes(category.id)}
                    onChange={() => toggleCategory(category.id)}
                  />
                ))}
              </div>
            </fieldset>
          </section>

          <section className={`${cardClass} flex flex-col gap-5`}>
            <h2 className="text-xl font-semibold text-ink">Preço</h2>
            <TextField
              label="Preço de venda (R$) *"
              inputMode="decimal"
              placeholder="74,90"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
            <p className="text-xs text-ink-muted">
              Preço pelo modelo digital, sem impressão ou frete. A Fabrix retém
              uma comissão sobre cada venda.
            </p>
          </section>
        </fieldset>

        <Notice
          icon={<ShieldCheck size={20} className="text-action" aria-hidden />}
          title="Antes de publicar"
        >
          Respeite direitos autorais e não anuncie modelos sem licença para
          venda. A moderação analisa o anúncio antes de ele aparecer no
          catálogo.
        </Notice>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
          >
            {error}
          </p>
        )}
        {step && (
          <p role="status" className="text-sm text-ink-muted">
            {step}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {!locked && (
            <Button
              type="submit"
              disabled={busy}
              icon={<Check size={18} aria-hidden />}
            >
              {isPublished ? "Salvar alterações" : "Enviar para análise"}
            </Button>
          )}
          {!locked && !isPublished && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => submit("draft")}
            >
              Salvar rascunho
            </Button>
          )}
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => navigate("/vendedor/modelos")}
          >
            {locked ? "Voltar" : "Cancelar"}
          </Button>
        </div>
      </div>

      <aside className="flex flex-col gap-6">
        <section className={`${cardClass} flex flex-col gap-4`}>
          <h2 className="text-xl font-semibold text-ink">Prévia do anúncio</h2>
          <div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-blue-soft">
            {previewImage ? (
              <img
                src={previewImage}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <Box size={48} className="text-action/40" aria-hidden />
            )}
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-[11px] text-ink-muted">
              {previewCategory?.name ?? "Categoria"}
            </p>
            <p className="text-[17px] leading-[1.45] font-semibold text-ink">
              {title.trim() || "Nome do modelo"}
            </p>
            <p className="text-xs text-ink-muted">Modelo digital 3D</p>
            <p className="text-[22px] leading-[1.45] font-bold text-ink">
              {previewPrice === undefined
                ? "R$ 0,00"
                : formatPrice(previewPrice)}
            </p>
          </div>
        </section>

        <section className={`${cardClass} flex flex-col gap-3`}>
          <h2 className="text-lg font-semibold text-ink">Um bom anúncio tem</h2>
          <ul className="flex flex-col gap-2 text-[13px] text-ink">
            {[
              "Arquivo principal em formato adequado",
              "Descrição clara do que o comprador recebe",
              "Preço e licença de uso claros",
              "Prévia visual do modelo",
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <Check
                  size={15}
                  className="mt-0.5 shrink-0 text-success"
                  aria-hidden
                />
                {tip}
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </form>
  );
};

export default ModelForm;
