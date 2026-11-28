// NUURMART_ADMIN_COUPONS_V10B

import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";
import { CouponModel } from "./coupon.model.js";

export const adminCouponRouter = Router();
adminCouponRouter.use(requireAdmin);

const inputSchema = z.object({
  code: z.string().trim().toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/),
  type: z.enum(["percentage", "fixed"]),
  value: z.number().finite().positive(),
  minimumSubtotal: z.number().finite().min(0),
  maximumDiscount: z.number().finite().positive().nullable(),
  usageLimit: z.number().int().positive().nullable(),
  expiresAt: z.iso.datetime({ offset: true }),
  active: z.boolean()
}).superRefine((value, ctx) => {
  if (value.type === "percentage" && value.value > 100) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: "Percentage must not exceed 100"
    });
  }

  if (new Date(value.expiresAt).getTime() <= Date.now()) {
    ctx.addIssue({
      code: "custom",
      path: ["expiresAt"],
      message: "Expiry must be in the future"
    });
  }
});

const statusSchema = z.object({
  active: z.boolean()
});

const listSchema = z.object({
  search: z.string().trim().max(60).default(""),
  page: z.coerce.number().int().min(1).max(100000).default(1)
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDuplicate(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

// Never expose this admin management API publicly.
adminCouponRouter.get("/", async (req, res, next) => {
  try {
    const parsed = listSchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid list parameters"
      });
      return;
    }

    const { search, page } = parsed.data;

    const filter = search
      ? { code: { $regex: escapeRegex(search), $options: "i" } }
      : {};

    const [coupons, total] = await Promise.all([
      CouponModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * 20)
        .limit(20)
        .lean(),
      CouponModel.countDocuments(filter)
    ]);

    res.setHeader("Cache-Control", "no-store");

    res.json({
      success: true,
      data: {
        coupons,
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / 20))
      }
    });
  } catch (error) {
    next(error);
  }
});

adminCouponRouter.post(
  "/",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const parsed = inputSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid coupon information",
          errors: z.flattenError(parsed.error)
        });
        return;
      }

      const coupon = await CouponModel.create({
        ...parsed.data,
        expiresAt: new Date(parsed.data.expiresAt),
        usedCount: 0
      });

      res.setHeader("Cache-Control", "no-store");
      res.status(201).json({
        success: true,
        data: coupon
      });
    } catch (error) {
      if (isDuplicate(error)) {
        res.status(409).json({
          success: false,
          message: "Coupon code already exists"
        });
        return;
      }

      next(error);
    }
  }
);

// Existing redemptions must retain their original rules.
// The usedCount=0 predicate avoids changing redeemed coupons.
adminCouponRouter.put(
  "/:id",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const id = String(req.params.id ?? "");

      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid coupon ID"
        });
        return;
      }

      const parsed = inputSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid coupon information",
          errors: z.flattenError(parsed.error)
        });
        return;
      }

      const coupon = await CouponModel.findOneAndUpdate(
        { _id: id, usedCount: 0 },
        {
          $set: {
            ...parsed.data,
            expiresAt: new Date(parsed.data.expiresAt)
          }
        },
        {
          new: true,
          runValidators: true
        }
      );

      if (!coupon) {
        res.status(409).json({
          success: false,
          message:
            "Coupon not found or already redeemed. " +
            "Only activation status may be changed after use."
        });
        return;
      }

      res.setHeader("Cache-Control", "no-store");
      res.json({ success: true, data: coupon });
    } catch (error) {
      if (isDuplicate(error)) {
        res.status(409).json({
          success: false,
          message: "Coupon code already exists"
        });
        return;
      }
      next(error);
    }
  }
);

adminCouponRouter.patch(
  "/:id/status",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const id = String(req.params.id ?? "");
      const parsed = statusSchema.safeParse(req.body);

      if (!mongoose.isValidObjectId(id) || !parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid coupon status request"
        });
        return;
      }

      const coupon = await CouponModel.findByIdAndUpdate(
        id,
        { $set: { active: parsed.data.active } },
        { new: true, runValidators: true }
      );

      if (!coupon) {
        res.status(404).json({
          success: false,
          message: "Coupon not found"
        });
        return;
      }

      res.setHeader("Cache-Control", "no-store");
      res.json({ success: true, data: coupon });
    } catch (error) {
      next(error);
    }
  }
);
