// NUURMART_BANNERS_V11
import mongoose, { Schema, model } from "mongoose";

export const bannerSlots = [
  "hero-1", "hero-2", "hero-3", "side", "shelf"
] as const;

export interface BannerDocument {
  slot: string;
  image: string;
  href: string;
}

const schema = new Schema<BannerDocument>({
  slot: {
    type: String,
    enum: bannerSlots,
    required: true,
    unique: true
  },
  image: {
    type: String,
    required: true,
    maxlength: 2048
  },
  href: {
    type: String,
    required: true,
    maxlength: 300
  }
}, { timestamps: true });

const assetSchema = new Schema({
  url: { type: String, required: true, unique: true },
  fileId: { type: String, required: true, unique: true }
}, { timestamps: true });

export const BannerModel =
  (mongoose.models.NuurBanner as mongoose.Model<BannerDocument>) ||
  model<BannerDocument>("NuurBanner", schema);

export const BannerAssetModel =
  mongoose.models.NuurBannerAsset ||
  model("NuurBannerAsset", assetSchema);
