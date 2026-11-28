import { OrderModel } from "../orders/order.model.js";

// NUURMART_IMAGEKIT_ADMIN_V1
import {
  validateProductImages,
  cleanupRemovedImages
} from "./product-media.service.js";
import { Router } from "express";
import { z } from "zod";
import { ProductModel } from "./product.model.js";
import { CategoryModel } from "../categories/category.model.js";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";

export const adminProductRouter = Router();

adminProductRouter.use(requireAdmin);

const slug = z.string()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug,
  sku: z.string().trim().min(2).max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  categorySlug: slug,
  price: z.number().finite().min(0),
  compareAtPrice: z.number().finite().min(0).nullable(),
  unit: z.string().trim().min(1).max(50),
  stockQuantity: z.number().int().min(0),
  shortDescription: z.string().max(500),
  description: z.string().max(10000),
  images: z.array(
    z.string().max(2048).refine(
      value =>
        /^\/(?:images\/[a-zA-Z0-9/_-]+\.(?:jpg|jpeg|png|webp)|uploads\/products\/[a-f0-9-]{36}\.webp)$/.test(value) ||
        /^https:\/\/[^\s]+$/.test(value),
      "Invalid product image URL"
    )
  ).max(12),
  featured: z.boolean(),
  status: z.enum(["draft", "active", "archived"])
}).refine(
  (p) => p.compareAtPrice === null || p.compareAtPrice >= p.price,
  { message: "Compare-at price must be at least the selling price" }
);

async function validCategory(categorySlug: string) {
  return CategoryModel.exists({ slug: categorySlug, isActive: true });
}

function dbError(error: unknown, res: any, next: any) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    res.status(409).json({
      success: false,
      message: "Product SKU or slug already exists"
    });
    return;
  }
  next(error);
}

adminProductRouter.get("/", async (_req, res, next) => {
  try {
    const data = await ProductModel.find()
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

adminProductRouter.post(
  "/",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const parsed = productSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid product data",
          errors: z.flattenError(parsed.error)
        });
        return;
      }

      if (!await validateProductImages(parsed.data.images)) {
        res.status(400).json({
          success: false,
          message: "Unknown or unmanaged cloud image URL"
        });
        return;
      }

      if (!await validCategory(parsed.data.categorySlug)) {
        res.status(400).json({
          success: false,
          message: "Select an active category"
        });
        return;
      }

      const { compareAtPrice, ...data } = parsed.data;

      const product = await ProductModel.create({
        ...data,
        ...(compareAtPrice !== null ? { compareAtPrice } : {}),
        currency: "BDT",
        trackInventory: true
      });

      res.status(201).json({ success: true, data: product });
    } catch (error) {
      dbError(error, res, next);
    }
  }
);

adminProductRouter.patch(
  "/:id",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      if (!/^[a-f0-9]{24}$/i.test(req.params.id as string)) {
        res.status(400).json({
          success: false,
          message: "Invalid product ID"
        });
        return;
      }

      const parsed = productSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid product data",
          errors: z.flattenError(parsed.error)
        });
        return;
      }

      if (!await validateProductImages(parsed.data.images)) {
        res.status(400).json({
          success: false,
          message: "Unknown or unmanaged cloud image URL"
        });
        return;
      }

      if (!await validCategory(parsed.data.categorySlug)) {
        res.status(400).json({
          success: false,
          message: "Select an active category"
        });
        return;
      }

      const { compareAtPrice, ...data } = parsed.data;

      const update = {
        $set: {
          ...data,
          ...(compareAtPrice !== null ? { compareAtPrice } : {})
        },
        ...(compareAtPrice === null
          ? { $unset: { compareAtPrice: 1 } }
          : {})
      };

      const existing = await ProductModel.findById(
        req.params.id
      ).select("images").lean();

      if (!existing) {
        res.status(404).json({
          success: false,
          message: "Product not found"
        });
        return;
      }

      const product = await ProductModel.findByIdAndUpdate(
        req.params.id,
        update,
        { new: true, runValidators: true }
      );

      if (!product) {
        res.status(404).json({
          success: false,
          message: "Product not found"
        });
        return;
      }

      const mediaCleanup = await cleanupRemovedImages(
        existing.images || [],
        product.images || []
      );

      res.json({
        success: true,
        data: product,
        mediaCleanup
      });
    } catch (error) {
      dbError(error, res, next);
    }
  }
);


// NUURMART_PRODUCT_LIFECYCLE_V7_FIXED
// Existing adminProductRouter.use(requireAdmin)
// protects both lifecycle endpoints.

adminProductRouter.patch(
  "/:id/archive",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const id = String(req.params.id ?? "");

      if (!/^[a-f0-9]{24}$/i.test(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid product ID"
        });
        return;
      }

      const product = await ProductModel.findByIdAndUpdate(
        id,
        { $set: { status: "archived" } },
        { new: true, runValidators: true }
      );

      if (!product) {
        res.status(404).json({
          success: false,
          message: "Product not found"
        });
        return;
      }

      res.setHeader("Cache-Control", "no-store");

      res.json({
        success: true,
        message: "Product archived successfully",
        data: product
      });
    } catch (error) {
      next(error);
    }
  }
);

adminProductRouter.delete(
  "/:id",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const id = String(req.params.id ?? "");

      const confirmSku =
        typeof req.body?.confirmSku === "string"
          ? req.body.confirmSku.trim()
          : "";

      if (
        !/^[a-f0-9]{24}$/i.test(id) ||
        !confirmSku
      ) {
        res.status(400).json({
          success: false,
          message:
            "Valid product ID and SKU confirmation required"
        });
        return;
      }

      const product = await ProductModel.findById(id);

      if (!product) {
        res.status(404).json({
          success: false,
          message: "Product not found"
        });
        return;
      }

      if (product.status !== "archived") {
        res.status(409).json({
          success: false,
          message:
            "Archive the product before permanent deletion"
        });
        return;
      }

      if (confirmSku !== product.sku) {
        res.status(400).json({
          success: false,
          message: "SKU confirmation does not match"
        });
        return;
      }

      // Protect historical order references.
      // Current checkout stores the product slug
      // in items.productId.
      // Also check SKU and ObjectId string.

      const orderReference = await OrderModel.exists({
        $or: [
          { "items.productId": product.slug },
          { "items.productId": String(product._id) },
          { "items.sku": product.sku }
        ]
      });

      if (orderReference) {
        res.status(409).json({
          success: false,
          message:
            "This product is referenced by an order. " +
            "Keep it archived to preserve order history."
        });
        return;
      }

      // The status predicate prevents deletion
      // if the product was reactivated meanwhile.
      // This does not replace transactional
      // coordination with concurrent checkout.

      const deleted = await ProductModel.findOneAndDelete({
        _id: product._id,
        status: "archived",
        sku: product.sku,
        slug: product.slug
      });

      if (!deleted) {
        res.status(409).json({
          success: false,
          message:
            "Product changed. Refresh and try again."
        });
        return;
      }

      // Only clean managed images after DB deletion.
      // The media service checks whether another
      // product still references each image.
      // Local/unmanaged images are retained.

      let mediaCleanupWarning = false;

      try {
        const result = await cleanupRemovedImages(
          deleted.images ?? [],
          []
        );

        mediaCleanupWarning = result.failed > 0;
      } catch (error) {
        mediaCleanupWarning = true;

        console.error(
          "Product image cleanup incomplete:",
          error instanceof Error
            ? error.message
            : error
        );
      }

      res.setHeader("Cache-Control", "no-store");

      res.json({
        success: true,
        message: mediaCleanupWarning
          ? "Product deleted; some image cleanup failed"
          : "Product permanently deleted",
        mediaCleanupWarning
      });
    } catch (error) {
      next(error);
    }
  }
);
