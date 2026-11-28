// NUURMART_BANNERS_V11

import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import ImageKit, { toFile } from "@imagekit/nodejs";
import { z } from "zod";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";
import {
  BannerModel,
  BannerAssetModel,
  bannerSlots
} from "./banner.model.js";

export const adminBannerRouter = Router();
adminBannerRouter.use(requireAdmin);

const defaults: Record<string, string> = {
  "hero-1": "/images/campaigns/hero-gourmet.jpg",
  "hero-2": "/images/campaigns/organic-market.jpg",
  "hero-3": "/images/campaigns/healthy-food.jpg",
  side: "/images/campaigns/organic-market.jpg",
  shelf: ""
};

const bannerSchema = z.object({
  image: z.string().min(1).max(2048),
  href: z.string().min(1).max(300).refine(
    value => (
      value.startsWith("/") &&
      !value.startsWith("//") &&
      !value.includes("\\") &&
      !value.includes("..") &&
      !/[\u0000-\u001f]/.test(value)
    ),
    "Link must be a safe internal path"
  )
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1,
    fields: 0
  },
  fileFilter: (_req, file, cb) => {
    if (![
      "image/jpeg",
      "image/png",
      "image/webp"
    ].includes(file.mimetype)) {
      cb(new Error("Unsupported image format"));
      return;
    }

    cb(null, true);
  }
});

adminBannerRouter.get("/", async (_req, res, next) => {
  try {
    const records = await BannerModel.find()
      .select("slot image href")
      .lean();

    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
});

adminBannerRouter.post(
  "/upload",
  requireTrustedOrigin,
  (req, res, next) => {
    upload.single("image")(req, res, error => {
      if (error) {
        res.status(400).json({
          success: false,
          message: "JPG, PNG or WebP required, maximum 8 MB"
        });
        return;
      }
      next();
    });
  },
  async (req, res, next) => {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          message: "Image is required"
        });
        return;
      }

      const metadata = await sharp(req.file.buffer, {
        limitInputPixels: 25000000,
        failOn: "error"
      }).metadata();

      if (
        !["jpeg", "png", "webp"].includes(
          metadata.format || ""
        ) ||
        !metadata.width ||
        !metadata.height ||
        metadata.width * metadata.height > 25000000
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid image content"
        });
        return;
      }

      const optimized = await sharp(req.file.buffer, {
        limitInputPixels: 25000000
      })
        .rotate()
        .resize(1920, 1080, {
          fit: "inside",
          withoutEnlargement: true
        })
        .webp({ quality: 83, effort: 4 })
        .toBuffer();

      const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

      if (!privateKey) {
        res.status(503).json({
          success: false,
          message: "ImageKit is not configured"
        });
        return;
      }

      const imagekit = new ImageKit({ privateKey });
      const filename = `${randomUUID()}.webp`;

      const result = await imagekit.files.upload({
        file: await toFile(optimized, filename),
        fileName: filename,
        folder: "/nuurmart/banners",
        useUniqueFileName: true
      });

      if (!result.url || !result.fileId) {
        throw new Error("Incomplete ImageKit upload");
      }

      await BannerAssetModel.create({
        url: result.url,
        fileId: result.fileId
      });

      res.setHeader("Cache-Control", "no-store");
      res.status(201).json({
        success: true,
        data: { url: result.url }
      });
    } catch (error) {
      next(error);
    }
  }
);

adminBannerRouter.put(
  "/:slot",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const slot = String(req.params.slot ?? "");

      if (!bannerSlots.some(s => s === slot)) {
        res.status(400).json({
          success: false,
          message: "Invalid banner position"
        });
        return;
      }

      const parsed = bannerSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid banner information"
        });
        return;
      }

      const { image, href } = parsed.data;

      if (image !== defaults[slot]) {
        const exists = await BannerAssetModel.exists({
          url: image
        });

        if (!exists) {
          res.status(400).json({
            success: false,
            message: "Upload image using Banner Manager"
          });
          return;
        }
      }

      const updated = await BannerModel.findOneAndUpdate(
        { slot },
        { $set: { image, href } },
        { upsert: true, new: true, runValidators: true }
      );

      res.setHeader("Cache-Control", "no-store");
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
);
