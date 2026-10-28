import Container from "../ui/Container";

const steps = [
  {
    number: "01",
    title: "Descubra seu modelo",
    text: "Explore modelos 3D e descubra o trabalho dos criadores.",
  },
  {
    number: "02",
    title: "Compre o arquivo digital",
    text: "Confira os arquivos incluídos e a licença antes de comprar.",
  },
  {
    number: "03",
    title: "Baixe e imprima",
    text: "Após o pagamento, baixe pela conta. Imprima por conta própria ou solicite o serviço à parte.",
  },
];

const HomeHowItWorks = () => {
  return (
    <section className="bg-page pb-12 lg:pb-16">
      <Container className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl leading-tight font-bold text-ink sm:text-[32px] sm:leading-[1.45]">
            Como funciona a compra de modelos digitais
          </h2>
          <p className="text-[15px] text-ink-muted">
            Descubra como comprar, baixar e monetizar modelos digitais 3D no
            marketplace.
          </p>
        </div>

        <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
          {steps.map((step) => (
            <li key={step.number} className="flex flex-col gap-2">
              <span className="text-[32px] leading-none font-bold text-action">
                {step.number}
              </span>
              <h3 className="text-lg font-semibold text-ink">{step.title}</h3>
              <p className="text-sm text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
};

export default HomeHowItWorks;
