import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";
import {
  uploadProductMedia,
  deleteProductMedia
} from "./product-media.service.js";

export const productUploadRouter = Router();

// NUURMART_IMAGEKIT_V1

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0
  },
  fileFilter: (_req, file, callback) => {
    if (![
      "image/jpeg",
      "image/png",
      "image/webp"
    ].includes(file.mimetype)) {
      callback(new Error("Unsupported image format"));
      return;
    }
    callback(null, true);
  }
});

productUploadRouter.post(
  "/product-image",
  requireAdmin,
  requireTrustedOrigin,
  (req, res, next) => {
    upload.single("image")(req, res, error => {
      if (error) {
        res.status(400).json({
          success: false,
          message: "Invalid image or file exceeds 5 MB"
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
          message: "Image file required"
        });
        return;
      }

      const processor = sharp(req.file.buffer, {
        limitInputPixels: 20_000_000,
        failOn: "error"
      });

      const metadata = await processor.metadata();

      if (
        !metadata.format ||
        !["jpeg", "png", "webp"].includes(metadata.format) ||
        !metadata.width ||
        !metadata.height ||
        metadata.width * metadata.height > 20_000_000
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid image content"
        });
        return;
      }

      const optimized = await sharp(req.file.buffer, {
        limitInputPixels: 20_000_000,
        failOn: "error"
      })
        .rotate()
        .resize(1200, 1200, {
          fit: "inside",
          withoutEnlargement: true
        })
        .webp({
          quality: 83,
          effort: 4
        })
        .toBuffer();

      const result = await uploadProductMedia(
        optimized,
        `${randomUUID()}.webp`
      );

      res.status(201).json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
);

productUploadRouter.delete(
  "/product-image",
  requireAdmin,
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const url = req.body?.url;

      if (
        typeof url !== "string" ||
        url.length > 2048
      ) {
        res.status(400).json({
          success: false,
          message: "Valid image URL required"
        });
        return;
      }

      const result = await deleteProductMedia(url);

      if (result === "in_use") {
        res.status(409).json({
          success: false,
          message:
            "Image is still used by a product. " +
            "Save the product without this image first."
        });
        return;
      }

      if (result === "not_managed") {
        res.status(404).json({
          success: false,
          message: "Managed ImageKit image not found"
        });
        return;
      }

      res.json({
        success: true,
        message: "Image deleted from ImageKit"
      });
    } catch (error) {
      next(error);
    }
  }
);
