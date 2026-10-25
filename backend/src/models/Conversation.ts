import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface ConversationAttributes {
  id: string;
  userId: string;
  creatorId: string;
  digitalModelId: string | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type ConversationCreationAttributes = Optional<
  ConversationAttributes,
  "id" | "digitalModelId" | "lastMessageAt" | "createdAt" | "updatedAt"
>;

export class Conversation
  extends Model<ConversationAttributes, ConversationCreationAttributes>
  implements ConversationAttributes
{
  declare id: string;
  declare userId: string;
  declare creatorId: string;
  // Modelo de onde a conversa foi aberta por último (contexto, opcional).
  declare digitalModelId: string | null;
  declare lastMessageAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Conversation.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
    },
    creatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "creator_id",
    },
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "digital_model_id",
    },
    lastMessageAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "last_message_at",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "updated_at",
    },
  },
  {
    sequelize,
    tableName: "conversations",
    timestamps: true,
    underscored: true,
  },
);