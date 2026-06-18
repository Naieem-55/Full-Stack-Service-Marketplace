import { Router } from "express";
import { prisma, Roles } from "../db";
import { requireAuth, requireRole } from "../auth";

export const adminRouter = Router();

// Admin oversight: all users + tenant approval state.
adminRouter.get("/users", requireAuth, requireRole(Roles.ADMIN), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
      vendorProfile: { select: { id: true, businessName: true, approved: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ users });
});

adminRouter.get("/orders", requireAuth, requireRole(Roles.ADMIN), async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: {
      service: true,
      buyer: { select: { name: true, email: true } },
      vendor: { select: { businessName: true } },
      transaction: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ orders });
});

// Approve a vendor tenant so their services become publicly listable.
adminRouter.patch("/vendors/:id/approve", requireAuth, requireRole(Roles.ADMIN), async (req, res) => {
  const vendor = await prisma.vendorProfile.findUnique({ where: { id: req.params.id } });
  if (!vendor) return res.status(404).json({ error: "Vendor not found" });
  const updated = await prisma.vendorProfile.update({
    where: { id: req.params.id },
    data: { approved: true },
  });
  res.json({ vendor: updated });
});
