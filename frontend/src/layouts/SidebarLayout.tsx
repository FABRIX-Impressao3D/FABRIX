import type { ReactNode } from "react";
import { Outlet, useMatches, type Params, type UIMatch } from "react-router";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";

type Crumb = { label: string; to?: string };

// Cada rota declara em `handle` seu trecho do breadcrumb e o título da aba
// (sem `title`, vale o último item do breadcrumb; ver useRouteTitle).
export type RouteHandle = {
  title?: string;
  dynamicTitle?: boolean;
  crumbs?: (params: Params) => Crumb[];
};

const SidebarLayout = ({ sidebar }: { sidebar: ReactNode }) => {
  const matches = useMatches() as UIMatch<unknown, RouteHandle | undefined>[];
  const crumbs = matches.flatMap(
    (match) => match.handle?.crumbs?.(match.params) ?? [],
  );

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb items={[{ label: "Início", to: "/" }, ...crumbs]} />

      <div className="flex items-start gap-7">
        {sidebar}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Outlet />
        </div>
      </div>
    </Container>
  );
};

export default SidebarLayout;
