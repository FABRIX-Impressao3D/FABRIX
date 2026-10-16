import HomeGuide from "../components/home/HomeGuide";
import HomeHowItWorks from "../components/home/HomeHowItWorks";
import HomeNewsletter from "../components/home/HomeNewsletter";
import HomeSellCta from "../components/home/HomeSellCta";
import { useNavigate, Link } from "react-router";
import { ArrowRight } from "lucide-react";
import HomeBenefits from "../components/home/HomeBenefits";
import HomeCategories from "../components/home/HomeCategories";
import HomeCollectionBanner from "../components/home/HomeCollectionBanner";
import HomeHero from "../components/home/HomeHero";
import ProductSection from "../components/home/ProductSection";
import Button from "../components/ui/Button";
import Container from "../components/ui/Container";

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <>
      <HomeHero />
      <HomeBenefits />

      <Container className="flex flex-col gap-16 py-16">
        <HomeCategories />

        <ProductSection
          title="Modelos digitais para imprimir"
          description="Uma seleção de arquivos 3D prontos para baixar e imprimir."
          // TODO: backend sem "destaques"; usando os mais antigos
          query={{ sort: "oldest", limit: 4 }}
          action={
            <Button
              variant="secondary"
              icon={<ArrowRight size={16} aria-hidden />}
              onClick={() => navigate("/catalogo")}
            >
              Ver catálogo
            </Button>
          }
        />

        <HomeCollectionBanner />

        <ProductSection
          title="Novos modelos digitais"
          description="Arquivos frescos para descobrir no marketplace."
          query={{ sort: "newest", limit: 4 }}
          action={
            <Link
              to="/catalogo"
              className="flex items-center gap-1.5 text-[13px] font-semibold text-action"
            >
              Ver novidades <ArrowRight size={14} aria-hidden />
            </Link>
          }
        />
      </Container>

      <HomeHowItWorks />
      <HomeGuide />
      <HomeSellCta />
      <HomeNewsletter />
    </>
  );
};

export default HomePage;
