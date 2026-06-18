import { Router } from "express";
import { z } from "zod";
import { prisma, Roles } from "../db";
import { requireAuth, requireRole } from "../auth";

export const servicesRouter = Router();

// Public marketplace search: ?q=<text>&category=<slug>
servicesRouter.get("/", async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim();
  const categorySlug = (req.query.category as string | undefined)?.trim();

  const services = await prisma.service.findMany({
    where: {
      active: true,
      vendor: { approved: true },
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { description: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      category: true,
      vendor: { select: { id: true, businessName: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ services });
});

servicesRouter.get("/:id", async (req, res) => {
  const service = await prisma.service.findUnique({
    where: { id: req.params.id },
    include: { category: true, vendor: { select: { id: true, businessName: true, bio: true } } },
  });
  if (!service) return res.status(404).json({ error: "Not found" });
  res.json({ service });
});

const upsertSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(""),
  priceCents: z.number().int().positive(),
  durationMin: z.number().int().positive().default(60),
  categoryId: z.string().min(1),
  active: z.boolean().optional(),
});

// Vendor creates a service under their own tenant profile.
servicesRouter.post("/", requireAuth, requireRole(Roles.VENDOR), async (req, res) => {
  const parsed = upsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const vendor = await prisma.vendorProfile.findUnique({ where: { userId: req.user!.id } });
  if (!vendor) return res.status(400).json({ error: "No vendor profile" });

  const category = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category) return res.status(400).json({ error: "Invalid category" });

  const service = await prisma.service.create({
    data: { ...parsed.data, vendorId: vendor.id },
  });
  res.status(201).json({ service });
});

// Vendor edits ONLY their own service (tenant isolation enforced in the where clause).
servicesRouter.patch("/:id", requireAuth, requireRole(Roles.VENDOR), async (req, res) => {
  const parsed = upsertSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const vendor = await prisma.vendorProfile.findUnique({ where: { userId: req.user!.id } });
  if (!vendor) return res.status(400).json({ error: "No vendor profile" });

  const owned = await prisma.service.findFirst({
    where: { id: req.params.id, vendorId: vendor.id },
  });
  if (!owned) return res.status(404).json({ error: "Service not found" });

  const service = await prisma.service.update({
    where: { id: req.params.id },
    data: parsed.data,
  });
  res.json({ service });
});

servicesRouter.delete("/:id", requireAuth, requireRole(Roles.VENDOR), async (req, res) => {
  const vendor = await prisma.vendorProfile.findUnique({ where: { userId: req.user!.id } });
  if (!vendor) return res.status(400).json({ error: "No vendor profile" });
  const owned = await prisma.service.findFirst({
    where: { id: req.params.id, vendorId: vendor.id },
  });
  if (!owned) return res.status(404).json({ error: "Service not found" });
  await prisma.service.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});
