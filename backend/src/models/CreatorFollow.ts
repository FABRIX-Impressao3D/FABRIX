import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface CreatorFollowAttributes {
  followerId: string;
  creatorId: string;
  createdAt: Date;
}

type CreatorFollowCreationAttributes = Optional<
  CreatorFollowAttributes,
  "createdAt"
>;

export class CreatorFollow
  extends Model<CreatorFollowAttributes, CreatorFollowCreationAttributes>
  implements CreatorFollowAttributes
{
  declare followerId: string;
  declare creatorId: string;
  declare createdAt: Date;
}

CreatorFollow.init(
  {
    followerId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "follower_id",
    },
    creatorId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
      field: "creator_id",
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
    tableName: "creator_follows",
    timestamps: false,
    underscored: true,
  },
);
