import { Schema, model } from "mongoose";

export const defaultStoreSettings = {
  storeName: "NUURMART",
  tagline: "NATURALLY GOOD",
  supportPhone: "",
  supportEmail: "",
  address: "Bangladesh",
  footerNotice: "",
  logoUrl: "",
  metaPixelId: "",
  metaPixelEnabled: false
};

const settingsSchema = new Schema(
  {
    key: {
      type: String,
      unique: true,
      required: true,
      default: "main"
    },
    storeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    tagline: {
      type: String,
      default: "",
      maxlength: 150
    },
    supportPhone: {
      type: String,
      default: "",
      maxlength: 40
    },
    supportEmail: {
      type: String,
      default: "",
      maxlength: 150
    },
    address: {
      type: String,
      default: "",
      maxlength: 300
    },
    metaPixelId: {
      type: String,
      default: "",
      trim: true,
      maxlength: 25
    },
    capiTokenEncrypted: {
      type: String,
      default: "",
      select: false
    },
    capiTestEventCode: {
      type: String,
      default: "",
      maxlength: 64
    },
    metaPixelEnabled: {
      type: Boolean,
      default: false
    },
    logoUrl: {
      type: String,
      default: "",
      maxlength: 2048
    },
    footerNotice: {
      type: String,
      default: "",
      maxlength: 500
    }
  },
  { timestamps: true }
);

export const StoreSettingsModel = model(
  "StoreSettings",
  settingsSchema
);
