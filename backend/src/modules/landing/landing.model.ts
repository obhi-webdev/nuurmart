import { Schema, model } from "mongoose";

const landingSectionSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
      enum: ["hero", "categories", "top", "shelves", "all"]
    },
    enabled: {
      type: Boolean,
      required: true,
      default: true
    }
  },
  { _id: false }
);

const landingSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "homepage"
    },
    sections: {
      type: [landingSectionSchema],
      required: true
    }
  },
  { timestamps: true }
);

export const LandingModel = model(
  "LandingConfiguration",
  landingSchema
);
