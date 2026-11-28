// NUURMART_ANALYTICS_V2_FIXED

import { Schema, model } from "mongoose";

const visitorEventSchema = new Schema(
  {
    visitorHash: {
      type: String,
      required: true,
      maxlength: 64
    },
    path: {
      type: String,
      required: true,
      maxlength: 240
    },
    type: {
      type: String,
      enum: ["page", "product"],
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now,
      required: true
    },
    expiresAt: {
      type: Date,
      default: () =>
        new Date(Date.now() + 90 * 86400000),
      required: true
    }
  },
  {
    collection: "visitor_events",
    versionKey: false
  }
);

visitorEventSchema.index({ createdAt: -1 });

// NUURMART_ANALYTICS_SECURITY_V3
visitorEventSchema.index({
  visitorHash: 1,
  path: 1,
  type: 1,
  createdAt: -1
});

visitorEventSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

export const VisitorEventModel = model(
  "VisitorEvent",
  visitorEventSchema
);
