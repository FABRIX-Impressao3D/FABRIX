import { useEffect, useState } from "react";
import type { Category } from "../types/catalog";
import { getCategories } from "../services/catalogService";

const useCategories = (): Category[] => {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let active = true;

    getCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch(() => {
        // sem categorias: nao mostra opcoes
      });

    return () => {
      active = false;
    };
  }, []);

  return categories;
};

export default useCategories;
