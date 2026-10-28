import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import SectionHeader from "./SectionHeader";
import decoracao from "../../assets/home/decoracao.jpg";
import organizacao from "../../assets/home/organizacao.jpg";
import iluminacao from "../../assets/home/iluminacao.jpg";
import colecionaveis from "../../assets/home/colecionaveis.jpg";

type HomeCategory = { name: string; image: string; slug?: string };

const homeCategories: HomeCategory[] = [
  { name: "Decoração", image: decoracao, slug: "casa-decoracao" },
  { name: "Organização", image: organizacao, slug: "organizacao" },
  { name: "Iluminação", image: iluminacao, slug: "iluminacao" },
  { name: "Colecionáveis", image: colecionaveis, slug: "miniaturas" },
];

const HomeCategories = () => {
  return (
    <section className="flex flex-col gap-6">
      <SectionHeader
        title="Categorias de modelos digitais"
        description="Explore por categoria e encontre o arquivo 3D certo para imprimir."
      />

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        {homeCategories.map((category) => (
          <li key={category.name}>
            <Link
              viewTransition
              to={
                category.slug
                  ? `/catalogo?categoria=${category.slug}`
                  : "/catalogo"
              }
              className="group flex flex-col gap-3"
            >
              <span className="block overflow-hidden rounded-xl">
                <img
                  src={category.image}
                  alt=""
                  loading="lazy"
                  className="aspect-305/180 w-full object-cover transition-transform duration-300 ease-out-soft group-hover:scale-[1.04]"
                />
              </span>
              <span className="flex items-center justify-between text-sm font-semibold text-ink">
                {category.name}
                <ArrowRight
                  size={18}
                  className="text-action transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default HomeCategories;
