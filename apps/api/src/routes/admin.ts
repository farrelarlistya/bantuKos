import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  AdminExtendSubscriptionRequestSchema,
  AdminExtendSubscriptionResponseSchema,
  AdminOwnersResponseSchema,
  AdminResetPinRequestSchema,
  AdminResetPinResponseSchema,
  calculateExtendedActiveUntil,
  evaluateSubscriptionStatus,
  formatDateId,
  resolveEffectivePlan,
  SUBSCRIPTION_PLANS,
  type AdminOwnerItem,
  type PlanCode,
  type SubscriptionState,
} from "@bantukos/shared";
import { requireRole } from "../lib/authGuard.js";
import { hashPin } from "../lib/pin.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";

function mapOwnerRow(
  row: {
    id: string;
    name: string;
    whatsapp: string;
    email: string;
    pinHash: string | null;
    pinSalt: string | null;
    plan: string;
    activeUntil: Date;
    createdAt: Date;
    kosProfile: {
      name: string;
      address: string;
      _count: { rooms: number };
    } | null;
  },
  now: Date
): AdminOwnerItem {
  const sub = evaluateSubscriptionStatus(row.activeUntil, now);
  return {
    id: row.id,
    name: row.name,
    whatsapp: row.whatsapp,
    email: row.email,
    hasPin: Boolean(row.pinHash && row.pinSalt),
    plan: row.plan as PlanCode,
    activeUntilIso: row.activeUntil.toISOString(),
    subscriptionState: sub.state as SubscriptionState,
    daysRemaining: sub.daysRemaining,
    isReadOnly: sub.isReadOnly,
    kosName: row.kosProfile?.name ?? null,
    kosAddress: row.kosProfile?.address ?? null,
    roomsCount: row.kosProfile?._count.rooms ?? 0,
    createdAtIso: row.createdAt.toISOString(),
  };
}

function getSubscriptionPriority(state: SubscriptionState): number {
  if (state === "EXPIRED") return 0;
  if (state === "EXPIRING_SOON") return 1;
  return 2;
}

export async function registerAdminRoutes(app: FastifyInstance): Promise<void> {
  // 1. Ringkasan cepat Admin (tetap kompatibel dengan verify-m2)
  app.get("/api/admin/overview", async (request, reply) => {
    const ctx = await requireRole(request, reply, ["ADMIN"]);
    if (!ctx) return;

    const ownerCount = await prisma.user.count({
      where: { role: "OWNER" },
    });

    return reply.send({
      ok: true,
      admin: {
        name: ctx.user.name,
        whatsapp: ctx.user.whatsapp,
      },
      ownerCount,
      serverDateIso: ctx.serverNow.toISOString(),
    });
  });

  // 2. Daftar akun pemilik kos & status masa aktif paket (FR-14, NFR-02)
  app.get<{ Querystring: { q?: string; status?: string } }>(
    "/api/admin/owners",
    async (request, reply) => {
      const ctx = await requireRole(request, reply, ["ADMIN"]);
      if (!ctx) return;

      const rows = await prisma.user.findMany({
        where: { role: "OWNER" },
        include: {
          kosProfile: {
            select: {
              name: true,
              address: true,
              _count: {
                select: { rooms: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const allMapped = rows.map((row) => mapOwnerRow(row, ctx.serverNow));

      const summary = {
        totalOwners: allMapped.length,
        activeOwners: allMapped.filter((o) => o.subscriptionState === "ACTIVE").length,
        expiringSoonOwners: allMapped.filter(
          (o) => o.subscriptionState === "EXPIRING_SOON"
        ).length,
        expiredOwners: allMapped.filter((o) => o.subscriptionState === "EXPIRED").length,
      };

      let filtered = [...allMapped];
      const query = request.query.q?.trim().toLowerCase();
      if (query) {
        filtered = filtered.filter((owner) => {
          const haystack = [
            owner.name,
            owner.whatsapp,
            owner.email,
            owner.kosName ?? "",
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(query);
        });
      }

      const statusFilter = request.query.status?.trim().toUpperCase();
      if (statusFilter && statusFilter !== "ALL") {
        filtered = filtered.filter(
          (owner) => owner.subscriptionState === (statusFilter as SubscriptionState)
        );
      }

      filtered.sort((a, b) => {
        const pDiff =
          getSubscriptionPriority(a.subscriptionState) -
          getSubscriptionPriority(b.subscriptionState);
        if (pDiff !== 0) return pDiff;
        return a.name.localeCompare(b.name, "id");
      });

      const payload = AdminOwnersResponseSchema.parse({
        ok: true,
        serverDateIso: ctx.serverNow.toISOString(),
        demoMode: process.env.DEMO_MODE !== "false",
        admin: {
          name: ctx.user.name,
          whatsapp: ctx.user.whatsapp,
        },
        summary,
        owners: filtered,
      });

      return reply.send(payload);
    }
  );

  // 3. Reset PIN 6 angka pemilik kos oleh Admin (FR-14, NFR-02)
  app.post<{ Params: { id: string } }>(
    "/api/admin/owners/:id/reset-pin",
    async (request, reply) => {
      const ctx = await requireRole(request, reply, ["ADMIN"]);
      if (!ctx) return;

      const body = parseBody(AdminResetPinRequestSchema, request.body, reply);
      if (!body) return;

      const target = await prisma.user.findFirst({
        where: {
          id: request.params.id,
          role: "OWNER",
        },
      });

      if (!target) {
        return reply.status(404).send({
          error: "Akun pemilik kos tidak ditemukan.",
        });
      }

      const hashed = hashPin(body.newPin);
      await prisma.user.update({
        where: { id: target.id },
        data: {
          pinHash: hashed.hash,
          pinSalt: hashed.salt,
        },
      });

      const payload = AdminResetPinResponseSchema.parse({
        ok: true,
        message: `PIN 6 angka untuk ${target.name} berhasil diatur ulang.`,
      });

      return reply.send(payload);
    }
  );

  // 4. Aktifkan / perpanjang paket pemilik kos oleh Admin (FR-14)
  app.post<{ Params: { id: string } }>(
    "/api/admin/owners/:id/extend-subscription",
    async (request, reply) => {
      const ctx = await requireRole(request, reply, ["ADMIN"]);
      if (!ctx) return;

      const body = parseBody(AdminExtendSubscriptionRequestSchema, request.body, reply);
      if (!body) return;

      const target = await prisma.user.findFirst({
        where: {
          id: request.params.id,
          role: "OWNER",
        },
      });

      if (!target) {
        return reply.status(404).send({
          error: "Akun pemilik kos tidak ditemukan.",
        });
      }

      const planSpec = SUBSCRIPTION_PLANS[body.plan];
      const now = ctx.serverNow;
      const newActiveUntil = calculateExtendedActiveUntil(
        target.activeUntil,
        now,
        body.plan
      );
      const effectivePlan = resolveEffectivePlan(
        target.plan as PlanCode,
        target.activeUntil,
        now,
        body.plan
      );

      const updated = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: target.id },
          data: {
            plan: effectivePlan,
            activeUntil: newActiveUntil,
          },
          include: {
            kosProfile: {
              select: {
                name: true,
                address: true,
                _count: {
                  select: { rooms: true },
                },
              },
            },
          },
        });

        const cleanNote = body.note?.trim();
        const refCode = `ADMIN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

        await tx.subscriptionOrder.create({
          data: {
            userId: target.id,
            plan: body.plan,
            amount: planSpec.priceRupiah,
            status: "PAID",
            provider: "ADMIN_MANUAL",
            externalRef: cleanNote ? `${refCode}|${cleanNote}` : refCode,
            paidAt: now,
          },
        });

        return user;
      });

      const mappedOwner = mapOwnerRow(updated, now);

      const payload = AdminExtendSubscriptionResponseSchema.parse({
        ok: true,
        message: `Masa aktif ${updated.name} bertambah +${planSpec.durationDays} hari (aktif sampai ${formatDateId(updated.activeUntil)}).`,
        owner: mappedOwner,
      });

      return reply.send(payload);
    }
  );
}
