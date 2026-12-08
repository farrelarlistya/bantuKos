import type { FastifyInstance } from "fastify";
import {
  KosProfileResponseSchema,
  UpdateKosProfileRequestSchema,
} from "@bantukos/shared";
import { requireOwnerWithKos } from "../lib/authGuard.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";

export async function registerKosRoutes(app: FastifyInstance): Promise<void> {
  // Ambil profil kos milik pemilik yang sedang masuk (FR-03)
  app.get("/api/kos", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply);
    if (!ctx || !ctx.user.kos) return;

    const payload = KosProfileResponseSchema.parse({
      id: ctx.user.kos.id,
      name: ctx.user.kos.name,
      address: ctx.user.kos.address,
      utilityModel: ctx.user.kos.utilityModel,
      ownerName: ctx.user.name,
    });

    return reply.send(payload);
  });

  // Perbarui profil 1 kos milik pemilik yang sedang masuk (FR-03)
  app.patch("/api/kos", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply, {
      requireWriteAccess: true,
    });
    if (!ctx || !ctx.user.kos) return;

    const body = parseBody(UpdateKosProfileRequestSchema, request.body, reply);
    if (!body) return;

    const updated = await prisma.$transaction(async (tx) => {
      const [kos, user] = await Promise.all([
        tx.kosProfile.update({
          where: { id: ctx.kosId },
          data: {
            name: body.name,
            address: body.address,
            utilityModel: body.utilityModel,
          },
        }),
        tx.user.update({
          where: { id: ctx.user.id },
          data: {
            name: body.ownerName,
          },
        }),
      ]);

      return { kos, user };
    });

    const payload = KosProfileResponseSchema.parse({
      id: updated.kos.id,
      name: updated.kos.name,
      address: updated.kos.address,
      utilityModel: updated.kos.utilityModel as "TOKEN_MANDIRI" | "MASUK_SEWA",
      ownerName: updated.user.name,
    });

    return reply.send(payload);
  });
}
