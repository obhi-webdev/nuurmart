// NUURMART_COUPON_MODEL_V10A1

import mongoose, { Schema, model } from "mongoose";

export interface CouponDocument {
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minimumSubtotal: number;
  maximumDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: Date;
}

const couponSchema = new Schema<CouponDocument>({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
    match: /^[A-Z0-9][A-Z0-9_-]{2,31}$/
  },
  type: {
    type: String,
    enum: ["percentage", "fixed"],
    required: true
  },
  value: {
    type: Number,
    required: true,
    min: 0.01
  },
  minimumSubtotal: {
    type: Number,
    default: 0,
    min: 0
  },
  maximumDiscount: {
    type: Number,
    default: null,
    min: 0
  },
  usageLimit: {
    type: Number,
    default: null,
    min: 1
  },
  usedCount: {
    type: Number,
    default: 0,
    min: 0
  },
  active: {
    type: Boolean,
    default: false
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, { timestamps: true });

couponSchema.pre("validate", function () {
  if (this.type === "percentage" && this.value > 100) {
    this.invalidate(
      "value",
      "Percentage discount cannot exceed 100%"
    );
  }

  if (
    this.usageLimit !== null &&
    this.usedCount > this.usageLimit
  ) {
    this.invalidate(
      "usedCount",
      "Coupon usage exceeds its limit"
    );
  }
});

export const CouponModel =
  (mongoose.models.Coupon as mongoose.Model<CouponDocument>) ||
  model<CouponDocument>("Coupon", couponSchema);
