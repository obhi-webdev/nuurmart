// NUURMART_CUSTOMERS_V9_FIXED

import { Router } from "express";
import mongoose, { type PipelineStage } from "mongoose";
import { z } from "zod";
import { requireAdmin } from "../auth/admin.security.js";
import { OrderModel } from "../orders/order.model.js";

export const adminCustomerRouter = Router();
adminCustomerRouter.use(requireAdmin);

const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(80).default("")
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Normalize typical Bangladesh mobile number formats.
// Valid formats include 017..., 88017..., +88017...
// with spaces, hyphens or parentheses.
// Unrecognized numbers are grouped per order instead
// of incorrectly combining unrelated customers.

const phoneStages: PipelineStage[] = [
  {
    $addFields: {
      phoneClean: {
        $reduce: {
          input: [" ", "-", "(", ")", "+"],
          initialValue: {
            $ifNull: ["$customer.phone", ""]
          },
          in: {
            $replaceAll: {
              input: "$$value",
              find: "$$this",
              replacement: ""
            }
          }
        }
      }
    }
  },
  {
    $addFields: {
      customerKey: {
        $switch: {
          branches: [
            {
              case: {
                $regexMatch: {
                  input: "$phoneClean",
                  regex: /^01[3-9][0-9]{8}$/
                }
              },
              then: "$phoneClean"
            },
            {
              case: {
                $regexMatch: {
                  input: "$phoneClean",
                  regex: /^8801[3-9][0-9]{8}$/
                }
              },
              then: {
                $concat: [
                  "0",
                  { $substrCP: ["$phoneClean", 3, 10] }
                ]
              }
            },
            {
              case: {
                $regexMatch: {
                  input: "$phoneClean",
                  regex: /^1[3-9][0-9]{8}$/
                }
              },
              then: {
                $concat: ["0", "$phoneClean"]
              }
            }
          ],
          default: {
            $concat: [
              "order:",
              { $toString: "$_id" }
            ]
          }
        }
      }
    }
  }
];

const customerGrouping: PipelineStage[] = [
  { $sort: { createdAt: -1, _id: -1 } },
  ...phoneStages,
  {
    $group: {
      _id: "$customerKey",
      name: { $first: "$customer.name" },
      phone: { $first: "$customer.phone" },
      district: { $first: "$customer.district" },
      latestOrderId: { $first: "$_id" },
      lastOrderAt: { $first: "$createdAt" },
      orderCount: { $sum: 1 },
      cancelledCount: {
        $sum: {
          $cond: [
            { $eq: ["$status", "cancelled"] },
            1,
            0
          ]
        }
      },
      nonCancelledValue: {
        $sum: {
          $cond: [
            { $eq: ["$status", "cancelled"] },
            0,
            "$total"
          ]
        }
      },
      paidValue: {
        $sum: {
          $cond: [
            {
              $and: [
                { $eq: ["$paymentStatus", "paid"] },
                { $ne: ["$status", "cancelled"] }
              ]
            },
            "$total",
            0
          ]
        }
      }
    }
  }
];

adminCustomerRouter.get("/", async (req, res, next) => {
  try {
    const parsed = querySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid customer query"
      });
      return;
    }

    const { page, limit, search } = parsed.data;

    const pipeline: PipelineStage[] = [
      ...customerGrouping
    ];

    if (search) {
      const regex = escapeRegex(search);

      pipeline.push({
        $match: {
          $or: [
            { name: { $regex: regex, $options: "i" } },
            { phone: { $regex: regex, $options: "i" } },
            { district: { $regex: regex, $options: "i" } },
            {
              _id: {
                $regex: escapeRegex(
                  search.replace(/\D/g, "")
                )
              }
            }
          ]
        }
      });
    }

    pipeline.push({
      $facet: {
        customers: [
          { $sort: { lastOrderAt: -1, _id: 1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              name: 1,
              phone: 1,
              district: 1,
              latestOrderId: 1,
              lastOrderAt: 1,
              orderCount: 1,
              cancelledCount: 1,
              nonCancelledValue: 1,
              paidValue: 1
            }
          }
        ],
        summary: [
          {
            $group: {
              _id: null,
              totalCustomers: { $sum: 1 },
              totalOrders: { $sum: "$orderCount" },
              repeatCustomers: {
                $sum: {
                  $cond: [
                    { $gte: ["$orderCount", 2] },
                    1,
                    0
                  ]
                }
              },
              nonCancelledValue: {
                $sum: "$nonCancelledValue"
              }
            }
          }
        ]
      }
    });

    const result = await OrderModel.aggregate(pipeline);
    const record = result[0];

    const summary = record?.summary?.[0] ?? {
      totalCustomers: 0,
      totalOrders: 0,
      repeatCustomers: 0,
      nonCancelledValue: 0
    };

    res.setHeader("Cache-Control", "no-store");

    res.json({
      success: true,
      data: {
        customers: record?.customers ?? [],
        summary,
        page,
        limit,
        totalPages: Math.max(
          1,
          Math.ceil(summary.totalCustomers / limit)
        )
      }
    });
  } catch (error) {
    next(error);
  }
});

adminCustomerRouter.get(
  "/:orderId/orders",
  async (req, res, next) => {
    try {
      const id = String(req.params.orderId ?? "");

      if (!mongoose.isValidObjectId(id)) {
        res.status(400).json({
          success: false,
          message: "Invalid customer reference"
        });
        return;
      }

      const pipeline: PipelineStage[] = [
        { $match: { _id: new mongoose.Types.ObjectId(id) } },
        ...phoneStages,
        { $project: { customerKey: 1 } }
      ];

      const anchor = await OrderModel.aggregate(pipeline);
      const key = anchor[0]?.customerKey;

      if (!key) {
        res.status(404).json({
          success: false,
          message: "Customer reference not found"
        });
        return;
      }

      const historyPipeline: PipelineStage[] = [
        ...phoneStages,
        { $match: { customerKey: key } },
        { $sort: { createdAt: -1, _id: -1 } },
        { $limit: 100 },
        {
          $project: {
            orderNumber: 1,
            createdAt: 1,
            status: 1,
            paymentStatus: 1,
            total: 1,
            currency: 1,
            "items.name": 1,
            "items.quantity": 1,
            "items.lineTotal": 1
          }
        }
      ];

      const orders = await OrderModel.aggregate(
        historyPipeline
      );

      res.setHeader("Cache-Control", "no-store");
      res.json({ success: true, data: orders });
    } catch (error) {
      next(error);
    }
  }
);
