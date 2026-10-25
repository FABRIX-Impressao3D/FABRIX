import { useEffect, useState } from "react";

// Relógio para rótulos relativos ("Hoje", "Ontem"): atualiza em intervalos e
// mantém o render puro. null até o primeiro tique (logo após montar).
const useNow = (intervalMs = 60_000): number | null => {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, intervalMs);

    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [intervalMs]);

  return now;
};

export default useNow;
