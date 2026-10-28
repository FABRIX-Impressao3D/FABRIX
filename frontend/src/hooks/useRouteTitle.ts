import { useMatches, type UIMatch } from "react-router";
import type { RouteHandle } from "../layouts/SidebarLayout";
import usePageTitle from "./usePageTitle";

// Título vindo da rota aberta: `handle.title` ou o último item do breadcrumb.
// Com `dynamicTitle`, quem define é a própria página (nome do produto etc.),
// para que só um dos dois escreva o título.
const useRouteTitle = () => {
  const matches = useMatches() as UIMatch<unknown, RouteHandle | undefined>[];
  const route = matches.at(-1);
  const handle = route?.handle;
  const title =
    handle?.title ?? handle?.crumbs?.(route?.params ?? {}).at(-1)?.label;

  usePageTitle(title, !handle?.dynamicTitle);
};

export default useRouteTitle;