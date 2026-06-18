import { Router } from "express";
import { z } from "zod";
import { prisma, Roles, OrderStatus, TxStatus } from "../db";
import { requireAuth, requireRole } from "../auth";

export const ordersRouter = Router();

const createSchema = z.object({
  serviceId: z.string().min(1),
  scheduledAt: z.string().datetime().optional(),
});

// End-user books a service -> creates a PENDING order priced from the service (server-side, never client-trusted).
ordersRouter.post("/", requireAuth, requireRole(Roles.USER), async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const service = await prisma.service.findFirst({
    where: { id: parsed.data.serviceId, active: true, vendor: { approved: true } },
  });
  if (!service) return res.status(404).json({ error: "Service unavailable" });

  const order = await prisma.order.create({
    data: {
      buyerId: req.user!.id,
      serviceId: service.id,
      vendorId: service.vendorId,
      amountCents: service.priceCents, // authoritative price snapshot
      status: OrderStatus.PENDING,
      scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
    },
    include: { service: true },
  });
  res.status(201).json({ order });
});

const paySchema = z.object({
  cardNumber: z.string().min(12).max(19),
  expiry: z.string().min(4),
  cvc: z.string().min(3).max(4),
});

// MOCK PAYMENT GATEWAY (sandbox / test only — no real network call).
// Sandbox rule: a card number ending in 0000 is declined; anything else succeeds.
ordersRouter.post("/:id/pay", requireAuth, requireRole(Roles.USER), async (req, res) => {
  const parsed = paySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  // Buyer can only pay their OWN pending order.
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, buyerId: req.user!.id },
  });
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (order.status !== OrderStatus.PENDING) {
    return res.status(409).json({ error: `Order is ${order.status}, cannot pay` });
  }

  const digits = parsed.data.cardNumber.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const approved = !digits.endsWith("0000");
  const providerRef = "mock_" + order.id.slice(0, 8) + "_" + last4;

  // Atomic: write the transaction and flip order status together.
  const result = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        orderId: order.id,
        provider: "MOCK",
        providerRef,
        amountCents: order.amountCents,
        cardLast4: last4,
        status: approved ? TxStatus.SUCCEEDED : TxStatus.FAILED,
      },
    });
    const updated = await tx.order.update({
      where: { id: order.id },
      data: { status: approved ? OrderStatus.PAID : OrderStatus.PENDING },
    });
    return { transaction, order: updated };
  });

  if (!approved) {
    return res.status(402).json({
      error: "Payment declined by sandbox gateway",
      transaction: result.transaction,
    });
  }
  res.json({ ok: true, order: result.order, transaction: result.transaction });
});

// Buyer order history.
ordersRouter.get("/", requireAuth, requireRole(Roles.USER), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { buyerId: req.user!.id },
    include: {
      service: { include: { category: true } },
      vendor: { select: { businessName: true } },
      transaction: true,
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ orders });
});
