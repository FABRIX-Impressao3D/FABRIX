import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

export type SellerApplicationEventType =
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "resubmitted";

interface SellerApplicationEventAttributes {
  id: string;
  applicationId: string;
  type: SellerApplicationEventType;
  note: string | null;
  actorId: string | null;
  createdAt: Date;
}

type SellerApplicationEventCreationAttributes = Optional<
  SellerApplicationEventAttributes,
  "id" | "note" | "actorId" | "createdAt"
>;

export class SellerApplicationEvent
  extends Model<
    SellerApplicationEventAttributes,
    SellerApplicationEventCreationAttributes
  >
  implements SellerApplicationEventAttributes
{
  declare id: string;
  declare applicationId: string;
  declare type: SellerApplicationEventType;
  declare note: string | null;
  declare actorId: string | null;
  declare createdAt: Date;
}

SellerApplicationEvent.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    applicationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "application_id",
    },
    type: {
      type: DataTypes.ENUM(
        "submitted",
        "under_review",
        "approved",
        "rejected",
        "resubmitted",
      ),
      allowNull: false,
    },
    note: { type: DataTypes.TEXT, allowNull: true },
    actorId: { type: DataTypes.UUID, allowNull: true, field: "actor_id" },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    tableName: "seller_application_events",
    timestamps: false,
    underscored: true,
  },
);
