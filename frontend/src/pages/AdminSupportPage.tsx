import { Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import useResource from "../hooks/useResource";
import { formatDateTime } from "../lib/format";
import {
  SUPPORT_STATUSES,
  SUPPORT_STATUS_INFO,
  SUPPORT_SUBJECT_LABELS,
} from "../lib/supportStatus";
import { listSupportRequests } from "../services/adminService";
import type { SupportRequestStatus, SupportSubject } from "../types/support";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const SUBJECTS = Object.keys(SUPPORT_SUBJECT_LABELS) as SupportSubject[];

const loadPage = (
  arg: {
    status: SupportRequestStatus | undefined;
    subject: SupportSubject | undefined;
    q: string;
    page: number;
  },
  signal: AbortSignal,
) => listSupportRequests({ ...arg, limit: PAGE_SIZE }, signal);

// Sem ?status a caixa abre nos abertos; "todos" tira o filtro.
const parseStatus = (value: string | null) =>
  value === "todos"
    ? undefined
    : (SUPPORT_STATUSES.find((status) => status === value) ?? "open");

const parseSubject = (value: string | null) =>
  SUBJECTS.find((subject) => subject === value);

const AdminSupportPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get("status"));
  const subject = parseSubject(searchParams.get("assunto"));
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const [term, setTerm] = useState(q);

  const { data, loading, error } = useResource(
    loadPage,
    { status, subject, q, page },
    "Não foi possível carregar os chamados.",
  );

  // Mudar aba, assunto ou busca volta para a primeira página.
  const updateFilters = (changes: {
    status?: string;
    assunto?: string;
    q?: string;
  }) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) =>
      value ? next.set(key, value) : next.delete(key),
    );
    next.delete("pagina");
    setSearchParams(next);
  };

  const handleSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilters({ q: term.trim() });
  };

  const changePage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("pagina", String(next));
    setSearchParams(params);
  };

  const total = data
    ? SUPPORT_STATUSES.reduce((sum, value) => sum + data.counts[value], 0)
    : undefined;

  const tabs = [
    ...SUPPORT_STATUSES.map((value) => ({
      value,
      label: SUPPORT_STATUS_INFO[value].plural,
      count: data?.counts[value],
    })),
    { value: "todos", label: "Todos", count: total },
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Caixa de suporte
        </h1>
        <p className="text-[15px] text-ink-muted">
          Mensagens enviadas pelo “Fale com a Fabrix”. A resposta vai por
          e-mail; aqui você acompanha o status.
        </p>
      </div>

      <div
        role="group"
        aria-label="Status dos chamados"
        className="flex gap-x-6 border-b border-line"
      >
        {tabs.map((tab) => {
          const active = (status ?? "todos") === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() => updateFilters({ status: tab.value })}
              className={`-mb-px border-b-2 pb-3 text-[15px] ${
                active
                  ? "border-action font-semibold text-action"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && ` (${tab.count})`}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <form
          role="search"
          onSubmit={handleSearch}
          className="flex min-w-80 flex-1 gap-3"
        >
          <SearchField
            className="flex-1"
            aria-label="Buscar chamados"
            placeholder="Nome, e-mail, nº do pedido ou protocolo"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Assunto
          <select
            value={subject ?? ""}
            onChange={(event) => updateFilters({ assunto: event.target.value })}
            className={selectClass}
          >
            <option value="">Todos os assuntos</option>
            {SUBJECTS.map((value) => (
              <option key={value} value={value}>
                {SUPPORT_SUBJECT_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-warning-soft px-4 py-3 text-[13px] font-semibold text-warning"
        >
          {error}
        </p>
      )}

      <section
        className="rounded-xl border border-line bg-card"
        aria-busy={loading}
      >
        {!data ? (
          <TableSkeleton label="Carregando chamados..." columns={5} />
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Nenhum chamado encontrado com esses filtros.
          </p>
        ) : (
          <table
            className={`animate-fade-up w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Chamado</th>
                <th className="px-4 py-3 font-semibold">Quem escreveu</th>
                <th className="px-4 py-3 font-semibold">Mensagem</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((request) => {
                const info = SUPPORT_STATUS_INFO[request.status];
                return (
                  <tr
                    key={request.id}
                    className="border-t border-line align-top"
                  >
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">
                        {request.protocol}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {formatDateTime(request.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">{request.name}</p>
                      <p className="text-xs text-ink-muted">{request.email}</p>
                      <p className="text-xs text-ink-muted">
                        {request.userId ? "Com conta" : "Visitante"}
                      </p>
                    </td>
                    <td className="max-w-md px-4 py-4">
                      <p className="text-xs font-semibold text-ink">
                        {SUPPORT_SUBJECT_LABELS[request.subject]}
                        {request.orderReference &&
                          ` • ${request.orderReference}`}
                      </p>
                      <p className="line-clamp-2 text-[13px] text-ink-muted">
                        {request.excerpt}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={info.tone}>{info.label}</Badge>
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/admin/suporte/${request.id}`}
                        className="font-semibold text-action"
                      >
                        Abrir
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {data && data.items.length > 0 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3">
            <p className="text-xs text-ink-muted">
              Mostrando {data.items.length} de {data.pagination.totalItems}{" "}
              chamados
            </p>
            {data.pagination.totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={data.pagination.totalPages}
                onChange={changePage}
              />
            )}
          </div>
        )}
      </section>

      <Notice
        compact
        icon={<Info size={20} className="text-action" aria-hidden />}
        title="Abertos em ordem de chegada"
      >
        Na aba Abertos o chamado mais antigo vem primeiro, para ninguém ficar
        sem resposta. Nas demais, os mais recentes aparecem antes.
      </Notice>
    </>
  );
};

export default AdminSupportPage;
