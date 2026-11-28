// NUURMART_ANALYTICS_V2_FIXED

import { Router } from "express";
import { createHash } from "node:crypto";
import { z } from "zod";

import { VisitorEventModel } from "./visitor.model.js";
import { ProductModel } from "../products/product.model.js";
import {
  requireAdmin,
  requireTrustedOrigin
} from "../auth/admin.security.js";

export const publicAnalyticsRouter = Router();
export const adminAnalyticsRouter = Router();

const eventSchema = z.object({
  visitorId: z.string().uuid(),
  path: z.string()
    .min(1)
    .max(240)
    .regex(/^\/[a-zA-Z0-9/_-]*$/),
  type: z.enum(["page", "product"])
}).strict();

function isTrackable(path: string) {
  const excluded = [
    "/admin",
    "/checkout",
    "/orders",
    "/api",
    "/_next"
  ];

  return !excluded.some(
    prefix =>
      path === prefix ||
      path.startsWith(prefix + "/")
  );
}


// NUURMART_ANALYTICS_SECURITY_V3
// Process-local limiter. No IP addresses are persisted.
// For multi-instance production, replace with a
// shared Redis-backed rate limiter.

const TRACKING_LIMIT = 120;
const TRACKING_WINDOW_MS = 60_000;

type TrackingBucket = {
  count: number;
  resetAt: number;
};

const trackingBuckets = new Map<
  string,
  TrackingBucket
>();

let trackingRequests = 0;

function trackingRateLimited(
  address: string
): boolean {
  const now = Date.now();

  trackingRequests++;

  if (trackingRequests % 200 === 0) {
    for (const [key, bucket] of trackingBuckets) {
      if (bucket.resetAt <= now) {
        trackingBuckets.delete(key);
      }
    }
  }

  // Memory-bounded fallback: fail closed for
  // new sources if the local limiter is saturated.
  if (
    trackingBuckets.size >= 10000 &&
    !trackingBuckets.has(address)
  ) {
    return true;
  }

  const bucket = trackingBuckets.get(address);

  if (!bucket || bucket.resetAt <= now) {
    trackingBuckets.set(address, {
      count: 1,
      resetAt: now + TRACKING_WINDOW_MS
    });

    return false;
  }

  if (bucket.count >= TRACKING_LIMIT) {
    return true;
  }

  bucket.count++;
  return false;
}

publicAnalyticsRouter.post(
  "/event",
  requireTrustedOrigin,
  async (req, res, next) => {
    try {
      const parsed = eventSchema.safeParse(req.body);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid tracking event"
        });
        return;
      }

      const { visitorId, path, type } = parsed.data;

      if (!isTrackable(path)) {
        res.status(400).json({
          success: false,
          message: "Path not trackable"
        });
        return;
      }

      const isProduct =
        /^\/product\/[a-zA-Z0-9-]+$/.test(path);

      if (
        (isProduct && type !== "product") ||
        (!isProduct && type !== "page")
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid event type"
        });
        return;
      }


      // Verify that product views refer to a
      // real, currently active product.

      if (type === "product") {
        const slug = path.slice("/product/".length);

        const productExists = await ProductModel.exists({
          slug,
          status: "active"
        });

        if (!productExists) {
          res.status(404).json({
            success: false,
            message: "Trackable product not found"
          });
          return;
        }
      }

      // Use network address only in memory for
      // basic request throttling.
      // Never save or log this value.

      const remoteAddress =
        req.ip || req.socket.remoteAddress || "unknown";

      const rateKey = createHash("sha256")
        .update(remoteAddress)
        .digest("hex");

      if (trackingRateLimited(rateKey)) {
        res.setHeader("Retry-After", "60");
        res.status(429).json({
          success: false,
          message: "Tracking rate limit exceeded"
        });
        return;
      }

      // Store only a hash of the browser-session ID.
      // Do not store IP, email, phone or passwords.

      const visitorHash = createHash("sha256")
        .update(visitorId)
        .digest("hex");


      // Best-effort near-duplicate suppression.
      // This is not an atomic uniqueness guarantee
      // across concurrent server instances.

      const recentDuplicate =
        await VisitorEventModel.exists({
          visitorHash,
          path,
          type,
          createdAt: {
            $gte: new Date(Date.now() - 3000)
          }
        });

      if (recentDuplicate) {
        res.setHeader("Cache-Control", "no-store");
        res.status(204).end();
        return;
      }

      await VisitorEventModel.create({
        visitorHash,
        path,
        type
      });

      res.setHeader("Cache-Control", "no-store");
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  }
);

adminAnalyticsRouter.use(requireAdmin);

adminAnalyticsRouter.get(
  "/overview",
  async (req, res, next) => {
    try {
      const days = Number(req.query.days ?? 7);

      if (days !== 7 && days !== 30) {
        res.status(400).json({
          success: false,
          message: "Select 7 or 30 days"
        });
        return;
      }

      const now = new Date();

      const end = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1
      ));

      const start = new Date(
        end.getTime() - days * 86400000
      );

      const grouped = await VisitorEventModel.aggregate<{
        _id: string;
        pageViews: number;
        productViews: number;
        visitors: string[];
      }>([
        {
          $match: {
            createdAt: {
              $gte: start,
              $lt: end
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC"
              }
            },
            pageViews: {
              $sum: 1
            },
            productViews: {
              $sum: {
                $cond: [
                  { $eq: ["$type", "product"] },
                  1,
                  0
                ]
              }
            },
            visitors: {
              $addToSet: "$visitorHash"
            }
          }
        },
        { $sort: { _id: 1 } }
      ]);

      const visitorSet = new Set<string>();

      for (const group of grouped) {
        for (const id of group.visitors) {
          visitorSet.add(id);
        }
      }

      const byDate = new Map(
        grouped.map(group => [
          group._id,
          group
        ])
      );

      const daily = Array.from(
        { length: days },
        (_, index) => {
          const date = new Date(
            start.getTime() + index * 86400000
          );

          const key =
            date.toISOString().slice(0, 10);

          const item = byDate.get(key);

          return {
            date: key,
            pageViews: item?.pageViews ?? 0,
            productViews: item?.productViews ?? 0
          };
        }
      );

      res.setHeader("Cache-Control", "no-store");

      res.json({
        success: true,
        data: {
          days,
          pageViews: daily.reduce(
            (sum, item) => sum + item.pageViews,
            0
          ),
          uniqueVisitors: visitorSet.size,
          productViews: daily.reduce(
            (sum, item) => sum + item.productViews,
            0
          ),
          daily
        }
      });
    } catch (error) {
      next(error);
    }
  }
);
