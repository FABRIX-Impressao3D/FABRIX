import { sequelize } from "../config/database";
import { AppError } from "../errors/AppError";
import { Address, AddressFields } from "../models/Address";

export const MAX_ADDRESSES_PER_USER = 10;

export interface AddressInput extends AddressFields {
  label: string | null;
}

// Texto único do destino (o pedido mantém também a versão em texto).
export const formatAddressText = (address: AddressFields): string =>
  [
    address.recipient,
    `${address.street}, ${address.number}${
      address.complement ? ` • ${address.complement}` : ""
    }`,
    `${address.district} • ${address.city}/${address.state} • CEP ${address.cep.slice(
      0,
      5,
    )}-${address.cep.slice(5)}`,
    address.phone ? `Tel.: ${address.phone}` : null,
  ]
    .filter(Boolean)
    .join("\n");

export const snapshotOf = (address: AddressFields): AddressFields => ({
  recipient: address.recipient,
  phone: address.phone,
  cep: address.cep,
  street: address.street,
  number: address.number,
  complement: address.complement,
  district: address.district,
  city: address.city,
  state: address.state,
});

export class AddressService {
  public async list(userId: string): Promise<Address[]> {
    return Address.findAll({
      where: { userId },
      order: [
        ["isDefault", "DESC"],
        ["createdAt", "ASC"],
      ],
    });
  }

  // 404 igual para "não existe" e "é de outra pessoa".
  public async getOwned(userId: string, id: string): Promise<Address> {
    const address = await Address.findOne({ where: { id, userId } });

    if (!address) {
      throw new AppError("Endereço não encontrado.", 404);
    }

    return address;
  }

  public async create(
    userId: string,
    input: AddressInput,
    makeDefault: boolean,
  ): Promise<Address> {
    return sequelize.transaction(async (transaction) => {
      // Serializa as criações do mesmo usuário (limite e principal).
      const existing = await Address.findAll({
        where: { userId },
        attributes: ["id", "isDefault"],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (existing.length >= MAX_ADDRESSES_PER_USER) {
        throw new AppError(
          `Você pode cadastrar até ${MAX_ADDRESSES_PER_USER} endereços.`,
          400,
        );
      }

      // O primeiro endereço sempre vira o principal.
      const isDefault = makeDefault || existing.length === 0;

      if (isDefault) {
        await Address.update(
          { isDefault: false },
          { where: { userId, isDefault: true }, transaction },
        );
      }

      return Address.create({ ...input, userId, isDefault }, { transaction });
    });
  }

  public async update(
    userId: string,
    id: string,
    input: Partial<AddressInput>,
    makeDefault?: boolean,
  ): Promise<Address> {
    return sequelize.transaction(async (transaction) => {
      const address = await Address.findOne({
        where: { id, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!address) {
        throw new AppError("Endereço não encontrado.", 404);
      }

      if (makeDefault) {
        await Address.update(
          { isDefault: false },
          { where: { userId, isDefault: true }, transaction },
        );
      }

      await address.update(
        { ...input, ...(makeDefault ? { isDefault: true } : {}) },
        { transaction },
      );

      return address;
    });
  }

  // Apagar o principal promove o mais antigo que sobrar.
  public async remove(userId: string, id: string): Promise<void> {
    await sequelize.transaction(async (transaction) => {
      const address = await Address.findOne({
        where: { id, userId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!address) {
        throw new AppError("Endereço não encontrado.", 404);
      }

      const wasDefault = address.isDefault;
      await address.destroy({ transaction });

      if (wasDefault) {
        const next = await Address.findOne({
          where: { userId },
          order: [["createdAt", "ASC"]],
          transaction,
        });

        await next?.update({ isDefault: true }, { transaction });
      }
    });
  }
}
