import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface ConversationAttributes {
  id: string;
  userId: string;
  creatorId: string;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type ConversationCreationAttributes = Optional<
  ConversationAttributes,
  "id" | "lastMessageAt" | "createdAt" | "updatedAt"
>;

export class Conversation
  extends Model<ConversationAttributes, ConversationCreationAttributes>
  implements ConversationAttributes
{
  declare id: string;
  declare userId: string;
  declare creatorId: string;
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