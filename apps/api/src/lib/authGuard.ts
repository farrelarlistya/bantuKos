import {
  evaluateSubscriptionStatus,
  type AuthUser,
  type PlanCode,
  type SubscriptionState,
} from "@bantukos/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import { prisma } from "./prisma.js";
import { clearSessionCookie, getSessionFromRequest } from "./session.js";
import { clockService } from "../services/clockService.js";

export interface AuthenticatedContext {
  user: AuthUser;
  serverNow: Date;
}

declare module "fastify" {
  interface FastifyRequest {
    authContext?: AuthenticatedContext;
  }
}

export async function loadAuthUserById(
  userId: string,
  now: Date
): Promise<AuthUser | null> {
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      kosProfile: true,
    },
  });

  if (!dbUser) return null;

  const sub = evaluateSubscriptionStatus(dbUser.activeUntil, now);

  return {
    id: dbUser.id,
    role: dbUser.role as "OWNER" | "ADMIN",
    name: dbUser.name,
    whatsapp: dbUser.whatsapp,
    email: dbUser.email,
    hasPin: Boolean(dbUser.pinHash && dbUser.pinSalt),
    plan: dbUser.plan as PlanCode,
    activeUntilIso: dbUser.activeUntil.toISOString(),
    subscriptionState: sub.state as SubscriptionState,
    daysRemaining: sub.daysRemaining,
    isReadOnly: dbUser.role === "OWNER" ? sub.isReadOnly : false,
    kos: dbUser.kosProfile
      ? {
          id: dbUser.kosProfile.id,
          name: dbUser.kosProfile.name,
          address: dbUser.kosProfile.address,
          utilityModel: dbUser.kosProfile.utilityModel as "TOKEN_MANDIRI" | "MASUK_SEWA",
        }
      : null,
  };
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<AuthenticatedContext | null> {
  const session = getSessionFromRequest(request);
  if (!session) {
    reply.status(401).send({
      error: "Sesi masuk berakhir. Silakan masuk lagi.",
    });
    return null;
  }

  const now = await clockService.getNow();
  const user = await loadAuthUserById(session.uid, now);
  if (!user) {
    clearSessionCookie(reply);
    reply.status(401).send({
      error: "Sesi masuk berakhir. Silakan masuk lagi.",
    });
    return null;
  }

  const ctx: AuthenticatedContext = { user, serverNow: now };
  request.authContext = ctx;
  return ctx;
}

export async function requireRole(
  request: FastifyRequest,
  reply: FastifyReply,
  allowedRoles: Array<"OWNER" | "ADMIN">
): Promise<AuthenticatedContext | null> {
  const ctx = await requireAuth(request, reply);
  if (!ctx) return null;

  if (!allowedRoles.includes(ctx.user.role)) {
    reply.status(403).send({
      error: "Anda tidak memiliki izin untuk mengakses halaman ini.",
    });
    return null;
  }

  return ctx;
}

export async function requireOwnerWithKos(
  request: FastifyRequest,
  reply: FastifyReply,
  options?: { requireWriteAccess?: boolean }
): Promise<(AuthenticatedContext & { kosId: string }) | null> {
  const ctx = await requireRole(request, reply, ["OWNER"]);
  if (!ctx) return null;

  if (!ctx.user.kos) {
    reply.status(400).send({
      error: "Profil kos Anda belum lengkap. Silakan lengkapi nama kos terlebih dahulu.",
    });
    return null;
  }

  if (options?.requireWriteAccess && ctx.user.isReadOnly) {
    reply.status(403).send({
      error:
        "Masa Paket Berakhir. Data tetap bisa dibaca. Perpanjang paket di menu Akun untuk kembali mengubah data.",
    });
    return null;
  }

  return {
    ...ctx,
    kosId: ctx.user.kos.id,
  };
}
