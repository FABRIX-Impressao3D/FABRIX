import { Info, Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import PrintRequestCard from "../components/print/PrintRequestCard";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import TextField from "../components/ui/TextField";
import useMyPrintRequests from "../hooks/useMyPrintRequests";
import { formatPrintProtocol } from "../lib/format";
import { printFileName } from "../lib/printOptions";
import { isPrintInProgress, printStatusInfo } from "../lib/printStatus";
import type { PrintRequest, PrintRequestStatus } from "../types/print";
import CardListSkeleton from "../components/ui/CardListSkeleton";

type Tab = "all" | "progress" | "delivered";

const TABS: {
  value: Tab;
  label: string;
  match: (r: PrintRequest) => boolean;
}[] = [
  { value: "all", label: "Todas", match: () => true },
  {
    value: "progress",
    label: "Em andamento",
    match: (r) => isPrintInProgress(r.status),
  },
  {
    value: "delivered",
    label: "Entregues",
    match: (r) => r.status === "delivered",
  },
];

const STATUSES = Object.keys(printStatusInfo) as PrintRequestStatus[];
const selectClass =
  "h-12 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const PrintRequestsPage = () => {
  const navigate = useNavigate();
  const { requests, loading, error } = useMyPrintRequests();

  const [tab, setTab] = useState<Tab>("all");
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState<"all" | PrintRequestStatus>("all");
  const [oldestFirst, setOldestFirst] = useState(false);

  const normalizedTerm = term.trim().toLowerCase();
  const tabMatch = TABS.find((item) => item.value === tab)!.match;

  const visible = (requests ?? [])
    .filter(tabMatch)
    .filter((request) => status === "all" || request.status === status)
    .filter(
      (request) =>
        !normalizedTerm ||
        printFileName(request).toLowerCase().includes(normalizedTerm) ||
        formatPrintProtocol(request.id, request.createdAt)
          .toLowerCase()
          .includes(normalizedTerm),
    )
    .sort((a, b) =>
      oldestFirst
        ? a.createdAt.localeCompare(b.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    );

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
            Minhas impressões
          </h1>
          <p className="text-[15px] text-ink-muted">
            Pedidos de impressão dos seus arquivos. Suas compras de modelos
            ficam em “Meus pedidos”.
          </p>
        </div>
        <Button onClick={() => navigate("/imprimir")}>
          Imprimir novo arquivo
        </Button>
      </div>

      {loading && <CardListSkeleton label="Carregando impressões..." />}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      {requests && (
        <>
          <div
            role="group"
            aria-label="Filtrar impressões"
            className="flex gap-6 border-b border-line"
          >
            {TABS.map((item) => {
              const active = tab === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(item.value)}
                  className={`-mb-px border-b-2 pb-3 text-[15px] ${
                    active
                      ? "border-action font-semibold text-action"
                      : "border-transparent text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label} ({requests.filter(item.match).length})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-[1fr_220px_200px] items-end gap-4">
            <TextField
              label="Buscar"
              type="search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Arquivo ou protocolo"
              icon={<Search size={18} className="text-ink-muted" aria-hidden />}
            />
            <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
              Situação
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as "all" | PrintRequestStatus)
                }
                className={selectClass}
              >
                <option value="all">Todas as situações</option>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {printStatusInfo[value].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
              Ordenar
              <select
                value={oldestFirst ? "oldest" : "newest"}
                onChange={(event) =>
                  setOldestFirst(event.target.value === "oldest")
                }
                className={selectClass}
              >
                <option value="newest">Mais recentes</option>
                <option value="oldest">Mais antigas</option>
              </select>
            </label>
          </div>

          {visible.length === 0 ? (
            <p className="text-[15px] text-ink-muted">
              {requests.length === 0
                ? "Você ainda não pediu nenhuma impressão."
                : "Nenhuma impressão encontrada para esses filtros."}
            </p>
          ) : (
            <div className="animate-fade-up flex flex-col gap-6">
              {visible.map((request) => (
                <PrintRequestCard key={request.id} request={request} />
              ))}
            </div>
          )}

          <Notice
            compact
            icon={<Info size={20} className="text-action" aria-hidden />}
            title="Um acompanhamento próprio"
          >
            Cada impressão passa por cotação, pagamento, produção e entrega,
            separada das compras de modelos digitais.
          </Notice>
        </>
      )}
    </>
  );
};

export default PrintRequestsPage;
