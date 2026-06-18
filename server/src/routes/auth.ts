import { Router } from "express";
import { z } from "zod";
import { prisma, Roles } from "../db";
import { hashPassword, verifyPassword, signToken, requireAuth } from "../auth";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  // Self-signup limited to USER or VENDOR. Admin is seeded only.
  role: z.enum(["USER", "VENDOR"]).default("USER"),
  businessName: z.string().min(1).optional(),
});

authRouter.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password, name, role, businessName } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "Email already registered" });

  if (role === "VENDOR" && !businessName) {
    return res.status(400).json({ error: "businessName required for vendor" });
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      role,
      passwordHash: await hashPassword(password),
      // A vendor user gets a tenant profile (pending admin approval).
      vendorProfile:
        role === "VENDOR"
          ? { create: { businessName: businessName!, approved: false } }
          : undefined,
    },
  });

  const token = signToken({ id: user.id, email: user.email, role: user.role as any });
  res.status(201).json({ token, user: publicUser(user) });
});

const loginSchema = z.object({ email: z.string().email(), password: z.string() });

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = signToken({ id: user.id, email: user.email, role: user.role as any });
  res.json({ token, user: publicUser(user) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: { vendorProfile: true },
  });
  if (!user) return res.status(404).json({ error: "Not found" });
  res.json({ user: { ...publicUser(user), vendorProfile: user.vendorProfile } });
});

function publicUser(u: { id: string; email: string; name: string; role: string }) {
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}
