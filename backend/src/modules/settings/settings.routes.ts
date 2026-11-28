import { Router } from "express";
import { encryptCapiToken } from "./capi.crypto.js";
import { BannerAssetModel } from "../banners/banner.model.js";
import { z } from "zod";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";
import {
  StoreSettingsModel,
  defaultStoreSettings
} from "./settings.model.js";

export const settingsRouter = Router();
export const adminSettingsRouter = Router();

const schema = z.object({
  storeName: z.string().trim().min(1).max(100),
  tagline: z.string().trim().max(150),
  supportPhone: z.string().trim().max(40),
  supportEmail: z.union([
    z.literal(""),
    z.email().max(150)
  ]),
  address: z.string().trim().max(300),
  footerNotice: z.string().trim().max(500),
  metaPixelId: z.string().regex(
    /^(?:|[0-9]{5,25})$/,
    "Pixel ID must contain 5 to 25 digits"
  ),
  metaPixelEnabled: z.boolean(),
  capiAccessToken: z.string().max(4096).optional(),
  capiClearToken: z.boolean().optional(),
  capiTestEventCode: z.string()
    .trim()
    .max(64)
    .regex(/^[A-Za-z0-9_-]*$/)
    .optional(),
  logoUrl: z.union([
    z.literal(""),
    z.string().url().max(2048).refine(
      value => value.startsWith("https://"),
      "Use a secure uploaded logo URL"
    )
  ])
}).strict();

async function readSettings() {
  const record = await StoreSettingsModel.findOne({
    key: "main"
  }).lean();

  if (!record) return defaultStoreSettings;

  return {
    storeName: record.storeName,
    tagline: record.tagline,
    supportPhone: record.supportPhone,
    supportEmail: record.supportEmail,
    address: record.address,
    footerNotice: record.footerNotice,
    logoUrl: record.logoUrl || "",
    metaPixelId: record.metaPixelId || "",
    metaPixelEnabled: record.metaPixelEnabled ?? false
  };
}

// Public: only explicitly approved storefront fields.
settingsRouter.get("/", async (_req, res, next) => {
  try {
    const data = await readSettings();
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// Protect all admin settings endpoints.
adminSettingsRouter.use(requireAdmin);

adminSettingsRouter.get("/", async (_req, res, next) => {
  try {
    const data = await readSettings();

    const config = await StoreSettingsModel.findOne({
      key: "main"
    })
      .select("+capiTokenEncrypted capiTestEventCode")
      .lean();
    res.setHeader("Cache-Control", "no-store");
    res.json({
      success: true,
      data: {
        ...data,
        capiConfigured: Boolean(
          config?.capiTokenEncrypted
        ),
        capiTestEventCode:
          config?.capiTestEventCode || ""
      }
    });
  } catch (error) {
    next(error);
  }
});

adminSettingsRouter.put(
  "/",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const parsed = schema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid store settings"
        });
        return;
      }

      if (
        parsed.data.metaPixelEnabled &&
        !parsed.data.metaPixelId
      ) {
        res.status(400).json({
          success: false,
          message: "Enter Meta Pixel ID before enabling"
        });
        return;
      }

      if (parsed.data.logoUrl) {
        const registered = await BannerAssetModel.exists({
          url: parsed.data.logoUrl
        });

        if (!registered) {
          res.status(400).json({
            success: false,
            message: "Upload the logo through Settings first"
          });
          return;
        }
      }

      const {
        capiAccessToken,
        capiClearToken,
        capiTestEventCode,
        ...storeFields
      } = parsed.data;

      const updates: Record<string, unknown> = {
        ...storeFields
      };

      if (capiTestEventCode !== undefined) {
        updates.capiTestEventCode = capiTestEventCode;
      }

      if (capiClearToken === true) {
        updates.capiTokenEncrypted = "";
      } else if (capiAccessToken?.trim()) {
        updates.capiTokenEncrypted = encryptCapiToken(
          capiAccessToken.trim()
        );
      }

      const record = await StoreSettingsModel.findOneAndUpdate(
        { key: "main" },
        { $set: updates },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true
        }
      );

      res.setHeader("Cache-Control", "no-store");

      res.json({
        success: true,
        data: {
          storeName: record.storeName,
          tagline: record.tagline,
          supportPhone: record.supportPhone,
          supportEmail: record.supportEmail,
          address: record.address,
          footerNotice: record.footerNotice,
          logoUrl: record.logoUrl || "",
          metaPixelId: record.metaPixelId || "",
          metaPixelEnabled: record.metaPixelEnabled ?? false,
          capiConfigured: Boolean(
            await StoreSettingsModel.exists({
              key: "main",
              capiTokenEncrypted: {
                $exists: true,
                $ne: ""
              }
            })
          ),
          capiTestEventCode:
            record.capiTestEventCode || ""
        }
      });
    } catch (error) {
      next(error);
    }
  }
);
