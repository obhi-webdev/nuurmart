import express from "express";
import { settingsRouter, adminSettingsRouter } from "./modules/settings/settings.routes.js";
import { landingRouter, adminLandingRouter } from "./modules/landing/landing.routes.js";
// NUURMART_BANNERS_V11
import { bannerRouter } from "./modules/banners/banner.routes.js";
import { adminBannerRouter } from "./modules/banners/admin-banner.routes.js";
// NUURMART_ADMIN_COUPONS_V10B
import {
  adminCouponRouter
} from "./modules/coupons/admin-coupon.routes.js";
// NUURMART_CUSTOMERS_V9_FIXED
import { adminCustomerRouter } from "./modules/customers/admin-customer.routes.js";

// NUURMART_ANALYTICS_V2_FIXED
import {
  publicAnalyticsRouter,
  adminAnalyticsRouter
} from "./modules/analytics/analytics.routes.js";
import { adminOrderRouter } from "./modules/orders/admin-order.routes.js";
import { orderRouter } from "./modules/orders/order.routes.js";
import { checkoutRouter } from "./modules/checkout/checkout.routes.js";
import path from "node:path";
import { productUploadRouter } from "./modules/products/product-upload.routes.js";
import { adminProductRouter } from "./modules/products/admin-product.routes.js";
import { adminCategoryRouter } from "./modules/categories/admin-category.routes.js";
import cookieParser from "cookie-parser";
import { adminRouter } from "./modules/auth/admin.routes.js";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { productRouter } from "./modules/products/product.routes.js";
import { categoryRouter } from "./modules/categories/category.routes.js";

export const app = express();

app.disable("x-powered-by");

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "nuurmart-api",
    status: "healthy",
    timestamp: new Date().toISOString()
  });
});

app.use(
  "/uploads/products",
  express.static(path.resolve(process.cwd(), "uploads/products"), {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=86400");
    }
  })
);

app.use("/api/admin/uploads", productUploadRouter);
app.use("/api/admin/products", adminProductRouter);
app.use("/api/admin/categories", adminCategoryRouter);
app.use("/api/checkout", checkoutRouter);
app.use("/api/orders", orderRouter);
app.use("/api/admin/orders", adminOrderRouter);
app.use("/api/analytics", publicAnalyticsRouter);
app.use("/api/admin/analytics", adminAnalyticsRouter);
app.use("/api/admin/customers", adminCustomerRouter);
app.use("/api/admin/coupons", adminCouponRouter);
app.use("/api/admin/banners", adminBannerRouter);
app.use("/api/banners", bannerRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/admin/settings", adminSettingsRouter);
app.use("/api/landing", landingRouter);
app.use("/api/admin/landing", adminLandingRouter);
app.use("/api/admin", adminRouter);
app.use("/api/products", productRouter);
app.use("/api/categories", categoryRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});


app.use((
  error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) => {
  console.error("API error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});
