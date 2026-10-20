import { AppError } from "../errors/AppError";

export interface CepResult {
  cep: string;
  street: string;
  district: string;
  city: string;
  state: string;
}

const TIMEOUT_MS = 3000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX = 500;

const cache = new Map<string, { at: number; value: CepResult }>();

interface ViaCepResponse {
  erro?: boolean | string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
}

export class CepService {
  // Falhas do serviço externo viram 502: o formulário deixa preencher à mão.
  public async lookup(cep: string): Promise<CepResult> {
    const cached = cache.get(cep);

    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      return cached.value;
    }

    let body: ViaCepResponse;

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(`viacep_${response.status}`);
      }

      body = (await response.json()) as ViaCepResponse;
    } catch {
      throw new AppError(
        "Não foi possível consultar o CEP agora. Preencha o endereço manualmente.",
        502,
      );
    }

    if (body.erro) {
      throw new AppError("CEP não encontrado.", 404);
    }

    const value: CepResult = {
      cep,
      street: body.logradouro ?? "",
      district: body.bairro ?? "",
      city: body.localidade ?? "",
      state: (body.uf ?? "").toUpperCase(),
    };

    if (cache.size >= CACHE_MAX) {
      cache.clear();
    }
    cache.set(cep, { at: Date.now(), value });

    return value;
  }
}
