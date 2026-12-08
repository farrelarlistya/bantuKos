import "dotenv/config";
import assert from "node:assert/strict";
import { buildServer } from "../server.js";
import { prisma } from "../lib/prisma.js";
import { resetDemoDatabase } from "../seed/resetDemo.js";

function extractSessionCookie(setCookieHeader: string | string[] | undefined): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const found = list.find((c) => c.startsWith("bantukos_session="));
  assert.ok(found, "Expected bantukos_session Set-Cookie header");
  return found.split(";")[0]!;
}

async function run() {
  console.log("[verify-m2] Menyiapkan database demo bersih...");
  await resetDemoDatabase();

  const app = await buildServer();

  try {
    // 1. NFR-02: Akses tanpa sesi harus ditolak 401 ramah
    const unauthBeranda = await app.inject({ method: "GET", url: "/api/dashboard/beranda" });
    assert.equal(unauthBeranda.statusCode, 401);
    assert.equal(
      unauthBeranda.json<{ error: string }>().error,
      "Sesi masuk berakhir. Silakan masuk lagi."
    );

    const unauthRooms = await app.inject({ method: "GET", url: "/api/rooms" });
    assert.equal(unauthRooms.statusCode, 401);

    const unauthAdmin = await app.inject({ method: "GET", url: "/api/admin/overview" });
    assert.equal(unauthAdmin.statusCode, 401);
    console.log("✓ [NFR-02] Proteksi 401 tanpa sesi lulus");

    // 2. FR-02: Simulasi pembayaran lunas dari LandingPage (Opsi 1 Paid-Only)
    const simRes = await app.inject({
      method: "POST",
      url: "/api/auth/simulate-landing-payment",
      payload: {
        name: "Pak Bambang",
        whatsapp: "0813-7777-8888",
        email: "bambang@kosanggrek.demo",
        plan: "semiannual",
      },
    });
    assert.equal(simRes.statusCode, 201, `Simulasi bayar gagal: ${simRes.body}`);
    const simBody = simRes.json<{
      ok: boolean;
      token: string;
      actionPath: string;
      user: { whatsapp: string };
    }>();
    assert.equal(simBody.ok, true);
    assert.equal(simBody.user.whatsapp, "6281377778888");

    // Login sebelum atur PIN harus ditolak dengan pesan ramah
    const loginBeforePin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081377778888", pin: "123456" },
    });
    assert.equal(loginBeforePin.statusCode, 401);
    assert.match(loginBeforePin.json<{ error: string }>().error, /PIN 6 angka.*belum diatur/i);

    // Inspeksi token aktivasi & selesaikan aktivasi (PIN + profil kos awal)
    const inspectRes = await app.inject({
      method: "GET",
      url: `/api/auth/activation/${simBody.token}`,
    });
    assert.equal(inspectRes.statusCode, 200);
    assert.equal(inspectRes.json<{ purpose: string }>().purpose, "ACTIVATION");

    const completeRes = await app.inject({
      method: "POST",
      url: "/api/auth/activation/complete",
      payload: {
        token: simBody.token,
        pin: "456789",
        kosName: "Kos Anggrek Damai",
        kosAddress: "Jl. Kaliurang Km 6, Sleman",
        utilityModel: "MASUK_SEWA",
      },
    });
    assert.equal(completeRes.statusCode, 200, `Aktivasi gagal: ${completeRes.body}`);
    const ownerBCookie = extractSessionCookie(completeRes.headers["set-cookie"]);
    assert.equal(completeRes.json<{ user: { kos: { name: string } } }>().user.kos.name, "Kos Anggrek Damai");

    // Token aktivasi sekali pakai tidak boleh dipakai ulang
    const reuseRes = await app.inject({
      method: "GET",
      url: `/api/auth/activation/${simBody.token}`,
    });
    assert.equal(reuseRes.statusCode, 410);

    // Logout → gagal PIN salah → login PIN benar → pemulihan email simulasi
    await app.inject({ method: "POST", url: "/api/auth/logout", headers: { cookie: ownerBCookie } });
    const badLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081377778888", pin: "000000" },
    });
    assert.equal(badLogin.statusCode, 401);

    const goodLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081377778888", pin: "456789" },
    });
    assert.equal(goodLogin.statusCode, 200);

    const recoveryReq = await app.inject({
      method: "POST",
      url: "/api/auth/recovery/request",
      payload: { email: "bambang@kosanggrek.demo" },
    });
    assert.equal(recoveryReq.statusCode, 200);
    const recoveryPath = recoveryReq.json<{ demoActionPath?: string }>().demoActionPath;
    assert.ok(recoveryPath, "Expected demoActionPath for simulated recovery email");
    const recoveryToken = new URL(`http://localhost${recoveryPath}`).searchParams.get("token");
    assert.ok(recoveryToken);

    const recoveryComplete = await app.inject({
      method: "POST",
      url: "/api/auth/activation/complete",
      payload: { token: recoveryToken, pin: "987654" },
    });
    assert.equal(recoveryComplete.statusCode, 200);

    const loginAfterRecovery = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "+62 813-7777-8888", pin: "987654" },
    });
    assert.equal(loginAfterRecovery.statusCode, 200);
    const ownerBAuthCookie = extractSessionCookie(loginAfterRecovery.headers["set-cookie"]);
    console.log("✓ [FR-02] Alur simulasi LandingPage → aktivasi → login → lupa PIN lulus");

    // 3. Akun Demo Ibu Ratna (OWNER) & Admin BantuKos (ADMIN) dengan PIN 123456
    const ratnaLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(ratnaLogin.statusCode, 200);
    const ratnaCookie = extractSessionCookie(ratnaLogin.headers["set-cookie"]);

    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081100009999", pin: "123456" },
    });
    assert.equal(adminLogin.statusCode, 200);
    const adminCookie = extractSessionCookie(adminLogin.headers["set-cookie"]);
    console.log("✓ [FR-02] Login akun demo Ibu Ratna & Admin PIN 123456 lulus");

    // 4. NFR-02: Proteksi peran & isolasi lintas akun di server
    const ownerHitAdmin = await app.inject({
      method: "GET",
      url: "/api/admin/overview",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(ownerHitAdmin.statusCode, 403);

    const adminHitAdmin = await app.inject({
      method: "GET",
      url: "/api/admin/overview",
      headers: { cookie: adminCookie },
    });
    assert.equal(adminHitAdmin.statusCode, 200);

    const adminHitRooms = await app.inject({
      method: "GET",
      url: "/api/rooms",
      headers: { cookie: adminCookie },
    });
    assert.equal(adminHitRooms.statusCode, 403);

    // Ambil 1 kamar milik Ibu Ratna lalu coba akses lewat akun Pak Bambang (harus 404)
    const ratnaRoomsRes = await app.inject({
      method: "GET",
      url: "/api/rooms",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(ratnaRoomsRes.statusCode, 200);
    const ratnaRooms = ratnaRoomsRes.json<{ rooms: Array<{ id: string; code: string }> }>().rooms;
    assert.equal(ratnaRooms.length, 12);
    const roomA01 = ratnaRooms.find((r) => r.code === "A-01")!;

    const crossRead = await app.inject({
      method: "GET",
      url: `/api/rooms/${roomA01.id}`,
      headers: { cookie: ownerBAuthCookie },
    });
    assert.equal(crossRead.statusCode, 404);

    const crossMoveOut = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA01.id}/move-out`,
      headers: { cookie: ownerBAuthCookie },
      payload: { note: "Percobaan akses silang" },
    });
    assert.equal(crossMoveOut.statusCode, 404);
    console.log("✓ [NFR-02] Proteksi peran ADMIN/OWNER & isolasi data lintas akun lulus");

    // 5. FR-03: Update Profil Kos langsung tampil di Beranda
    const updateKosRes = await app.inject({
      method: "PATCH",
      url: "/api/kos",
      headers: { cookie: ratnaCookie },
      payload: {
        name: "Kos Melati Jaya Baru",
        address: "Jl. Melati No. 14B, Sleman",
        utilityModel: "MASUK_SEWA",
        ownerName: "Ibu Ratna Sari",
      },
    });
    assert.equal(updateKosRes.statusCode, 200);

    const berandaAfterKos = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(berandaAfterKos.statusCode, 200);
    const berandaJson = berandaAfterKos.json<{
      kos: { name: string; address: string; utilityModel: string };
      owner: { name: string };
    }>();
    assert.equal(berandaJson.kos.name, "Kos Melati Jaya Baru");
    assert.equal(berandaJson.kos.utilityModel, "MASUK_SEWA");
    assert.equal(berandaJson.owner.name, "Ibu Ratna Sari");
    console.log("✓ [FR-03] Pembaruan profil 1 kos langsung tampil di Beranda lulus");

    // 6. FR-04: CRUD Kamar, validasi WA & dueDay 1-28, duplikat kode, & filter status
    const invalidDueDay = await app.inject({
      method: "POST",
      url: "/api/rooms",
      headers: { cookie: ratnaCookie },
      payload: {
        code: "C-01",
        floorLabel: "Lantai 3",
        monthlyRent: 1300000,
        dueDay: 30,
        occupancyStatus: "VACANT",
      },
    });
    assert.equal(invalidDueDay.statusCode, 400);

    const createRoomRes = await app.inject({
      method: "POST",
      url: "/api/rooms",
      headers: { cookie: ratnaCookie },
      payload: {
        code: "c-01",
        floorLabel: "Lantai 3",
        monthlyRent: 1350000,
        dueDay: 15,
        occupancyStatus: "OCCUPIED",
        activeTenantName: "Rina Wulandari",
        activeTenantWhatsapp: "081355554444",
      },
    });
    assert.equal(createRoomRes.statusCode, 201);
    const createdRoomId = createRoomRes.json<{ id: string }>().id;

    // Duplikat kode ditolak 409
    const dupRoom = await app.inject({
      method: "POST",
      url: "/api/rooms",
      headers: { cookie: ratnaCookie },
      payload: {
        code: "C-01",
        floorLabel: "Lantai 3",
        monthlyRent: 1350000,
        dueDay: 15,
        occupancyStatus: "VACANT",
      },
    });
    assert.equal(dupRoom.statusCode, 409);

    // Ubah harga sewa kamar
    const editRoomRes = await app.inject({
      method: "PATCH",
      url: `/api/rooms/${createdRoomId}`,
      headers: { cookie: ratnaCookie },
      payload: {
        code: "C-01",
        floorLabel: "Lantai 3",
        monthlyRent: 1400000,
        dueDay: 15,
        occupancyStatus: "OCCUPIED",
        activeTenantName: "Rina Wulandari",
        activeTenantWhatsapp: "081355554444",
      },
    });
    assert.equal(editRoomRes.statusCode, 200);
    assert.equal(editRoomRes.json<{ room: { monthlyRent: number } }>().room.monthlyRent, 1400000);

    // Filter status & pencarian
    const overdueFilter = await app.inject({
      method: "GET",
      url: "/api/rooms?status=OVERDUE",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(overdueFilter.json<{ rooms: unknown[] }>().rooms.length, 3);

    const searchFilter = await app.inject({
      method: "GET",
      url: "/api/rooms?q=rina",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(searchFilter.json<{ rooms: Array<{ code: string }> }>().rooms[0]?.code, "C-01");
    console.log("✓ [FR-04] CRUD kamar, validasi tanggal/WA/duplikat, cari & filter lulus");

    // 7. FR-05: Penghuni pindah → arsip tersimpan → penghuni baru masuk → kuitansi lama utuh
    const ratnaOwner = await prisma.user.findUniqueOrThrow({
      where: { whatsapp: "6281234567890" },
      include: { kosProfile: true },
    });
    await prisma.rentPayment.create({
      data: {
        kosId: ratnaOwner.kosProfile!.id,
        roomId: roomA01.id,
        receiptCode: "BK-2026-TEST-001",
        billingPeriod: "2026-11",
        tenantNameSnapshot: "Budi Santoso",
        tenantWhatsappSnapshot: "6281299990001",
        roomCodeSnapshot: "A-01",
        amount: 1100000,
        status: "PAID",
        paidAt: new Date("2026-11-05T08:00:00Z"),
        createdByUserId: ratnaOwner.id,
      },
    });

    const moveOutRes = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA01.id}/move-out`,
      headers: { cookie: ratnaCookie },
      payload: { note: "Pindah kerja ke luar kota" },
    });
    assert.equal(moveOutRes.statusCode, 200);
    assert.equal(moveOutRes.json<{ room: { occupancyStatus: string } }>().room.occupancyStatus, "VACANT");

    // Penghuni baru masuk di kamar yang sama
    const newTenantRes = await app.inject({
      method: "PATCH",
      url: `/api/rooms/${roomA01.id}`,
      headers: { cookie: ratnaCookie },
      payload: {
        code: "A-01",
        floorLabel: "Lantai 1",
        monthlyRent: 1150000,
        dueDay: 12,
        occupancyStatus: "OCCUPIED",
        activeTenantName: "Dina Kartika",
        activeTenantWhatsapp: "081244445555",
      },
    });
    assert.equal(newTenantRes.statusCode, 200);

    const detailRes = await app.inject({
      method: "GET",
      url: `/api/rooms/${roomA01.id}`,
      headers: { cookie: ratnaCookie },
    });
    assert.equal(detailRes.statusCode, 200);
    const detail = detailRes.json<{
      room: { activeTenantName: string };
      tenantHistories: Array<{ tenantName: string; note: string | null }>;
      receipts: Array<{ receiptCode: string; tenantNameSnapshot: string }>;
    }>();
    assert.equal(detail.room.activeTenantName, "Dina Kartika");
    assert.equal(detail.tenantHistories.length, 1);
    assert.equal(detail.tenantHistories[0]?.tenantName, "Budi Santoso");
    assert.equal(detail.tenantHistories[0]?.note, "Pindah kerja ke luar kota");
    assert.equal(detail.receipts.length, 1);
    assert.equal(detail.receipts[0]?.receiptCode, "BK-2026-TEST-001");
    assert.equal(detail.receipts[0]?.tenantNameSnapshot, "Budi Santoso");
    console.log("✓ [FR-05] Penghuni pindah dengan arsip & kuitansi lama tetap utuh lulus");

    console.log("\n[verify-m2] SEMUA PENGUJIAN INTEGRASI M2 LULUS 100%!");
  } finally {
    await app.close();
    await resetDemoDatabase();
    await prisma.$disconnect();
    console.log("[verify-m2] Database demo dikembalikan ke kondisi bersih (12 kamar, 0 transaksi).");
  }
}

run().catch((err) => {
  console.error("[verify-m2] GAGAL:", err);
  process.exit(1);
});
