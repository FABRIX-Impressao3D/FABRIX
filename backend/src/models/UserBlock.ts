import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface UserBlockAttributes {
  blockerId: string;
  blockedId: string;
  createdAt: Date;
}

type UserBlockCreationAttributes = Optional<
  UserBlockAttributes,
  "createdAt"
>;

export class UserBlock
  extends Model<UserBlockAttributes, UserBlockCreationAttributes>
  implements UserBlockAttributes
{
  declare blockerId: string;
  declare blockedId: string;
  declare createdAt: Date;
}

UserBlock.init(
  {
    blockerId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "blocker_id",
    },
    blockedId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "blocked_id",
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
    tableName: "user_blocks",
    timestamps: false,
    underscored: true,
  },
);