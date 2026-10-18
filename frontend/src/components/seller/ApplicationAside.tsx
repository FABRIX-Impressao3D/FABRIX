const cardClass = "rounded-xl border border-line bg-card p-6";

const checklist = [
  "Dados de contato atualizados",
  "Portfólio com modelos reais",
  "Modelos próprios ou licenciados",
  "Aceite dos termos da Fabrix",
];

const ApplicationAside = () => {
  return (
    <aside className="flex flex-col gap-6">
      <section className={`${cardClass} flex flex-col gap-4`}>
        <h2 className="text-xl font-semibold text-ink">Antes de enviar</h2>
        <p className="text-sm font-semibold text-ink">
          Uma loja bem apresentada começa aqui
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] text-ink-muted">
          {checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className={`${cardClass} flex flex-col gap-3`}>
        <h2 className="text-xl font-semibold text-ink">
          Depois da solicitação
        </h2>
        <p className="text-[13px] text-ink-muted">
          Você recebe um protocolo e acompanha a análise por aqui. Se
          precisarmos de ajustes, você verá o motivo e poderá reenviar.
        </p>
      </section>
    </aside>
  );
};

export default ApplicationAside;
