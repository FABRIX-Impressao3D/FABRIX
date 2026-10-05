import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface ConversationMessageAttributes {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
}

type ConversationMessageCreationAttributes = Optional<
  ConversationMessageAttributes,
  "id" | "readAt" | "deletedAt" | "createdAt"
>;

export class ConversationMessage
  extends Model<
    ConversationMessageAttributes,
    ConversationMessageCreationAttributes
  >
  implements ConversationMessageAttributes
{
  declare id: string;
  declare conversationId: string;
  declare senderId: string;
  declare body: string;
  declare readAt: Date | null;
  declare deletedAt: Date | null;
  declare createdAt: Date;
}

ConversationMessage.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    conversationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "conversation_id",
    },
    senderId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "sender_id",
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "read_at",
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "deleted_at",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    tableName: "conversation_messages",
    timestamps: false,
    underscored: true,
  },
);
