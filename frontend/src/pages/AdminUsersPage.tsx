import { Info } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { Link, useSearchParams } from "react-router";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Notice from "../components/ui/Notice";
import Pagination from "../components/ui/Pagination";
import SearchField from "../components/ui/SearchField";
import useResource from "../hooks/useResource";
import { formatDate } from "../lib/format";
import {
  USER_ROLE_FILTERS,
  userAccessInfo,
  userRoleLabel,
} from "../lib/userRole";
import { listAdminUsers } from "../services/adminService";
import type { AdminUserRole } from "../types/admin";
import TableSkeleton from "../components/ui/TableSkeleton";

const PAGE_SIZE = 10;

const selectClass =
  "h-11 rounded-lg border border-line bg-card px-3.5 text-sm text-ink";

const ROLES = Object.keys(USER_ROLE_FILTERS) as AdminUserRole[];

const loadPage = (
  arg: { q: string; role: AdminUserRole | undefined; page: number },
  signal: AbortSignal,
) => listAdminUsers({ ...arg, limit: PAGE_SIZE }, signal);

const parseRole = (value: string | null) =>
  ROLES.find((role) => role === value);

const AdminUsersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const role = parseRole(searchParams.get("papel"));
  const page = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const [term, setTerm] = useState(q);

  const { data, loading, error } = useResource(
    loadPage,
    { q, role, page },
    "Não foi possível carregar os usuários.",
  );

  // Mudar busca ou papel volta para a primeira página.
  const updateFilters = (changes: { q?: string; papel?: string }) => {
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

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[40px] leading-[1.2] font-bold text-ink">
          Gerenciar usuários
        </h1>
        <p className="text-[15px] text-ink-muted">
          Consulte contas, papéis e acessos. Alterações sensíveis exigem motivo
          e confirmação.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <form
          role="search"
          onSubmit={handleSearch}
          className="flex min-w-80 flex-1 gap-3"
        >
          <SearchField
            className="flex-1"
            aria-label="Buscar por nome ou e-mail"
            placeholder="Nome ou e-mail"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
          <Button type="submit" variant="secondary">
            Buscar
          </Button>
        </form>

        <label className="flex flex-col gap-1.75 text-[13px] font-semibold text-ink">
          Papel
          <select
            value={role ?? ""}
            onChange={(event) => updateFilters({ papel: event.target.value })}
            className={selectClass}
          >
            <option value="">Todos os papéis</option>
            {ROLES.map((value) => (
              <option key={value} value={value}>
                {USER_ROLE_FILTERS[value]}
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
          <TableSkeleton label="Carregando usuários..." columns={5} />
        ) : data.items.length === 0 ? (
          <p className="p-6 text-[15px] text-ink-muted">
            Nenhum usuário encontrado com esses filtros.
          </p>
        ) : (
          <table
            className={`animate-fade-up w-full text-left text-sm ${loading ? "opacity-60" : ""}`}
          >
            <thead className="bg-page text-xs text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Usuário</th>
                <th className="px-4 py-3 font-semibold">Papel</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 font-semibold">Cadastro</th>
                <th className="px-4 py-3 font-semibold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((user) => {
                const access = userAccessInfo(user);
                return (
                  <tr key={user.id} className="border-t border-line">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-ink">{user.name}</p>
                      <p className="text-xs text-ink-muted">{user.email}</p>
                    </td>
                    <td className="px-4 py-4 text-ink">
                      {userRoleLabel(user)}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={access.tone}>{access.label}</Badge>
                    </td>
                    <td className="px-4 py-4 text-ink-muted">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/admin/usuarios/${user.id}`}
                        className="font-semibold text-action"
                      >
                        Abrir detalhe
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
              usuários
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
        title="Acesso com responsabilidade"
      >
        Revogar ou restaurar o acesso de vendedor exige motivo e fica no
        histórico do usuário. Use o detalhe para conferir a atividade antes.
      </Notice>
    </>
  );
};

export default AdminUsersPage;
