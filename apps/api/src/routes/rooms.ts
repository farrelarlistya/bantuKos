import type { FastifyInstance } from "fastify";
import {
  calculateRoomDueStatus,
  formatMonthYearId,
  getBillingPeriod,
  MoveOutTenantRequestSchema,
  RoomDetailResponseSchema,
  RoomListResponseSchema,
  RoomMutationInputSchema,
  sortRoomsByPriority,
  type DashboardRoomItem,
  type RoomDueStatus,
  type RoomOccupancyStatus,
} from "@bantukos/shared";
import { requireOwnerWithKos } from "../lib/authGuard.js";
import { prisma } from "../lib/prisma.js";
import { parseBody } from "../lib/validation.js";

function mapRoomToDashboardItem(
  room: {
    id: string;
    code: string;
    floorLabel: string;
    monthlyRent: number;
    dueDay: number;
    status: string;
    activeTenantName: string | null;
    activeTenantWhatsapp: string | null;
  },
  receiptCode: string | null,
  now: Date
): DashboardRoomItem {
  const occupancyStatus = room.status as RoomOccupancyStatus;
  const due = calculateRoomDueStatus({
    occupancyStatus,
    dueDay: room.dueDay,
    isPaidForPeriod: receiptCode !== null,
    now,
  });

  return {
    id: room.id,
    code: room.code,
    floorLabel: room.floorLabel,
    monthlyRent: room.monthlyRent,
    dueDay: room.dueDay,
    occupancyStatus,
    activeTenantName: room.activeTenantName,
    activeTenantWhatsapp: room.activeTenantWhatsapp,
    dueStatus: due.status,
    dueLabel: due.label,
    dueDetailText: due.detailText,
    dueDaysDiff: due.daysDiff,
    duePriorityRank: due.priorityRank,
    receiptCodeForPeriod: receiptCode,
  };
}

export async function registerRoomRoutes(app: FastifyInstance): Promise<void> {
  // 1. Daftar kamar dengan pencarian & saringan status (FR-04)
  app.get<{ Querystring: { q?: string; status?: string } }>(
    "/api/rooms",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply);
      if (!ctx || !ctx.user.kos) return;

      const now = ctx.serverNow;
      const billingPeriod = getBillingPeriod(now);

      const [rooms, paidPayments] = await Promise.all([
        prisma.room.findMany({
          where: { kosId: ctx.kosId },
          orderBy: { code: "asc" },
        }),
        prisma.rentPayment.findMany({
          where: {
            kosId: ctx.kosId,
            billingPeriod,
            status: "PAID",
          },
        }),
      ]);

      const paidByRoomId = new Map<string, string>();
      for (const payment of paidPayments) {
        paidByRoomId.set(payment.roomId, payment.receiptCode);
      }

      let computed = rooms.map((room) =>
        mapRoomToDashboardItem(room, paidByRoomId.get(room.id) ?? null, now)
      );

      const query = request.query.q?.trim().toLowerCase();
      if (query) {
        computed = computed.filter((room) => {
          const haystack = [
            room.code,
            room.floorLabel,
            room.activeTenantName ?? "kosong",
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(query);
        });
      }

      const statusFilter = request.query.status?.trim().toUpperCase();
      if (statusFilter && statusFilter !== "ALL") {
        computed = computed.filter(
          (room) => room.dueStatus === (statusFilter as RoomDueStatus)
        );
      }

      const sorted = sortRoomsByPriority(computed);

      const payload = RoomListResponseSchema.parse({
        demoMode: process.env.DEMO_MODE !== "false",
        serverDateIso: now.toISOString(),
        billingPeriod,
        monthLabel: formatMonthYearId(billingPeriod),
        kosName: ctx.user.kos.name,
        isReadOnly: ctx.user.isReadOnly,
        rooms: sorted,
      });

      return reply.send(payload);
    }
  );

  // 2. Tambah kamar baru (FR-04)
  app.post("/api/rooms", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply, {
      requireWriteAccess: true,
    });
    if (!ctx) return;

    const body = parseBody(RoomMutationInputSchema, request.body, reply);
    if (!body) return;

    const duplicate = await prisma.room.findUnique({
      where: {
        kosId_code: {
          kosId: ctx.kosId,
          code: body.code,
        },
      },
    });

    if (duplicate) {
      return reply.status(409).send({
        error: `Kode kamar ${body.code} sudah dipakai. Gunakan kode kamar lain.`,
        fieldErrors: {
          code: `Kode kamar ${body.code} sudah dipakai.`,
        },
      });
    }

    const created = await prisma.room.create({
      data: {
        kosId: ctx.kosId,
        code: body.code,
        floorLabel: body.floorLabel,
        monthlyRent: body.monthlyRent,
        dueDay: body.dueDay,
        status: body.occupancyStatus,
        activeTenantName: body.activeTenantName,
        activeTenantWhatsapp: body.activeTenantWhatsapp,
        moveInDate: body.occupancyStatus === "OCCUPIED" ? ctx.serverNow : null,
      },
    });

    return reply.status(201).send({
      id: created.id,
      room: mapRoomToDashboardItem(created, null, ctx.serverNow),
    });
  });

  // 3. Detail kamar beserta arsip penghuni & riwayat kuitansi (FR-04 & FR-05)
  app.get<{ Params: { id: string } }>("/api/rooms/:id", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply);
    if (!ctx || !ctx.user.kos) return;

    const room = await prisma.room.findFirst({
      where: {
        id: request.params.id,
        kosId: ctx.kosId,
      },
      include: {
        tenantHistories: {
          orderBy: { moveOutDate: "desc" },
        },
        rentPayments: {
          orderBy: { paidAt: "desc" },
        },
      },
    });

    if (!room) {
      return reply.status(404).send({
        error: "Data kamar tidak ditemukan di kos Anda.",
      });
    }

    const now = ctx.serverNow;
    const billingPeriod = getBillingPeriod(now);
    const paidThisPeriod =
      room.rentPayments.find(
        (p) => p.billingPeriod === billingPeriod && p.status === "PAID"
      )?.receiptCode ?? null;

    const mappedRoom = mapRoomToDashboardItem(room, paidThisPeriod, now);

    const payload = RoomDetailResponseSchema.parse({
      demoMode: process.env.DEMO_MODE !== "false",
      serverDateIso: now.toISOString(),
      billingPeriod,
      monthLabel: formatMonthYearId(billingPeriod),
      isReadOnly: ctx.user.isReadOnly,
      kos: ctx.user.kos,
      room: {
        ...mappedRoom,
        moveInDateIso: room.moveInDate ? room.moveInDate.toISOString() : null,
      },
      tenantHistories: room.tenantHistories.map((h) => ({
        id: h.id,
        roomId: h.roomId,
        tenantName: h.tenantName,
        tenantWhatsapp: h.tenantWhatsapp,
        monthlyRent: h.monthlyRent,
        moveInDateIso: h.moveInDate.toISOString(),
        moveOutDateIso: h.moveOutDate ? h.moveOutDate.toISOString() : null,
        note: h.note,
      })),
      receipts: room.rentPayments.map((p) => ({
        id: p.id,
        receiptCode: p.receiptCode,
        billingPeriod: p.billingPeriod,
        tenantNameSnapshot: p.tenantNameSnapshot,
        amount: p.amount,
        status: p.status as "PAID" | "VOIDED",
        paidAtIso: p.paidAt.toISOString(),
        voidedAtIso: p.voidedAt ? p.voidedAt.toISOString() : null,
        voidReason: p.voidReason,
      })),
    });

    return reply.send(payload);
  });

  // 4. Ubah data kamar / isi penghuni baru (FR-04)
  app.patch<{ Params: { id: string } }>("/api/rooms/:id", async (request, reply) => {
    const ctx = await requireOwnerWithKos(request, reply, {
      requireWriteAccess: true,
    });
    if (!ctx) return;

    const existing = await prisma.room.findFirst({
      where: {
        id: request.params.id,
        kosId: ctx.kosId,
      },
    });

    if (!existing) {
      return reply.status(404).send({
        error: "Data kamar tidak ditemukan di kos Anda.",
      });
    }

    const body = parseBody(RoomMutationInputSchema, request.body, reply);
    if (!body) return;

    if (body.code !== existing.code) {
      const duplicate = await prisma.room.findUnique({
        where: {
          kosId_code: {
            kosId: ctx.kosId,
            code: body.code,
          },
        },
      });
      if (duplicate) {
        return reply.status(409).send({
          error: `Kode kamar ${body.code} sudah dipakai. Gunakan kode kamar lain.`,
          fieldErrors: {
            code: `Kode kamar ${body.code} sudah dipakai.`,
          },
        });
      }
    }

    const now = ctx.serverNow;
    const wasOccupied = existing.status === "OCCUPIED";
    const becomingVacant = wasOccupied && body.occupancyStatus === "VACANT";
    const becomingOccupied = !wasOccupied && body.occupancyStatus === "OCCUPIED";

    const updated = await prisma.$transaction(async (tx) => {
      // Lindungi riwayat bila kamar dikosongkan melalui edit langsung
      if (becomingVacant && existing.activeTenantName) {
        await tx.tenantHistory.create({
          data: {
            roomId: existing.id,
            tenantName: existing.activeTenantName,
            tenantWhatsapp: existing.activeTenantWhatsapp || "",
            monthlyRent: existing.monthlyRent,
            moveInDate: existing.moveInDate ?? existing.createdAt,
            moveOutDate: now,
            note: "Kamar dikosongkan melalui ubah kamar.",
          },
        });
      }

      return tx.room.update({
        where: { id: existing.id },
        data: {
          code: body.code,
          floorLabel: body.floorLabel,
          monthlyRent: body.monthlyRent,
          dueDay: body.dueDay,
          status: body.occupancyStatus,
          activeTenantName: body.activeTenantName,
          activeTenantWhatsapp: body.activeTenantWhatsapp,
          moveInDate: becomingOccupied
            ? now
            : body.occupancyStatus === "VACANT"
              ? null
              : existing.moveInDate,
        },
      });
    });

    const billingPeriod = getBillingPeriod(now);
    const paidPayment = await prisma.rentPayment.findFirst({
      where: {
        roomId: updated.id,
        billingPeriod,
        status: "PAID",
      },
    });

    return reply.send({
      id: updated.id,
      room: mapRoomToDashboardItem(updated, paidPayment?.receiptCode ?? null, now),
    });
  });

  // 5. Penghuni pindah / keluar dengan arsip otomatis (FR-05)
  app.post<{ Params: { id: string } }>(
    "/api/rooms/:id/move-out",
    async (request, reply) => {
      const ctx = await requireOwnerWithKos(request, reply, {
        requireWriteAccess: true,
      });
      if (!ctx) return;

      const body = parseBody(MoveOutTenantRequestSchema, request.body ?? {}, reply);
      if (!body) return;

      const room = await prisma.room.findFirst({
        where: {
          id: request.params.id,
          kosId: ctx.kosId,
        },
      });

      if (!room) {
        return reply.status(404).send({
          error: "Data kamar tidak ditemukan di kos Anda.",
        });
      }

      if (room.status !== "OCCUPIED" || !room.activeTenantName) {
        return reply.status(400).send({
          error: "Kamar ini sudah dalam keadaan kosong.",
        });
      }

      const now = ctx.serverNow;

      const { archived, updatedRoom } = await prisma.$transaction(async (tx) => {
        const archivedRow = await tx.tenantHistory.create({
          data: {
            roomId: room.id,
            tenantName: room.activeTenantName!,
            tenantWhatsapp: room.activeTenantWhatsapp || "",
            monthlyRent: room.monthlyRent,
            moveInDate: room.moveInDate ?? room.createdAt,
            moveOutDate: now,
            note: body.note?.trim() || null,
          },
        });

        const vacantRoom = await tx.room.update({
          where: { id: room.id },
          data: {
            status: "VACANT",
            activeTenantName: null,
            activeTenantWhatsapp: null,
            moveInDate: null,
          },
        });

        return { archived: archivedRow, updatedRoom: vacantRoom };
      });

      return reply.send({
        ok: true,
        message: `${archived.tenantName} dicatat pindah keluar dan disimpan di arsip. Kamar ${updatedRoom.code} kini kosong.`,
        archived: {
          id: archived.id,
          roomId: archived.roomId,
          tenantName: archived.tenantName,
          tenantWhatsapp: archived.tenantWhatsapp,
          monthlyRent: archived.monthlyRent,
          moveInDateIso: archived.moveInDate.toISOString(),
          moveOutDateIso: archived.moveOutDate ? archived.moveOutDate.toISOString() : null,
          note: archived.note,
        },
        room: mapRoomToDashboardItem(updatedRoom, null, now),
      });
    }
  );
}
