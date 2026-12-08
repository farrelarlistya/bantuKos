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
  console.log("[verify-m3] Menyiapkan database demo bersih...");
  await resetDemoDatabase();

  const app = await buildServer();

  try {
    // Login Ibu Ratna (OWNER)
    const loginRes = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(loginRes.statusCode, 200);
    const ratnaCookie = extractSessionCookie(loginRes.headers["set-cookie"]);

    // 1. FR-06: Pastikan kondisi awal Beranda tgl 10 (3 jatuh tempo, 3 segera, 0 lunas, Rp0 kas)
    const berandaInit = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(berandaInit.statusCode, 200);
    const initJson = berandaInit.json<{
      billingPeriod: string;
      summary: {
        overdueCount: number;
        dueSoonCount: number;
        paidCount: number;
        netCashThisMonth: number;
      };
      priorityRooms: Array<{ id: string; code: string; monthlyRent: number; dueStatus: string }>;
      otherRooms: Array<{ id: string; code: string; occupancyStatus: string }>;
    }>();
    assert.equal(initJson.summary.overdueCount, 3);
    assert.equal(initJson.summary.dueSoonCount, 3);
    assert.equal(initJson.summary.paidCount, 0);
    assert.equal(initJson.summary.netCashThisMonth, 0);

    const roomA02 = initJson.priorityRooms.find((r) => r.code === "A-02")!;
    const roomA01 = initJson.priorityRooms.find((r) => r.code === "A-01")!;
    const roomVacant = initJson.otherRooms.find((r) => r.occupancyStatus === "VACANT")!;
    assert.ok(roomA02 && roomA01 && roomVacant);
    console.log("✓ [FR-06] Status jatuh tempo awal (3 merah, 3 kuning, 0 lunas, Rp0) terverifikasi");

    // 2. FR-08: Kamar kosong tidak boleh dicatat lunas
    const payVacantRes = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomVacant.id}/pay`,
      headers: { cookie: ratnaCookie },
      payload: {},
    });
    assert.equal(payVacantRes.statusCode, 400);

    // 3. FR-08: Catat lunas normal Kamar A-02 (Andi Pratama — Rp1.150.000)
    const payA02Res = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA02.id}/pay`,
      headers: { cookie: ratnaCookie },
      payload: {},
    });
    assert.equal(payA02Res.statusCode, 201, `Catat lunas A-02 gagal: ${payA02Res.body}`);
    const payA02Body = payA02Res.json<{
      ok: boolean;
      receipt: {
        receiptCode: string;
        amount: number;
        status: string;
        roomCode: string;
        tenantName: string;
      };
    }>();
    assert.equal(payA02Body.ok, true);
    assert.match(payA02Body.receipt.receiptCode, /^BK-\d{4}-001$/);
    assert.equal(payA02Body.receipt.amount, 1150000);
    assert.equal(payA02Body.receipt.status, "PAID");
    assert.equal(payA02Body.receipt.roomCode, "A-02");
    assert.equal(payA02Body.receipt.tenantName, "Andi Pratama");

    const receiptCode1 = payA02Body.receipt.receiptCode;

    // Cek Beranda setelah A-02 lunas
    const berandaAfterA02 = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: ratnaCookie },
    });
    const afterA02Json = berandaAfterA02.json<{
      summary: {
        overdueCount: number;
        paidCount: number;
        rentIncome: number;
        netCashThisMonth: number;
      };
    }>();
    assert.equal(afterA02Json.summary.overdueCount, 2);
    assert.equal(afterA02Json.summary.paidCount, 1);
    assert.equal(afterA02Json.summary.rentIncome, 1150000);
    assert.equal(afterA02Json.summary.netCashThisMonth, 1150000);
    console.log(`✓ [FR-08] Catat bayar lunas Kamar A-02 berhasil (${receiptCode1}, Rp1.150.000)`);

    // 4. FR-08 & NFR-01: Uji konkurensi anti bayar ganda (3 permintaan paralel untuk A-01)
    const concurrentResults = await Promise.all([
      app.inject({
        method: "POST",
        url: `/api/rooms/${roomA01.id}/pay`,
        headers: { cookie: ratnaCookie },
        payload: {},
      }),
      app.inject({
        method: "POST",
        url: `/api/rooms/${roomA01.id}/pay`,
        headers: { cookie: ratnaCookie },
        payload: {},
      }),
      app.inject({
        method: "POST",
        url: `/api/rooms/${roomA01.id}/pay`,
        headers: { cookie: ratnaCookie },
        payload: {},
      }),
    ]);

    const createdCount = concurrentResults.filter((r) => r.statusCode === 201).length;
    const conflictCount = concurrentResults.filter((r) => r.statusCode === 409).length;
    assert.equal(
      createdCount,
      1,
      `Harus tepat 1 pembayaran lulus, didapat ${createdCount}: ${concurrentResults.map((r) => r.statusCode).join(",")}`
    );
    assert.equal(
      conflictCount,
      2,
      `Sisa permintaan ganda harus ditolak 409, didapat ${concurrentResults.map((r) => r.statusCode).join(",")}`
    );

    const a01PaymentsInDb = await prisma.rentPayment.count({
      where: {
        roomId: roomA01.id,
        billingPeriod: initJson.billingPeriod,
        status: "PAID",
      },
    });
    assert.equal(a01PaymentsInDb, 1);
    console.log("✓ [FR-08/NFR-01] Uji konkurensi anti bayar ganda (3 paralel → 1 sukses, 2 ditolak 409) lulus");

    // 5. FR-09 & NFR-05: Kuitansi PDF server-side (PDFKit) < 100 KB dan < 1 detik
    const pdfStart = Date.now();
    const ownerPdfRes = await app.inject({
      method: "GET",
      url: `/api/receipts/${receiptCode1}/pdf`,
      headers: { cookie: ratnaCookie },
    });
    const pdfElapsedMs = Date.now() - pdfStart;
    assert.equal(ownerPdfRes.statusCode, 200);
    assert.equal(ownerPdfRes.headers["content-type"], "application/pdf");
    const ownerPdfBuffer = ownerPdfRes.rawPayload;
    assert.equal(ownerPdfBuffer.subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(
      ownerPdfBuffer.length > 1000 && ownerPdfBuffer.length < 100 * 1024,
      `Ukuran PDF di luar batas aman: ${ownerPdfBuffer.length} bytes`
    );
    assert.ok(pdfElapsedMs < 1000, `Pembuatan PDF terlalu lambat: ${pdfElapsedMs}ms`);
    console.log(
      `✓ [FR-09/NFR-05] Endpoint PDF pemilik valid (${(ownerPdfBuffer.length / 1024).toFixed(1)} KB, ${pdfElapsedMs}ms)`
    );

    // 6. FR-10: Halaman & PDF kuitansi publik tanpa login + kode acak 404 ramah
    const publicDetailRes = await app.inject({
      method: "GET",
      url: `/api/public/receipts/${receiptCode1}`,
    });
    assert.equal(publicDetailRes.statusCode, 200);
    const publicDetail = publicDetailRes.json<Record<string, unknown>>();
    assert.equal(publicDetail.receiptCode, receiptCode1);
    assert.equal(publicDetail.status, "PAID");
    assert.equal(publicDetail.amount, 1150000);
    assert.equal(publicDetail.kosName, "Kos Melati Jaya");
    // Pastikan nomor WA tidak bocor ke publik
    assert.equal("tenantWhatsapp" in publicDetail, false);

    const publicPdfRes = await app.inject({
      method: "GET",
      url: `/api/public/receipts/${receiptCode1}/pdf`,
    });
    assert.equal(publicPdfRes.statusCode, 200);
    assert.equal(publicPdfRes.headers["content-type"], "application/pdf");
    assert.equal(publicPdfRes.rawPayload.subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(publicPdfRes.rawPayload.length < 100 * 1024);

    const notFoundPublic = await app.inject({
      method: "GET",
      url: "/api/public/receipts/BK-9999-999",
    });
    assert.equal(notFoundPublic.statusCode, 404);
    assert.match(notFoundPublic.json<{ error: string }>().error, /tidak ditemukan/i);
    console.log("✓ [FR-10] Endpoint kuitansi publik & PDF tanpa login + 404 ramah lulus");

    // 7. FR-11: Buku Kas Kos & Catat Pengeluaran + Untung Bersih Akurat
    const expenseRes = await app.inject({
      method: "POST",
      url: "/api/cash/expenses",
      headers: { cookie: ratnaCookie },
      payload: {
        category: "SERVIS_PERBAIKAN",
        amount: 150000,
        description: "Servis keran kamar mandi lantai 1",
      },
    });
    assert.equal(expenseRes.statusCode, 201, `Catat pengeluaran gagal: ${expenseRes.body}`);

    const cashRes = await app.inject({
      method: "GET",
      url: `/api/cash?period=${initJson.billingPeriod}`,
      headers: { cookie: ratnaCookie },
    });
    assert.equal(cashRes.statusCode, 200);
    const cashJson = cashRes.json<{
      summary: {
        rentIncome: number;
        totalExpense: number;
        netProfit: number;
      };
      entries: Array<{
        type: string;
        direction: string;
        amount: number;
        relatedReceiptCode: string | null;
      }>;
    }>();

    // Total sewa masuk = A-02 (1.150.000) + A-01 (1.100.000) = 2.250.000
    assert.equal(cashJson.summary.rentIncome, 2250000);
    assert.equal(cashJson.summary.totalExpense, 150000);
    assert.equal(cashJson.summary.netProfit, 2100000);
    assert.equal(cashJson.entries.length, 3);
    console.log("✓ [FR-11] Buku Kas Kos & catat pengeluaran (Untung Bersih Rp2.100.000) lulus");

    // 8. NFR-02: Isolasi kuitansi & kas antar akun pemilik
    const simOther = await app.inject({
      method: "POST",
      url: "/api/auth/simulate-landing-payment",
      payload: {
        name: "Pak Hendro",
        whatsapp: "081399998888",
        email: "hendro@koslain.demo",
        plan: "monthly",
      },
    });
    const simToken = simOther.json<{ token: string }>().token;
    const actOther = await app.inject({
      method: "POST",
      url: "/api/auth/activation/complete",
      payload: {
        token: simToken,
        pin: "654321",
        kosName: "Kos Lain",
        kosAddress: "Jl. Lain No. 1",
        utilityModel: "TOKEN_MANDIRI",
      },
    });
    const otherCookie = extractSessionCookie(actOther.headers["set-cookie"]);

    const crossReceipt = await app.inject({
      method: "GET",
      url: `/api/receipts/${receiptCode1}`,
      headers: { cookie: otherCookie },
    });
    assert.equal(crossReceipt.statusCode, 404);

    const crossCash = await app.inject({
      method: "GET",
      url: `/api/cash?period=${initJson.billingPeriod}`,
      headers: { cookie: otherCookie },
    });
    assert.equal(crossCash.statusCode, 200);
    assert.equal(crossCash.json<{ entries: unknown[] }>().entries.length, 0);
    console.log("✓ [NFR-02] Isolasi kuitansi & buku kas antar pemilik kos lulus");

    console.log("\n[verify-m3] SEMUA PENGUJIAN INTEGRASI M3 LULUS 100%!");
  } finally {
    await app.close();
    await resetDemoDatabase();
    await prisma.$disconnect();
    console.log("[verify-m3] Database demo dikembalikan ke kondisi bersih (12 kamar, 0 transaksi).");
  }
}

run().catch((err) => {
  console.error("[verify-m3] GAGAL:", err);
  process.exit(1);
});
