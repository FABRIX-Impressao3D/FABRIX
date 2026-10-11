const App = () => {
  return (
    <main className="mx-auto max-w-3xl p-10">
      <h1 className="text-4xl font-bold text-navy">FABRIX</h1>
      <p className="mt-2 text-ink-mutes">
        Marketplace de modelos 3d imprimíveis.
      </p>

      <div className="mt-6 flex items-center gap-3 rounded-xl border border-line bg-card p-5">
        <button className="rounded-lg bg-action px-4 py-2 font-semibold text-white">
          Botão primário
        </button>
        <span className="rounded-full bg-success-soft px-3 py-1 text-sm font-semibold text-success">
          Aprovado
        </span>
        <span className="rounded-full bg-warning-soft px-3 py-1 text-sm font-semibold text-warning">
          Pendente
        </span>
      </div>
    </main>
  );
};

export default App;
