import { Router } from "express";
import { z } from "zod";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";
import { LandingModel } from "./landing.model.js";

export const landingRouter = Router();
export const adminLandingRouter = Router();

const sectionIds = [
  "hero",
  "categories",
  "top",
  "shelves",
  "all"
] as const;

const defaults = sectionIds.map(id => ({
  id,
  enabled: true
}));

const schema = z.object({
  sections: z.array(
    z.object({
      id: z.enum(sectionIds),
      enabled: z.boolean()
    }).strict()
  ).length(5).refine(
    sections =>
      new Set(sections.map(section => section.id)).size === 5,
    "Each homepage section must appear exactly once"
  )
}).strict();

async function readLanding() {
  const saved = await LandingModel.findOne({
    key: "homepage"
  }).lean();

  return {
    sections: saved?.sections || defaults
  };
}

landingRouter.get("/", async (_req, res, next) => {
  try {
    const data = await readLanding();
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

adminLandingRouter.use(requireAdmin);

adminLandingRouter.get("/", async (_req, res, next) => {
  try {
    const data = await readLanding();
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

adminLandingRouter.put(
  "/",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const parsed = schema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid landing page configuration"
        });
        return;
      }

      const saved = await LandingModel.findOneAndUpdate(
        { key: "homepage" },
        {
          $set: {
            sections: parsed.data.sections
          }
        },
        {
          new: true,
          upsert: true,
          runValidators: true
        }
      );

      res.setHeader("Cache-Control", "no-store");
      res.json({
        success: true,
        data: { sections: saved.sections }
      });
    } catch (error) {
      next(error);
    }
  }
);
