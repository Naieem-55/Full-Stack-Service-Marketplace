import { Router } from "express";
import { prisma, Roles } from "../db";
import { requireAuth, requireRole } from "../auth";

export const vendorRouter = Router();

// All routes here are scoped to the calling vendor's tenant profile.
async function vendorOf(userId: string) {
  return prisma.vendorProfile.findUnique({ where: { userId } });
}

vendorRouter.get("/me", requireAuth, requireRole(Roles.VENDOR), async (req, res) => {
  const vendor = await vendorOf(req.user!.id);
  if (!vendor) return res.status(404).json({ error: "No vendor profile" });
  res.json({ vendor });
});

// Vendor's own services (incl. inactive) for the dashboard.
vendorRouter.get("/services", requireAuth, requireRole(Roles.VENDOR), async (req, res) => {
  const vendor = await vendorOf(req.user!.id);
  if (!vendor) return res.status(404).json({ error: "No vendor profile" });
  const services = await prisma.service.findMany({
    where: { vendorId: vendor.id },
    include: { category: true, _count: { select: { orders: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json({ services });
});

// Jobs received = orders against this vendor's services.
vendorRouter.get("/orders", requireAuth, requireRole(Roles.VENDOR), async (req, res) => {
  const vendor = await vendorOf(req.user!.id);
  if (!vendor) return res.status(404).json({ error: "No vendor profile" });
  const orders = await prisma.order.findMany({
    where: { vendorId: vendor.id },
    include: {
      service: true,
      buyer: { select: { name: true, email: true } },
      transaction: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ orders });
});
