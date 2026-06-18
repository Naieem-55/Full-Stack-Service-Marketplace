import { Router } from "express";
import { z } from "zod";
import { prisma, Roles } from "../db";
import { requireAuth, requireRole } from "../auth";

export const categoriesRouter = Router();

// Public: list categories for the marketplace filter.
categoriesRouter.get("/", async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { services: true } } },
  });
  res.json({ categories });
});

const createSchema = z.object({ name: z.string().min(1), slug: z.string().min(1) });

// Admin only: create a category.
categoriesRouter.post("/", requireAuth, requireRole(Roles.ADMIN), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const exists = await prisma.category.findUnique({ where: { slug: parsed.data.slug } });
  if (exists) return res.status(409).json({ error: "Slug already exists" });
  const category = await prisma.category.create({ data: parsed.data });
  res.status(201).json({ category });
});
