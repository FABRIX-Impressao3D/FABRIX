import { Transaction } from "sequelize";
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
