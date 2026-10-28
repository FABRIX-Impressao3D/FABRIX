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

      <div className="reveal">
        <HomeBenefits />
      </div>

      <Container className="flex flex-col gap-12 py-12 lg:gap-16 lg:py-16">
        <div className="reveal">
          <HomeCategories />
        </div>

        <div className="reveal">
          <ProductSection
            title="Modelos digitais para imprimir"
            description="Uma seleção de arquivos 3D prontos para baixar e imprimir."
            query={{ sort: "popular", limit: 4 }}
            action={
              <Button
                variant="secondary"
                icon={<ArrowRight size={16} aria-hidden />}
                onClick={() => navigate("/catalogo", { viewTransition: true })}
              >
                Ver catálogo
              </Button>
            }
          />
        </div>

        <div className="reveal">
          <HomeCollectionBanner />
        </div>

        <div className="reveal">
          <ProductSection
            title="Novos modelos digitais"
            description="Arquivos frescos para descobrir no marketplace."
            query={{ sort: "newest", limit: 4 }}
            action={
              <Link
                viewTransition
                to="/catalogo"
                className="flex items-center gap-1.5 text-[13px] font-semibold text-action"
              >
                Ver novidades <ArrowRight size={14} aria-hidden />
              </Link>
            }
          />
        </div>
      </Container>

      <div className="reveal">
        <HomeHowItWorks />
      </div>
      <div className="reveal">
        <HomeGuide />
      </div>
      <div className="reveal">
        <HomeSellCta />
      </div>
      <div className="reveal">
        <HomeNewsletter />
      </div>
    </>
  );
};

export default HomePage;
