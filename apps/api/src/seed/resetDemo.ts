import "dotenv/config";
import { addDays, normalizeWhatsapp } from "@bantukos/shared";
import { prisma } from "../lib/prisma.js";
import { hashPin } from "../lib/pin.js";

interface SeedRoomSpec {
  code: string;
  floorLabel: string;
  monthlyRent: number;
  dueDay: number;
  status: "OCCUPIED" | "VACANT";
  tenantName: string | null;
  tenantWhatsapp: string | null;
}

const SEED_ROOMS: SeedRoomSpec[] = [
  // 3 kamar Jatuh Tempo / Telat (pada tanggal acuan demo tgl 10)
  {
    code: "A-01",
    floorLabel: "Lantai 1",
    monthlyRent: 1100000,
    dueDay: 5,
    status: "OCCUPIED",
    tenantName: "Budi Santoso",
    tenantWhatsapp: "081299990001",
  },
  {
    code: "A-02",
    floorLabel: "Lantai 1",
    monthlyRent: 1150000,
    dueDay: 8,
    status: "OCCUPIED",
    tenantName: "Andi Pratama",
    tenantWhatsapp: "081299990002",
  },
  {
    code: "B-01",
    floorLabel: "Lantai 2",
    monthlyRent: 1100000,
    dueDay: 10,
    status: "OCCUPIED",
    tenantName: "Sari Rahma",
    tenantWhatsapp: "081299990003",
  },
  // 3 kamar Segera Jatuh Tempo (H-1..H-3 pada tgl 10)
  {
    code: "A-03",
    floorLabel: "Lantai 1",
    monthlyRent: 1050000,
    dueDay: 11,
    status: "OCCUPIED",
    tenantName: "Dewi Lestari",
    tenantWhatsapp: "081299990004",
  },
  {
    code: "B-02",
    floorLabel: "Lantai 2",
    monthlyRent: 1200000,
    dueDay: 12,
    status: "OCCUPIED",
    tenantName: "Rizky Fauzan",
    tenantWhatsapp: "081299990005",
  },
  {
    code: "B-03",
    floorLabel: "Lantai 2",
    monthlyRent: 1200000,
    dueDay: 13,
    status: "OCCUPIED",
    tenantName: "Sari Wulandari",
    tenantWhatsapp: "081299990006",
  },
  // 4 kamar Belum Jatuh Tempo (Terjadwal)
  {
    code: "A-04",
    floorLabel: "Lantai 1",
    monthlyRent: 1050000,
    dueDay: 18,
    status: "OCCUPIED",
    tenantName: "Hendra Wijaya",
    tenantWhatsapp: "081299990007",
  },
  {
    code: "A-05",
    floorLabel: "Lantai 1",
    monthlyRent: 1100000,
    dueDay: 20,
    status: "OCCUPIED",
    tenantName: "Nadia Putri",
    tenantWhatsapp: "081299990008",
  },
  {
    code: "B-04",
    floorLabel: "Lantai 2",
    monthlyRent: 1200000,
    dueDay: 24,
    status: "OCCUPIED",
    tenantName: "Fajar Nugroho",
    tenantWhatsapp: "081299990009",
  },
  {
    code: "B-05",
    floorLabel: "Lantai 2",
    monthlyRent: 1250000,
    dueDay: 26,
    status: "OCCUPIED",
    tenantName: "Tania Kusuma",
    tenantWhatsapp: "081299990010",
  },
  // 2 kamar Kosong
  {
    code: "A-06",
    floorLabel: "Lantai 1",
    monthlyRent: 1050000,
    dueDay: 1,
    status: "VACANT",
    tenantName: null,
    tenantWhatsapp: null,
  },
  {
    code: "B-06",
    floorLabel: "Lantai 2",
    monthlyRent: 1250000,
    dueDay: 1,
    status: "VACANT",
    tenantName: null,
    tenantWhatsapp: null,
  },
];

export async function resetDemoDatabase(): Promise<{
  roomsCount: number;
  paymentsCount: number;
  ledgerCount: number;
  demoDateIso: string;
}> {
  const realNow = new Date();
  // Arahkan tanggal demo awal ke tanggal 10 bulan berjalan agar 3 merah + 3 kuning + 4 terjadwal + 2 kosong langsung terlihat
  const offsetToTenth = 10 - realNow.getDate();
  const demoDate = addDays(realNow, offsetToTenth);
  const ownerPin = hashPin("123456");
  const adminPin = hashPin("123456");

  await prisma.$transaction(async (tx) => {
    await tx.cashLedgerEntry.deleteMany();
    await tx.rentPayment.deleteMany();
    await tx.tenantHistory.deleteMany();
    await tx.room.deleteMany();
    await tx.kosBonusDocument.deleteMany();
    await tx.kosProfile.deleteMany();
    await tx.magicToken.deleteMany();
    await tx.subscriptionOrder.deleteMany();
    await tx.user.deleteMany();

    await tx.systemClockState.upsert({
      where: { id: 1 },
      update: { offsetDays: offsetToTenth },
      create: { id: 1, offsetDays: offsetToTenth },
    });

    const owner = await tx.user.create({
      data: {
        role: "OWNER",
        name: "Ibu Ratna",
        whatsapp: normalizeWhatsapp("081234567890"),
        email: "ratna@kosmelati.demo",
        pinHash: ownerPin.hash,
        pinSalt: ownerPin.salt,
        plan: "annual",
        activeUntil: addDays(demoDate, 180),
      },
    });

    await tx.user.create({
      data: {
        role: "ADMIN",
        name: "Admin BantuKos",
        whatsapp: normalizeWhatsapp("081100009999"),
        email: "admin@bantukos.demo",
        pinHash: adminPin.hash,
        pinSalt: adminPin.salt,
        plan: "annual",
        activeUntil: addDays(demoDate, 365),
      },
    });

    const kos = await tx.kosProfile.create({
      data: {
        ownerId: owner.id,
        name: "Kos Melati Jaya",
        address: "Jl. Melati No. 14, Sleman, Yogyakarta",
        utilityModel: "TOKEN_MANDIRI",
      },
    });

    for (const room of SEED_ROOMS) {
      await tx.room.create({
        data: {
          kosId: kos.id,
          code: room.code,
          floorLabel: room.floorLabel,
          monthlyRent: room.monthlyRent,
          dueDay: room.dueDay,
          status: room.status,
          activeTenantName: room.tenantName,
          activeTenantWhatsapp: room.tenantWhatsapp
            ? normalizeWhatsapp(room.tenantWhatsapp)
            : null,
          moveInDate: room.status === "OCCUPIED" ? addDays(demoDate, -90) : null,
        },
      });
    }
  });

  const [roomsCount, paymentsCount, ledgerCount] = await Promise.all([
    prisma.room.count(),
    prisma.rentPayment.count(),
    prisma.cashLedgerEntry.count(),
  ]);

  const localDateLabel = `${demoDate.getFullYear()}-${String(demoDate.getMonth() + 1).padStart(2, "0")}-${String(demoDate.getDate()).padStart(2, "0")}`;

  return {
    roomsCount,
    paymentsCount,
    ledgerCount,
    demoDateIso: localDateLabel,
  };
}

// Jalankan langsung bila dipanggil lewat CLI (`npm run demo:reset`)
const isDirectRun = process.argv[1]?.includes("resetDemo");
if (isDirectRun) {
  const start = Date.now();
  resetDemoDatabase()
    .then((result) => {
      const elapsedMs = Date.now() - start;
      console.log(
        `[BantuKos] Reset demo selesai dalam ${elapsedMs}ms: ${result.roomsCount} kamar, ${result.paymentsCount} pembayaran, ${result.ledgerCount} catatan kas (tanggal acuan: ${result.demoDateIso.slice(0, 10)}).`
      );
    })
    .catch((err) => {
      console.error("[BantuKos] Gagal menjalankan reset demo:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
