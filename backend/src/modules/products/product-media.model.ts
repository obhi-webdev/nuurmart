import mongoose, { Schema, model } from "mongoose";

// NUURMART_IMAGEKIT_V1
export interface ProductMediaDocument {
  url: string;
  fileId: string;
  filePath: string;
  createdAt?: Date;
}

const schema = new Schema<ProductMediaDocument>(
  {
    url: {
      type: String,
      required: true,
      unique: true
    },
    fileId: {
      type: String,
      required: true,
      unique: true
    },
    filePath: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

export const ProductMediaModel =
  (mongoose.models.ProductMedia as
    mongoose.Model<ProductMediaDocument>) ||
  model<ProductMediaDocument>(
    "ProductMedia",
    schema
  );
