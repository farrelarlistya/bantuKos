import type { FastifyInstance, FastifyReply } from "fastify";
import type { z } from "zod";
import {
  BONUS_CATALOG,
  BonusDetailResponseSchema,
  BonusListResponseSchema,
  BonusSlugSchema,
  buildDefaultBonusContent,
  getBonusSchemaBySlug,
  hasBonusAccess,
  type BonusContent,
  type BonusDetailResponse,
  type BonusKosContext,
  type BonusSlug,
  type PlanCode,
} from "@bantukos/shared";
import { requireOwnerWithKos, type AuthenticatedContext } from "../lib/authGuard.js";
import { isBonusesFeatureEnabled } from "../lib/features.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";
import { generateBonusPdfBuffer } from "../services/bonusPdfService.js";

function ensureBonusesFeatureEnabled(reply: FastifyReply): boolean {
  if (!isBonusesFeatureEnabled()) {
    reply.status(404).send({
      error: "Fitur panduan bonus sedang dinonaktifkan sementara.",
    });
    return false;
  }
  return true;
}

function ensureBonusEligible(plan: PlanCode, reply: FastifyReply): boolean {
  if (!hasBonusAccess(plan)) {
    reply.status(403).send({
      error:
        "Fitur 3 Panduan Bonus khusus untuk Paket 6 Bulan dan Paket 1 Tahun. Perpanjang ke paket tersebut di menu Akun untuk membukanya.",
    });
    return false;
  }
  return true;
}

function parseBonusSlug(rawSlug: string, reply: FastifyReply): BonusSlug | null {
  const parsed = BonusSlugSchema.safeParse(rawSlug.trim());
  if (!parsed.success) {
    reply.status(404).send({
      error: "Panduan bonus tidak ditemukan.",
    });
    return null;
  }
  return parsed.data;
}

type OwnerKosContext = AuthenticatedContext & { kosId: string };

function getKosContextFromAuth(ctx: OwnerKosContext): BonusKosContext {
  return {
    kosName: ctx.user.kos!.name,
    kosAddress: ctx.user.kos!.address,
    ownerName: ctx.user.name,
    utilityModel: ctx.user.kos!.utilityModel,
  };
}

async function buildBonusDetail(
  ctx: OwnerKosContext,
  slug: BonusSlug
): Promise<BonusDetailResponse> {
  const catalogItem = BONUS_CATALOG.find((item) => item.slug === slug)!;
  const kosCtx = getKosContextFromAuth(ctx);
  const schema = getBonusSchemaBySlug(slug);

  const saved = await prisma.kosBonusDocument.findUnique({
    where: {
      kosId_slug: {
        kosId: ctx.kosId,
        slug,
      },
    },
  });

  let content: BonusContent = buildDefaultBonusContent(slug, kosCtx);
  let isCustomized = false;
  let updatedAtIso: string | null = null;

  if (saved) {
    try {
      const parsed = schema.safeParse(JSON.parse(saved.contentJson));
      if (parsed.success) {
        content = parsed.data;
        isCustomized = true;
        updatedAtIso = saved.updatedAt.toISOString();
      }
    } catch {
      // Fallback ke isi bawaan bila JSON tersimpan rusak
    }
  }

  return BonusDetailResponseSchema.parse({
    slug,
    title: catalogItem.title,
    shortDescription: catalogItem.shortDescription,
    isCustomized,
    isReadOnly: ctx.user.isReadOnly,
    updatedAtIso,
    kos: {
      name: kosCtx.kosName,
      address: kosCtx.kosAddress,
      ownerName: kosCtx.ownerName,
      utilityModel: kosCtx.utilityModel,
    },
    content,
  });
}

export async function registerBonusRoutes(app: FastifyInstance): Promise<void> {
  // 1. Daftar status & ketersediaan 3 panduan bonus pemilik kos
  app.get("/api/bonuses", async (request, reply) => {
    if (!ensureBonusesFeatureEnabled(reply)) return;
    const ctx = await requireOwnerWithKos(request, reply);
    if (!ctx || !ctx.user.kos) return;

    const eligible = hasBonusAccess(ctx.user.plan);
    const savedDocs = eligible
      ? await prisma.kosBonusDocument.findMany({
          where: { kosId: ctx.kosId },
          select: { slug: true, updatedAt: true },
        })
      : [];

    const savedBySlug = new Map(savedDocs.map((doc) => [doc.slug, doc.updatedAt]));

    const payload = BonusListResponseSchema.parse({
      eligible,
      currentPlan: ctx.user.plan,
      isReadOnly: ctx.user.isReadOnly,
      kosName: ctx.user.kos.name,
      items: BONUS_CATALOG.map((item) => {
        const updatedAt = savedBySlug.get(item.slug);
        return {
          slug: item.slug,
          number: item.number,
          title: item.title,
          shortDescription: item.shortDescription,
          valueLabel: item.valueLabel,
          isCustomized: Boolean(updatedAt),
          updatedAtIso: updatedAt ? updatedAt.toISOString() : null,
        };
      }),
    });

    return reply.send(payload);
  });

  // 2. Ambil isi panduan bonus (tersimpan atau draf bawaan kos)
  app.get<{ Params: { slug: string } }>(
    "/api/bonuses/:slug",
    async (request, reply) => {
      if (!ensureBonusesFeatureEnabled(reply)) return;
      const ctx = await requireOwnerWithKos(request, reply);
      if (!ctx || !ctx.user.kos) return;

      const slug = parseBonusSlug(request.params.slug, reply);
      if (!slug) return;
      if (!ensureBonusEligible(ctx.user.plan, reply)) return;

      const detail = await buildBonusDetail(ctx, slug);
      return reply.send(detail);
    }
  );

  // 3. Simpan penyesuaian isi panduan bonus milik kos
  app.put<{ Params: { slug: string } }>(
    "/api/bonuses/:slug",
    async (request, reply) => {
      if (!ensureBonusesFeatureEnabled(reply)) return;
      const ctx = await requireOwnerWithKos(request, reply, {
        requireWriteAccess: true,
      });
      if (!ctx || !ctx.user.kos) return;

      const slug = parseBonusSlug(request.params.slug, reply);
      if (!slug) return;
      if (!ensureBonusEligible(ctx.user.plan, reply)) return;

      const schema = getBonusSchemaBySlug(slug) as unknown as z.ZodType<BonusContent>;
      const body = parseBody(schema, request.body, reply);
      if (!body) return;

      await prisma.kosBonusDocument.upsert({
        where: {
          kosId_slug: {
            kosId: ctx.kosId!,
            slug,
          },
        },
        create: {
          kosId: ctx.kosId!,
          slug,
          contentJson: JSON.stringify(body),
        },
        update: {
          contentJson: JSON.stringify(body),
        },
      });

      const detail = await buildBonusDetail(ctx, slug);
      return reply.send({
        ok: true,
        message: "Perubahan panduan berhasil disimpan.",
        document: detail,
      });
    }
  );

  // 4. Kembalikan isi panduan bonus ke draf bawaan BantuKos
  app.post<{ Params: { slug: string } }>(
    "/api/bonuses/:slug/reset",
    async (request, reply) => {
      if (!ensureBonusesFeatureEnabled(reply)) return;
      const ctx = await requireOwnerWithKos(request, reply, {
        requireWriteAccess: true,
      });
      if (!ctx || !ctx.user.kos) return;

      const slug = parseBonusSlug(request.params.slug, reply);
      if (!slug) return;
      if (!ensureBonusEligible(ctx.user.plan, reply)) return;

      await prisma.kosBonusDocument.deleteMany({
        where: {
          kosId: ctx.kosId!,
          slug,
        },
      });

      const detail = await buildBonusDetail(ctx, slug);
      return reply.send({
        ok: true,
        message: "Isi panduan dikembalikan ke draf bawaan BantuKos.",
        document: detail,
      });
    }
  );

  // 5. Unduh atau cetak PDF siap pakai dari isi panduan bonus
  app.get<{ Params: { slug: string }; Querystring: { download?: string } }>(
    "/api/bonuses/:slug/pdf",
    async (request, reply) => {
      if (!ensureBonusesFeatureEnabled(reply)) return;
      const ctx = await requireOwnerWithKos(request, reply);
      if (!ctx || !ctx.user.kos) return;

      const slug = parseBonusSlug(request.params.slug, reply);
      if (!slug) return;
      if (!ensureBonusEligible(ctx.user.plan, reply)) return;

      const detail = await buildBonusDetail(ctx, slug);
      const kosCtx = getKosContextFromAuth(ctx);
      const pdfBuffer = await generateBonusPdfBuffer(slug, kosCtx, detail.content);

      const disposition = request.query.download === "1" ? "attachment" : "inline";
      return reply
        .header("Content-Type", "application/pdf")
        .header(
          "Content-Disposition",
          `${disposition}; filename="BantuKos-${slug}.pdf"`
        )
        .header("Cache-Control", "no-store")
        .send(pdfBuffer);
    }
  );
}
