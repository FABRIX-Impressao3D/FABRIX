import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";
import type { AddressFields } from "./Address";
import type { MeshAnalysis } from "../utils/mesh/meshAccumulator";

export type PrintMaterial = "pla" | "abs" | "petg" | "resin" | "tpu";
export type PrintRequestStatus =
  | "requested"
  | "quoted"
  | "paid"
  | "in_production"
  | "shipped"
  | "delivered"
  | "canceled";

interface PrintRequestAttributes {
  id: string;
  userId: string;
  digitalModelId: string | null;
  customFileKey: string | null;
  material: PrintMaterial;
  color: string;
  infillPercentage: number;
  layerHeightMm: number;
  quantity: number;
  notes: string | null;
  shippingAddress: string;
  shippingTo: AddressFields | null;
  shippingCents: number;
  shippingDays: number | null;
  shippingRegion: string | null;
  addressId: string | null;
  analysis: MeshAnalysis | null;
  scalePercent: number;
  finalSizeMm: { x: number; y: number; z: number } | null;
  volumeCm3: number | null;
  trackingCode: string | null;
  estimatedPriceCents: number;
  quotedPriceCents: number | null;
  operatorNote: string | null;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  paidAt: Date | null;
  refundedAt: Date | null;
  status: PrintRequestStatus;
  createdAt: Date;
  updatedAt: Date;
}

type PrintRequestCreationAttributes = Optional<
  PrintRequestAttributes,
  | "id"
  | "digitalModelId"
  | "customFileKey"
  | "material"
  | "color"
  | "infillPercentage"
  | "layerHeightMm"
  | "quantity"
  | "notes"
  | "shippingTo"
  | "shippingCents"
  | "shippingDays"
  | "shippingRegion"
  | "addressId"
  | "analysis"
  | "scalePercent"
  | "finalSizeMm"
  | "volumeCm3"
  | "trackingCode"
  | "quotedPriceCents"
  | "operatorNote"
  | "stripeSessionId"
  | "stripePaymentIntentId"
  | "paidAt"
  | "refundedAt"
  | "status"
  | "createdAt"
  | "updatedAt"
>;

export class PrintRequest
  extends Model<PrintRequestAttributes, PrintRequestCreationAttributes>
  implements PrintRequestAttributes
{
  declare id: string;
  declare userId: string;
  declare digitalModelId: string | null;
  declare customFileKey: string | null;
  declare material: PrintMaterial;
  declare color: string;
  declare infillPercentage: number;
  declare layerHeightMm: number;
  declare quantity: number;
  declare notes: string | null;
  declare shippingAddress: string;
  declare shippingTo: AddressFields | null;
  declare shippingCents: number;
  declare shippingDays: number | null;
  declare shippingRegion: string | null;
  declare addressId: string | null;
  declare analysis: MeshAnalysis | null;
  declare scalePercent: number;
  declare finalSizeMm: { x: number; y: number; z: number } | null;
  declare volumeCm3: number | null;
  declare trackingCode: string | null;
  declare estimatedPriceCents: number;
  declare quotedPriceCents: number | null;
  declare operatorNote: string | null;
  declare stripeSessionId: string | null;
  declare stripePaymentIntentId: string | null;
  declare paidAt: Date | null;
  declare refundedAt: Date | null;
  declare status: PrintRequestStatus;
  declare createdAt: Date;
  declare updatedAt: Date;
}

PrintRequest.init(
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
    digitalModelId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "digital_model_id",
    },
    customFileKey: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "custom_file_key",
    },
    material: {
      type: DataTypes.ENUM("pla", "abs", "petg", "resin", "tpu"),
      allowNull: false,
      defaultValue: "pla",
    },
    color: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "Preto",
    },
    infillPercentage: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 20,
      field: "infill_percentage",
      validate: {
        min: 10,
        max: 100,
        isInt: true,
      },
    },
    layerHeightMm: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: false,
      defaultValue: 0.2,
      field: "layer_height_mm",
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1,
        isInt: true,
      },
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    shippingAddress: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: "shipping_address",
    },
    shippingTo: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: "shipping_to",
    },
    shippingCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "shipping_cents",
    },
    shippingDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "shipping_days",
    },
    shippingRegion: {
      type: DataTypes.STRING(2),
      allowNull: true,
      field: "shipping_region",
    },
    addressId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "address_id",
    },
    analysis: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    scalePercent: {
      type: DataTypes.DECIMAL(7, 2),
      allowNull: false,
      defaultValue: 100,
      field: "scale_percent",
    },
    finalSizeMm: {
      type: DataTypes.JSONB,
      allowNull: true,
      field: "final_size_mm",
    },
    volumeCm3: {
      type: DataTypes.DECIMAL(12, 3),
      allowNull: true,
      field: "volume_cm3",
    },
    trackingCode: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "tracking_code",
    },
    estimatedPriceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "estimated_price_cents",
      validate: {
        min: 0,
        isInt: true,
      },
    },
    quotedPriceCents: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "quoted_price_cents",
      validate: {
        min: 0,
        isInt: true,
      },
    },
    operatorNote: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "operator_note",
    },
    stripeSessionId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      field: "stripe_session_id",
    },
    stripePaymentIntentId: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "stripe_payment_intent_id",
    },
    paidAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "paid_at",
    },
    refundedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "refunded_at",
    },
    status: {
      type: DataTypes.ENUM(
        "requested",
        "quoted",
        "paid",
        "in_production",
        "shipped",
        "delivered",
        "canceled",
      ),
      allowNull: false,
      defaultValue: "requested",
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
    tableName: "print_requests",
    timestamps: true,
    underscored: true,
  },
);
