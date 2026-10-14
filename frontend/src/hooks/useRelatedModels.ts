import { useEffect, useState } from "react";
import type { DigitalModel } from "../types/catalog";
import { getModels } from "../services/catalogService";

type Result = { modelId: string; items: DigitalModel[] };

const useRelatedModels = (model: DigitalModel | undefined): DigitalModel[] => {
  const [result, setResult] = useState<Result | null>(null);

  const modelId = model?.id;
  const category = model?.categories[0]?.slug;

  useEffect(() => {
    if (!modelId) return;

    const controller = new AbortController();

    getModels({ category, limit: 5 }, controller.signal)
      .then((page) =>
        setResult({
          modelId,
          items: page.items.filter((item) => item.id !== modelId).slice(0, 4),
        }),
      )
      .catch(() => {
        // sugestoes sao opcionais
      });

    return () => controller.abort();
  }, [modelId, category]);

  return result && result.modelId === modelId ? result.items : [];
};

export default useRelatedModels;
