import { Outlet, useMatches, type Params, type UIMatch } from "react-router";
import AccountSidebar from "../components/account/AccountSidebar";
import Breadcrumb from "../components/ui/Breadcrumb";
import Container from "../components/ui/Container";

type Crumb = { label: string; to?: string };

// Cada rota da conta declara seu trecho do breadcrumb em `handle`.
export type AccountRouteHandle = { crumbs: (params: Params) => Crumb[] };

const AccountLayout = () => {
  const matches = useMatches() as UIMatch<
    unknown,
    AccountRouteHandle | undefined
  >[];
  const crumbs = matches.flatMap(
    (match) => match.handle?.crumbs(match.params) ?? [],
  );

  return (
    <Container className="flex flex-col gap-7 pt-9 pb-16">
      <Breadcrumb items={[{ label: "Início", to: "/" }, ...crumbs]} />

      <div className="flex items-start gap-7">
        <AccountSidebar />
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Outlet />
        </div>
      </div>
    </Container>
  );
};

export default AccountLayout;
