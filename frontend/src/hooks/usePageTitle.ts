import { useEffect } from "react";

const SITE_NAME = "Fabrix";
// O mesmo do index.html: vale na Home e enquanto o app não carregou.
const DEFAULT_TITLE = "Fabrix · Modelos digitais 3D";

// Título da aba do navegador: "Catálogo · Fabrix".
const usePageTitle = (title?: string | null, enabled = true) => {
  useEffect(() => {
    if (!enabled) return;
    document.title = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE;
  }, [title, enabled]);
};

export default usePageTitle;
