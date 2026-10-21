import { Response } from "express";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { Address } from "../models/Address";
import {
  AddressInput,
  AddressService,
} from "../services/addressService";
import { CepService } from "../services/cepService";
import {
  optionalTrimmedString,
  requireCep,
  requireOptionalBoolean,
  requirePhone,
  requireTrimmedString,
  requireUf,
  requireUuid,
} from "../validation/input";

const REQUIRED_TEXT: [keyof AddressInput, number, string][] = [
  ["recipient", 120, "Informe o nome de quem vai receber (até 120 caracteres)."],
  ["street", 150, "Informe a rua (até 150 caracteres)."],
  ["number", 20, "Informe o número (ou “s/n”)."],
  ["district", 80, "Informe o bairro (até 80 caracteres)."],
  ["city", 80, "Informe a cidade (até 80 caracteres)."],
];

// Valida o endereço completo (criação) ou só o que veio (edição).
export const parseAddressInput = (
  body: Record<string, unknown>,
  partial: boolean,
): Partial<AddressInput> => {
  const input: Partial<AddressInput> = {};
  const has = (key: string) => !partial || body[key] !== undefined;

  for (const [key, max, message] of REQUIRED_TEXT) {
    if (has(key)) {
      const value = requireTrimmedString(body[key], message);

      if (value.length > max) {
        throw new AppError(message, 400);
      }

      (input as Record<string, string>)[key] = value;
    }
  }

  if (has("cep")) {
    input.cep = requireCep(body.cep, "Informe um CEP com 8 dígitos.");
  }
  if (has("state")) {
    input.state = requireUf(body.state, "Informe uma UF válida (ex.: SP).");
  }
  if (body.phone !== undefined) {
    input.phone =
      body.phone === null || body.phone === ""
        ? null
        : requirePhone(body.phone, "Informe um telefone com DDD válido.");
  }
  if (body.complement !== undefined) {
    input.complement = optionalTrimmedString(
      body.complement,
      80,
      "O complemento pode ter até 80 caracteres.",
    );
  }
  if (body.label !== undefined) {
    input.label = optionalTrimmedString(
      body.label,
      30,
      "O nome do endereço pode ter até 30 caracteres.",
    );
  }

  return input;
};

export class AddressController {
  private readonly addressService = new AddressService();
  private readonly cepService = new CepService();

  private getUserId(req: AuthenticatedRequest): string {
    if (!req.userId) {
      throw new AppError("Usuário não autenticado.", 401);
    }

    return req.userId;
  }

  private serialize(address: Address) {
    return {
      id: address.id,
      label: address.label,
      recipient: address.recipient,
      phone: address.phone,
      cep: address.cep,
      street: address.street,
      number: address.number,
      complement: address.complement,
      district: address.district,
      city: address.city,
      state: address.state,
      isDefault: address.isDefault,
      createdAt: address.createdAt,
      updatedAt: address.updatedAt,
    };
  }

  public list = async (req: AuthenticatedRequest, res: Response) => {
    const addresses = await this.addressService.list(this.getUserId(req));

    return res.status(200).json({ data: addresses.map((a) => this.serialize(a)) });
  };

  public create = async (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const input = parseAddressInput(body, false) as AddressInput;

    const address = await this.addressService.create(
      this.getUserId(req),
      { ...input, phone: input.phone ?? null, complement: input.complement ?? null, label: input.label ?? null },
      requireOptionalBoolean(body.isDefault, "isDefault deve ser verdadeiro ou falso.") ?? false,
    );

    return res.status(201).json({ data: this.serialize(address) });
  };

  public update = async (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const id = requireUuid(req.params.id, "Identificador inválido.");

    const address = await this.addressService.update(
      this.getUserId(req),
      id,
      parseAddressInput(body, true),
      requireOptionalBoolean(body.isDefault, "isDefault deve ser verdadeiro ou falso.") || undefined,
    );

    return res.status(200).json({ data: this.serialize(address) });
  };

  public remove = async (req: AuthenticatedRequest, res: Response) => {
    const id = requireUuid(req.params.id, "Identificador inválido.");
    await this.addressService.remove(this.getUserId(req), id);

    return res.status(204).send();
  };

  public lookupCep = async (req: AuthenticatedRequest, res: Response) => {
    const cep = requireCep(req.params.cep, "Informe um CEP com 8 dígitos.");

    return res.status(200).json({ data: await this.cepService.lookup(cep) });
  };
}
