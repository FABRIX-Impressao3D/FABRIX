import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type NewsletterSubscriberStatus = "pending" | "active" | "unsubscribed";

interface NewsletterSubscriberAttributes {
  id: string;
  email: string;
  status: NewsletterSubscriberStatus;
  confirmTokenHash: string | null;
  confirmExpiresAt: Date | null;
  unsubscribeToken: string;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type NewsletterSubscriberCreationAttributes = Optional<
  NewsletterSubscriberAttributes,
  | "id"
  | "status"
  | "confirmTokenHash"
  | "confirmExpiresAt"
  | "confirmedAt"
  | "unsubscribedAt"
  | "createdAt"
  | "updatedAt"
>;

export class NewsletterSubscriber
  extends Model<
    NewsletterSubscriberAttributes,
    NewsletterSubscriberCreationAttributes
  >
  implements NewsletterSubscriberAttributes
{
  declare id: string;
  declare email: string;
  declare status: NewsletterSubscriberStatus;
  declare confirmTokenHash: string | null;
  declare confirmExpiresAt: Date | null;
  declare unsubscribeToken: string;
  declare confirmedAt: Date | null;
  declare unsubscribedAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

NewsletterSubscriber.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("pending", "active", "unsubscribed"),
      allowNull: false,
      defaultValue: "pending",
    },
    confirmTokenHash: {
      type: DataTypes.STRING(64),
      allowNull: true,
      field: "confirm_token_hash",
    },
    confirmExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "confirm_expires_at",
    },
    unsubscribeToken: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      field: "unsubscribe_token",
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "confirmed_at",
    },
    unsubscribedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "unsubscribed_at",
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
    tableName: "newsletter_subscribers",
    timestamps: true,
    underscored: true,
  },
);
