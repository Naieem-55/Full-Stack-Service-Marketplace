import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

// Role + status value sets (SQLite has no enums).
export const Roles = { ADMIN: "ADMIN", VENDOR: "VENDOR", USER: "USER" } as const;
export type Role = (typeof Roles)[keyof typeof Roles];

export const OrderStatus = {
  PENDING: "PENDING",
  PAID: "PAID",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;

export const TxStatus = {
  INITIATED: "INITIATED",
  SUCCEEDED: "SUCCEEDED",
  FAILED: "FAILED",
} as const;
