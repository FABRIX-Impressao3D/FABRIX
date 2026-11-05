import { Op, Transaction } from "sequelize";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import { Upload, UploadKind } from "../models/Upload";
import type { MeshAnalysis } from "../utils/mesh/meshAccumulator";

interface RegisterUploadData {
  ownerId: string;
  fileKey: string;
  kind: UploadKind;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  analysis?: MeshAnalysis | null;
}

export class UploadService {
  public async register(data: RegisterUploadData): Promise<Upload> {
    return Upload.create(data);
  }

  // Envios não usados nunca são apagados: sem teto, contas novas encheriam o
  // disco do servidor.
  public async assertDailyQuota(ownerId: string, size: number): Promise<void> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    // BIGINT chega como string do Postgres.
    const used = Number(
      (await Upload.sum("sizeBytes", {
        where: { ownerId, createdAt: { [Op.gte]: since } },
      })) ?? 0,
    );

    if (used + size > env.files.uploadDailyQuotaBytes) {
      throw new AppError(
        "Você atingiu o limite diário de envios de arquivos. Tente novamente amanhã.",
        429,
      );
    }
  }

  // Mesma mensagem para "não existe" e "é de outra pessoa": não revela chaves alheias.
  public async assertOwned(
    ownerId: string,
    fileKey: string,
    kind: UploadKind,
    transaction?: Transaction,
  ): Promise<Upload> {
    const upload = await Upload.findOne({
      where: { fileKey, ownerId, kind },
      transaction,
    });

    if (!upload) {
      throw new AppError(
        "Arquivo não encontrado. Envie o arquivo pela rota de upload antes de usá-lo.",
        400,
      );
    }

    return upload;
  }
}
