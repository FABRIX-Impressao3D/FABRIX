import { AppError } from "../errors/AppError";
import {
  MeshAccumulator,
  MeshAnalysis,
  MeshTooLargeError,
} from "../utils/mesh/meshAccumulator";
import { parseObj } from "../utils/mesh/objParser";
import { parseStl } from "../utils/mesh/stlParser";
import { parseThreeMf } from "../utils/mesh/threeMfParser";

const PARSERS = {
  ".stl": { format: "stl", parse: parseStl },
  ".obj": { format: "obj", parse: parseObj },
  ".3mf": { format: "3mf", parse: parseThreeMf },
} as const;

export class MeshAnalysisService {
  // null = formato sem análise (ex.: .zip) ou arquivo ilegível: o upload segue,
  // só não há dimensões. Malha grande demais é recusada de forma explícita.
  public async analyze(
    filePath: string,
    extension: string,
  ): Promise<MeshAnalysis | null> {
    const parser = PARSERS[extension as keyof typeof PARSERS];

    if (!parser) {
      return null;
    }

    const accumulator = new MeshAccumulator();

    try {
      await parser.parse(filePath, accumulator);
      return accumulator.finish(parser.format);
    } catch (error) {
      if (error instanceof MeshTooLargeError) {
        throw new AppError(
          "O modelo é grande ou complexo demais para ser analisado (limite de 5 milhões de triângulos). Simplifique a malha e envie novamente.",
          422,
        );
      }

      return null;
    }
  }
}
