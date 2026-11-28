// NUURMART_BANNERS_V11
import { Router } from "express";
import { BannerModel } from "./banner.model.js";

export const bannerRouter = Router();

bannerRouter.get("/", async (_req, res, next) => {
  try {
    const records = await BannerModel.find()
      .select("slot image href -_id")
      .lean();

    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
});
