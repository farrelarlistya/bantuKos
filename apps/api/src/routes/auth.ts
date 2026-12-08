import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  ActivationInspectResponseSchema,
  addDays,
  AuthSessionResponseSchema,
  ChangePinRequestSchema,
  CompleteActivationRequestSchema,
  formatWhatsappLocal,
  LoginRequestSchema,
  RequestRecoveryRequestSchema,
  SimulateLandingPaymentRequestSchema,
  SUBSCRIPTION_PLANS,
  type PlanCode,
} from "@bantukos/shared";
import {
  loadAuthUserById,
  requireAuth,
  requireRole,
} from "../lib/authGuard.js";
import { hashPin, verifyPin } from "../lib/pin.js";
import { prisma } from "../lib/prisma.js";
import { clearSessionCookie, setSessionCookie } from "../lib/session.js";
import { parseBody } from "../lib/validation.js";
import { clockService } from "../services/clockService.js";
import { emailAdapter } from "../services/emailAdapter.js";

function isDemoMode(): boolean {
  return process.env.DEMO_MODE !== "false";
}

function getAppBaseUrl(): string {
  return (process.env.APP_BASE_URL || "http://localhost:5173").replace(/\/$/, "");
}

function generateMagicToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  // 1. Cek sesi masuk saat ini
  app.get("/api/auth/me", async (request, reply) => {
    const ctx = await requireAuth(request, reply);
    if (!ctx) return;

    const payload = AuthSessionResponseSchema.parse({
      authenticated: true,
      demoMode: isDemoMode(),
      serverDateIso: ctx.serverNow.toISOString(),
      user: ctx.user,
    });
    return reply.send(payload);
  });

  // 2. Masuk dengan Nomor WA + PIN 6 angka (seragam LandingPage)
  app.post("/api/auth/login", async (request, reply) => {
    const body = parseBody(LoginRequestSchema, request.body, reply);
    if (!body) return;

    const dbUser = await prisma.user.findUnique({
      where: { whatsapp: body.whatsapp },
    });

    if (!dbUser) {
      return reply.status(401).send({
        error:
          "Nomor WhatsApp atau PIN 6 angka belum cocok. Periksa kembali lalu coba lagi.",
      });
    }

    if (!dbUser.pinHash || !dbUser.pinSalt) {
      return reply.status(401).send({
        error:
          "PIN 6 angka akun ini belum diatur. Buka tautan aktivasi dari email pembayaran Anda atau minta tautan baru.",
      });
    }

    const validPin = verifyPin(body.pin, dbUser.pinHash, dbUser.pinSalt);
    if (!validPin) {
      return reply.status(401).send({
        error:
          "Nomor WhatsApp atau PIN 6 angka belum cocok. Bila lupa PIN, gunakan bantuan Lupa PIN di bawah.",
      });
    }

    const now = await clockService.getNow();
    const authUser = await loadAuthUserById(dbUser.id, now);
    if (!authUser) {
      return reply.status(500).send({
        error: "Gagal memuat data akun. Silakan coba masuk kembali.",
      });
    }

    setSessionCookie(reply, authUser.id, authUser.role);

    const payload = AuthSessionResponseSchema.parse({
      authenticated: true,
      demoMode: isDemoMode(),
      serverDateIso: now.toISOString(),
      user: authUser,
    });
    return reply.send(payload);
  });

  // 3. Keluar dari sesi
  app.post("/api/auth/logout", async (_request, reply) => {
    clearSessionCookie(reply);
    return reply.send({ ok: true });
  });

  // 4. Ubah PIN 6 angka bagi pengguna yang sedang masuk
  app.post("/api/auth/change-pin", async (request, reply) => {
    const ctx = await requireAuth(request, reply);
    if (!ctx) return;

    const body = parseBody(ChangePinRequestSchema, request.body, reply);
    if (!body) return;

    const dbUser = await prisma.user.findUnique({
      where: { id: ctx.user.id },
    });

    if (!dbUser || !dbUser.pinHash || !dbUser.pinSalt) {
      return reply.status(400).send({
        error: "PIN saat ini belum tersedia. Gunakan tautan aktivasi email untuk mengatur PIN.",
      });
    }

    if (!verifyPin(body.currentPin, dbUser.pinHash, dbUser.pinSalt)) {
      return reply.status(400).send({
        error: "PIN saat ini belum benar. Periksa kembali lalu coba lagi.",
        fieldErrors: {
          currentPin: "PIN saat ini belum benar.",
        },
      });
    }

    const hashed = hashPin(body.newPin);
    await prisma.user.update({
      where: { id: dbUser.id },
      data: {
        pinHash: hashed.hash,
        pinSalt: hashed.salt,
      },
    });

    return reply.send({
      ok: true,
      message: "PIN 6 angka berhasil diperbarui.",
    });
  });

  // 5. Minta tautan pemulihan Lupa PIN lewat Email (Adapter simulasi / Resend)
  app.post("/api/auth/recovery/request", async (request, reply) => {
    const body = parseBody(RequestRecoveryRequestSchema, request.body, reply);
    if (!body) return;

    const dbUser = await prisma.user.findUnique({
      where: { email: body.email },
    });

    let demoActivationUrl: string | undefined;

    if (dbUser) {
      const token = generateMagicToken();
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 menit waktu nyata

      await prisma.magicToken.create({
        data: {
          token,
          userId: dbUser.id,
          purpose: "RECOVERY",
          expiresAt,
        },
      });

      const actionUrl = `${getAppBaseUrl()}/aktivasi?token=${encodeURIComponent(token)}`;
      await emailAdapter.sendMagicLinkEmail({
        to: dbUser.email,
        recipientName: dbUser.name,
        whatsapp: formatWhatsappLocal(dbUser.whatsapp),
        purpose: "RECOVERY",
        actionUrl,
      });

      if (isDemoMode()) {
        demoActivationUrl = `/aktivasi?token=${encodeURIComponent(token)}`;
      }
    }

    return reply.send({
      ok: true,
      message:
        "Jika alamat email terdaftar, tautan masuk sekali klik sudah dikirim ke kotak masuk email Anda.",
      ...(demoActivationUrl ? { demoActionPath: demoActivationUrl } : {}),
    });
  });

  // 6. Periksa token tautan aktivasi pasca-bayar LandingPage atau pemulihan PIN
  app.get<{ Params: { token: string } }>(
    "/api/auth/activation/:token",
    async (request, reply) => {
      const token = request.params.token?.trim();
      if (!token) {
        return reply.status(404).send({
          error: "Tautan aktivasi tidak ditemukan. Silakan minta tautan baru.",
        });
      }

      const record = await prisma.magicToken.findUnique({
        where: { token },
        include: {
          user: {
            include: {
              kosProfile: true,
            },
          },
        },
      });

      if (!record) {
        return reply.status(404).send({
          error: "Tautan masuk tidak dikenal atau sudah tidak berlaku.",
        });
      }

      if (record.usedAt) {
        return reply.status(410).send({
          error:
            "Tautan masuk ini sudah pernah digunakan. Silakan masuk memakai Nomor WA dan PIN 6 angka Anda.",
        });
      }

      if (record.expiresAt.getTime() < Date.now()) {
        return reply.status(410).send({
          error:
            "Tautan masuk sudah kedaluwarsa. Minta tautan baru di halaman Masuk.",
        });
      }

      const payload = ActivationInspectResponseSchema.parse({
        valid: true,
        purpose: record.purpose === "ACTIVATION" ? "ACTIVATION" : "RECOVERY",
        user: {
          name: record.user.name,
          whatsapp: record.user.whatsapp,
          email: record.user.email,
          plan: record.user.plan as PlanCode,
          hasPin: Boolean(record.user.pinHash && record.user.pinSalt),
          role: record.user.role as "OWNER" | "ADMIN",
        },
        kos: record.user.kosProfile
          ? {
              id: record.user.kosProfile.id,
              name: record.user.kosProfile.name,
              address: record.user.kosProfile.address,
              utilityModel: record.user.kosProfile.utilityModel as
                | "TOKEN_MANDIRI"
                | "MASUK_SEWA",
            }
          : null,
      });

      return reply.send(payload);
    }
  );

  // 7. Selesaikan aktivasi pasca-bayar / pemulihan PIN & masuk otomatis ke PWA
  app.post("/api/auth/activation/complete", async (request, reply) => {
    const body = parseBody(CompleteActivationRequestSchema, request.body, reply);
    if (!body) return;

    const record = await prisma.magicToken.findUnique({
      where: { token: body.token },
      include: {
        user: {
          include: {
            kosProfile: true,
          },
        },
      },
    });

    if (!record) {
      return reply.status(404).send({
        error: "Tautan aktivasi tidak ditemukan. Silakan minta tautan baru.",
      });
    }

    if (record.usedAt) {
      return reply.status(410).send({
        error:
          "Tautan ini sudah pernah digunakan. Silakan masuk dengan Nomor WA dan PIN 6 angka Anda.",
      });
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return reply.status(410).send({
        error: "Tautan masuk sudah kedaluwarsa. Minta tautan baru di halaman Masuk.",
      });
    }

    const user = record.user;
    const needsPin = !user.pinHash || !user.pinSalt || record.purpose === "RECOVERY";
    if (needsPin && !body.pin) {
      return reply.status(400).send({
        error: "Buat PIN 6 angka terlebih dahulu agar Anda mudah masuk sehari-hari.",
        fieldErrors: {
          pin: "PIN 6 angka wajib diisi.",
        },
      });
    }

    const needsKosProfile = user.role === "OWNER" && !user.kosProfile;
    if (needsKosProfile && (!body.kosName || body.kosName.trim().length < 2)) {
      return reply.status(400).send({
        error: "Isi nama kos Anda terlebih dahulu (minimal 2 karakter).",
        fieldErrors: {
          kosName: "Nama kos wajib diisi minimal 2 karakter.",
        },
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.magicToken.update({
        where: { token: record.token },
        data: { usedAt: new Date() },
      });

      if (body.pin) {
        const hashed = hashPin(body.pin);
        await tx.user.update({
          where: { id: user.id },
          data: {
            pinHash: hashed.hash,
            pinSalt: hashed.salt,
          },
        });
      }

      if (user.role === "OWNER") {
        if (!user.kosProfile && body.kosName) {
          await tx.kosProfile.create({
            data: {
              ownerId: user.id,
              name: body.kosName.trim(),
              address: body.kosAddress?.trim() || "",
              utilityModel: body.utilityModel || "TOKEN_MANDIRI",
            },
          });
        } else if (user.kosProfile && body.kosName) {
          await tx.kosProfile.update({
            where: { id: user.kosProfile.id },
            data: {
              name: body.kosName.trim(),
              address: body.kosAddress?.trim() ?? user.kosProfile.address,
              utilityModel: body.utilityModel ?? user.kosProfile.utilityModel,
            },
          });
        }
      }
    });

    const now = await clockService.getNow();
    const authUser = await loadAuthUserById(user.id, now);
    if (!authUser) {
      return reply.status(500).send({
        error: "Akun aktif tetapi sesi gagal dibuat. Silakan masuk melalui halaman Masuk.",
      });
    }

    setSessionCookie(reply, authUser.id, authUser.role);

    const payload = AuthSessionResponseSchema.parse({
      authenticated: true,
      demoMode: isDemoMode(),
      serverDateIso: now.toISOString(),
      user: authUser,
    });
    return reply.send(payload);
  });

  // 8. Simulasi pembayaran lunas dari LandingPage (khusus DEMO_MODE=true untuk uji alur Opsi 1)
  app.post("/api/auth/simulate-landing-payment", async (request, reply) => {
    if (!isDemoMode()) {
      return reply.status(404).send({
        error: "Fitur simulasi tidak aktif pada mode produksi.",
      });
    }

    const body = parseBody(SimulateLandingPaymentRequestSchema, request.body, reply);
    if (!body) return;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ whatsapp: body.whatsapp }, { email: body.email }],
      },
    });

    if (existing) {
      return reply.status(409).send({
        error:
          "Nomor WhatsApp atau email tersebut sudah terdaftar. Silakan masuk atau gunakan nomor/email lain untuk simulasi.",
      });
    }

    const now = await clockService.getNow();
    const planSpec = SUBSCRIPTION_PLANS[body.plan];
    const activeUntil = addDays(now, planSpec.durationDays);
    const token = generateMagicToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 jam

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          role: "OWNER",
          name: body.name,
          whatsapp: body.whatsapp,
          email: body.email,
          pinHash: null,
          pinSalt: null,
          plan: body.plan,
          activeUntil,
        },
      });

      await tx.subscriptionOrder.create({
        data: {
          userId: user.id,
          plan: body.plan,
          amount: planSpec.priceRupiah,
          status: "PAID",
          provider: "SIMULATION",
          externalRef: `SIM-LP-${Date.now()}`,
          paidAt: now,
        },
      });

      await tx.magicToken.create({
        data: {
          token,
          userId: user.id,
          purpose: "ACTIVATION",
          expiresAt,
        },
      });

      return user;
    });

    const actionPath = `/aktivasi?token=${encodeURIComponent(token)}`;
    const actionUrl = `${getAppBaseUrl()}${actionPath}`;

    await emailAdapter.sendMagicLinkEmail({
      to: createdUser.email,
      recipientName: createdUser.name,
      whatsapp: formatWhatsappLocal(createdUser.whatsapp),
      purpose: "ACTIVATION",
      actionUrl,
      planLabel: planSpec.label,
    });

    return reply.status(201).send({
      ok: true,
      message:
        "Pembayaran simulasi diterima. Tautan aktivasi akun telah dikirim ke email simulasi.",
      user: {
        id: createdUser.id,
        name: createdUser.name,
        whatsapp: createdUser.whatsapp,
        email: createdUser.email,
        plan: createdUser.plan,
        activeUntilIso: createdUser.activeUntil.toISOString(),
      },
      token,
      actionPath,
      actionUrl,
    });
  });

  // 9. Lihat daftar email simulasi terakhir (khusus DEMO_MODE=true)
  app.get("/api/auth/dev/simulated-emails", async (_request, reply) => {
    if (!isDemoMode()) {
      return reply.status(404).send({
        error: "Fitur simulasi tidak aktif pada mode produksi.",
      });
    }
    return reply.send({
      emails: emailAdapter.getRecentSimulatedEmails(),
    });
  });

  // 10. Endpoint proteksi peran Admin (pembuktian NFR-02 di M2; panel penuh di M4)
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
}
