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
  console.log("[verify-m4] Menyiapkan database demo bersih...");
  await resetDemoDatabase();

  const app = await buildServer();

  try {
    // Login Ibu Ratna (OWNER)
    const loginRatna = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(loginRatna.statusCode, 200);
    const ratnaCookie = extractSessionCookie(loginRatna.headers["set-cookie"]);
    const ratnaUser = loginRatna.json<{ user: { id: string } }>().user;

    const berandaInit = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(berandaInit.statusCode, 200);
    const initJson = berandaInit.json<{
      billingPeriod: string;
      summary: { overdueCount: number; dueSoonCount: number };
      priorityRooms: Array<{ id: string; code: string }>;
    }>();
    const roomA02 = initJson.priorityRooms.find((r) => r.code === "A-02")!;
    const roomA01 = initJson.priorityRooms.find((r) => r.code === "A-01")!;
    assert.ok(roomA02 && roomA01);

    // ======================================================
    // 1. FR-12 & NFR-01: Pembatalan Pengeluaran & Pembayaran (Append-Only)
    // ======================================================
    const payA02Res = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA02.id}/pay`,
      headers: { cookie: ratnaCookie },
      payload: {},
    });
    assert.equal(payA02Res.statusCode, 201);
    const receiptCode1 = payA02Res.json<{ receipt: { receiptCode: string } }>().receipt
      .receiptCode;

    const expenseRes = await app.inject({
      method: "POST",
      url: "/api/cash/expenses",
      headers: { cookie: ratnaCookie },
      payload: {
        category: "SERVIS_PERBAIKAN",
        amount: 150000,
        description: "Servis keran salah catat",
      },
    });
    assert.equal(expenseRes.statusCode, 201);
    const expenseEntryId = expenseRes.json<{ entry: { id: string } }>().entry.id;

    // Batalkan pengeluaran
    const voidExpRes = await app.inject({
      method: "POST",
      url: `/api/cash/entries/${expenseEntryId}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Nominal keliru" },
    });
    assert.equal(voidExpRes.statusCode, 201, `Void expense gagal: ${voidExpRes.body}`);
    const reversalExpId = voidExpRes.json<{ reversalEntry: { id: string } }>()
      .reversalEntry.id;

    // Pastikan entri lama tetap ada dan pembatalan ganda ditolak 409
    const doubleVoidExp = await app.inject({
      method: "POST",
      url: `/api/cash/entries/${expenseEntryId}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Coba batal dua kali" },
    });
    assert.equal(doubleVoidExp.statusCode, 409);

    // Pastikan entri koreksi sendiri tidak boleh dibatalkan ulang (400)
    const voidReversalRow = await app.inject({
      method: "POST",
      url: `/api/cash/entries/${reversalExpId}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Coba batal koreksi" },
    });
    assert.equal(voidReversalRow.statusCode, 400);

    // Saldo kas setelah batal pengeluaran kembali ke Rp1.150.000 (total 3 baris: 1 sewa + 1 keluar + 1 koreksi)
    const cashAfterVoidExp = await app.inject({
      method: "GET",
      url: `/api/cash?period=${initJson.billingPeriod}`,
      headers: { cookie: ratnaCookie },
    });
    const cashAfterExpJson = cashAfterVoidExp.json<{
      summary: { rentIncome: number; totalExpense: number; netProfit: number };
      entries: Array<{ id: string; isReversed: boolean; reversesEntryId: string | null }>;
    }>();
    assert.equal(cashAfterExpJson.summary.rentIncome, 1150000);
    assert.equal(cashAfterExpJson.summary.totalExpense, 0);
    assert.equal(cashAfterExpJson.summary.netProfit, 1150000);
    assert.equal(cashAfterExpJson.entries.length, 3);
    assert.ok(
      cashAfterExpJson.entries.some((e) => e.id === expenseEntryId && e.isReversed)
    );
    console.log("✓ [FR-12/NFR-01] Pembatalan pengeluaran append-only & anti batal ganda lulus");

    // Batalkan kuitansi pembayaran sewa A-02
    const voidReceiptRes = await app.inject({
      method: "POST",
      url: `/api/receipts/${receiptCode1}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Salah pilih kamar" },
    });
    assert.equal(voidReceiptRes.statusCode, 201, `Void receipt gagal: ${voidReceiptRes.body}`);
    assert.equal(voidReceiptRes.json<{ receipt: { status: string } }>().receipt.status, "VOIDED");

    // Pembatalan kuitansi kedua kali ditolak 409
    const doubleVoidReceipt = await app.inject({
      method: "POST",
      url: `/api/receipts/${receiptCode1}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Batal ulang" },
    });
    assert.equal(doubleVoidReceipt.statusCode, 409);

    // Cek kuitansi publik berubah jadi DIBATALKAN (VOIDED) & PDF tetap valid
    const publicVoided = await app.inject({
      method: "GET",
      url: `/api/public/receipts/${receiptCode1}`,
    });
    assert.equal(publicVoided.statusCode, 200);
    assert.equal(publicVoided.json<{ status: string }>().status, "VOIDED");
    assert.equal(
      publicVoided.json<{ voidReason: string }>().voidReason,
      "Salah pilih kamar"
    );

    const publicVoidedPdf = await app.inject({
      method: "GET",
      url: `/api/public/receipts/${receiptCode1}/pdf`,
    });
    assert.equal(publicVoidedPdf.statusCode, 200);
    assert.equal(publicVoidedPdf.rawPayload.subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(publicVoidedPdf.rawPayload.length < 100 * 1024);

    // Saldo kas kembali tepat Rp0 dengan 4 baris permanen di DB
    const cashAfterVoidPay = await app.inject({
      method: "GET",
      url: `/api/cash?period=${initJson.billingPeriod}`,
      headers: { cookie: ratnaCookie },
    });
    const cashAfterPayJson = cashAfterVoidPay.json<{
      summary: { rentIncome: number; totalExpense: number; netProfit: number };
      entries: unknown[];
    }>();
    assert.equal(cashAfterPayJson.summary.rentIncome, 0);
    assert.equal(cashAfterPayJson.summary.totalExpense, 0);
    assert.equal(cashAfterPayJson.summary.netProfit, 0);
    assert.equal(cashAfterPayJson.entries.length, 4);

    // Kamar A-02 kembali belum lunas dan bisa dicatat lunas lagi untuk periode yang sama
    const repayA02 = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA02.id}/pay`,
      headers: { cookie: ratnaCookie },
      payload: {},
    });
    assert.equal(repayA02.statusCode, 201);
    const receiptCode2 = repayA02.json<{ receipt: { receiptCode: string } }>().receipt
      .receiptCode;
    assert.notEqual(receiptCode2, receiptCode1);
    console.log(
      `✓ [FR-12] Pembatalan kuitansi (${receiptCode1} → VOIDED), saldo kembali Rp0, & catat lunas ulang (${receiptCode2}) lulus`
    );

    // ======================================================
    // 2. FR-13 & NFR-06: Masa Paket Berakhir (Read-Only) & Perpanjangan Simulasi
    // ======================================================
    const simExpireRes = await app.inject({
      method: "POST",
      url: "/api/dev/simulate-expire",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(simExpireRes.statusCode, 200);

    const meExpired = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(meExpired.statusCode, 200);
    assert.equal(meExpired.json<{ user: { isReadOnly: boolean } }>().user.isReadOnly, true);
    assert.equal(
      meExpired.json<{ user: { subscriptionState: string } }>().user.subscriptionState,
      "EXPIRED"
    );

    // Seluruh aksi tulis ditolak 403 ramah oleh server
    const blockedPay = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA01.id}/pay`,
      headers: { cookie: ratnaCookie },
      payload: {},
    });
    assert.equal(blockedPay.statusCode, 403);
    assert.match(blockedPay.json<{ error: string }>().error, /Masa Paket Berakhir/i);

    const blockedExpense = await app.inject({
      method: "POST",
      url: "/api/cash/expenses",
      headers: { cookie: ratnaCookie },
      payload: {
        category: "LISTRIK_UMUM",
        amount: 50000,
        description: "Token lorong",
      },
    });
    assert.equal(blockedExpense.statusCode, 403);

    const blockedVoid = await app.inject({
      method: "POST",
      url: `/api/receipts/${receiptCode2}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Harus ditolak saat expired" },
    });
    assert.equal(blockedVoid.statusCode, 403);

    const blockedKosPatch = await app.inject({
      method: "PATCH",
      url: "/api/kos",
      headers: { cookie: ratnaCookie },
      payload: {
        name: "Kos Berubah",
        address: "Jl. Tes",
        utilityModel: "TOKEN_MANDIRI",
        ownerName: "Ibu Ratna",
      },
    });
    assert.equal(blockedKosPatch.statusCode, 403);

    // Baca data & unduh PDF tetap diperbolehkan saat expired
    const readBerandaExpired = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(readBerandaExpired.statusCode, 200);

    const readPdfExpired = await app.inject({
      method: "GET",
      url: `/api/receipts/${receiptCode2}/pdf`,
      headers: { cookie: ratnaCookie },
    });
    assert.equal(readPdfExpired.statusCode, 200);

    // Perpanjang paket via Adapter simulasi (semiannual = 180 hari, Rp165.000)
    const renewRes = await app.inject({
      method: "POST",
      url: "/api/subscription/renew",
      headers: { cookie: ratnaCookie },
      payload: { plan: "semiannual" },
    });
    assert.equal(renewRes.statusCode, 201, `Perpanjang paket gagal: ${renewRes.body}`);
    const renewJson = renewRes.json<{
      subscription: { plan: string; isReadOnly: boolean; daysRemaining: number };
      order: { amount: number; provider: string; status: string };
    }>();
    assert.equal(renewJson.subscription.plan, "semiannual");
    assert.equal(renewJson.subscription.isReadOnly, false);
    assert.equal(renewJson.subscription.daysRemaining, 180);
    assert.equal(renewJson.order.amount, 165000);
    assert.equal(renewJson.order.status, "PAID");

    // Aksi tulis kembali terbuka setelah perpanjangan
    const allowedExpenseAfterRenew = await app.inject({
      method: "POST",
      url: "/api/cash/expenses",
      headers: { cookie: ratnaCookie },
      payload: {
        category: "LISTRIK_UMUM",
        amount: 75000,
        description: "Token lorong setelah perpanjang",
      },
    });
    assert.equal(allowedExpenseAfterRenew.statusCode, 201);
    console.log("✓ [FR-13] Mode baca-saja server (403), baca/PDF tetap buka, & perpanjangan paket simulasi lulus");

    // ======================================================
    // 3. FR-14 & NFR-02: Panel Admin & Proteksi Peran Ketat
    // ======================================================
    const ownerHitAdminList = await app.inject({
      method: "GET",
      url: "/api/admin/owners",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(ownerHitAdminList.statusCode, 403);

    const ownerHitAdminReset = await app.inject({
      method: "POST",
      url: `/api/admin/owners/${ratnaUser.id}/reset-pin`,
      headers: { cookie: ratnaCookie },
      payload: { newPin: "999999" },
    });
    assert.equal(ownerHitAdminReset.statusCode, 403);

    // Login Admin BantuKos
    const loginAdmin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081100009999", pin: "123456" },
    });
    assert.equal(loginAdmin.statusCode, 200);
    const adminCookie = extractSessionCookie(loginAdmin.headers["set-cookie"]);

    const adminListRes = await app.inject({
      method: "GET",
      url: "/api/admin/owners",
      headers: { cookie: adminCookie },
    });
    assert.equal(adminListRes.statusCode, 200);
    const adminListJson = adminListRes.json<{
      summary: { totalOwners: number };
      owners: Array<{ id: string; whatsapp: string; roomsCount: number }>;
    }>();
    assert.ok(adminListJson.summary.totalOwners >= 1);
    const ratnaRow = adminListJson.owners.find((o) => o.id === ratnaUser.id);
    assert.ok(ratnaRow && ratnaRow.roomsCount === 12);

    // Admin reset PIN Ibu Ratna → 654321
    const resetPinRes = await app.inject({
      method: "POST",
      url: `/api/admin/owners/${ratnaUser.id}/reset-pin`,
      headers: { cookie: adminCookie },
      payload: { newPin: "654321" },
    });
    assert.equal(resetPinRes.statusCode, 200);

    // PIN lama gagal, PIN baru berhasil
    const oldPinFail = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(oldPinFail.statusCode, 401);

    const newPinOk = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "654321" },
    });
    assert.equal(newPinOk.statusCode, 200);

    // Admin tambah masa aktif Ibu Ratna (+30 hari + catatan opsional)
    // Pastikan plan tidak turun dari semiannual menjadi monthly (Opsi A)
    const adminExtendRes = await app.inject({
      method: "POST",
      url: `/api/admin/owners/${ratnaUser.id}/extend-subscription`,
      headers: { cookie: adminCookie },
      payload: { plan: "monthly", note: "Transfer manual BCA" },
    });
    assert.equal(adminExtendRes.statusCode, 200);
    const extendedOwner = adminExtendRes.json<{
      owner: { daysRemaining: number; plan: string };
    }>().owner;
    assert.equal(extendedOwner.daysRemaining, 210);
    assert.equal(extendedOwner.plan, "semiannual");

    const subStatusAfterAdmin = await app.inject({
      method: "GET",
      url: "/api/subscription",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(subStatusAfterAdmin.statusCode, 200);
    const latestOrder = subStatusAfterAdmin.json<{
      orders: Array<{ provider: string; note: string | null }>;
    }>().orders[0];
    assert.equal(latestOrder?.provider, "ADMIN_MANUAL");
    assert.equal(latestOrder?.note, "Transfer manual BCA");
    console.log("✓ [FR-14/NFR-02] Proteksi peran Admin (403 utk OWNER), reset PIN, & perpanjang paket lulus");

    // ======================================================
    // 4. FR-15 & NFR-07: Panel /dev Geser Tanggal & Reset Demo Bersih
    // ======================================================
    // Reset demo dulu agar tanggal kembali ke tgl 10 (3 merah, 3 kuning)
    const resetStart = Date.now();
    const devResetRes = await app.inject({
      method: "POST",
      url: "/api/dev/reset-demo",
      headers: { cookie: ratnaCookie },
    });
    const resetElapsed = Date.now() - resetStart;
    assert.equal(devResetRes.statusCode, 200);
    const resetBody = devResetRes.json<{
      roomsCount: number;
      paymentsCount: number;
      ledgerCount: number;
    }>();
    assert.equal(resetBody.roomsCount, 12);
    assert.equal(resetBody.paymentsCount, 0);
    assert.equal(resetBody.ledgerCount, 0);
    assert.ok(resetElapsed < 5000, `Reset demo terlalu lambat: ${resetElapsed}ms`);

    // Cookie baru otomatis diterbitkan saat reset untuk Ibu Ratna
    const refreshedCookie = extractSessionCookie(devResetRes.headers["set-cookie"]);

    // Geser tanggal +3 hari (dari tgl 10 ke tgl 13) -> 3 kamar kuning (tgl 11,12,13) harus jadi merah (6 jatuh tempo!)
    const shiftRes = await app.inject({
      method: "POST",
      url: "/api/dev/clock/shift",
      payload: { deltaDays: 3 },
    });
    assert.equal(shiftRes.statusCode, 200);

    const berandaShifted = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: refreshedCookie },
    });
    assert.equal(berandaShifted.statusCode, 200);
    const shiftedSummary = berandaShifted.json<{
      summary: { overdueCount: number; dueSoonCount: number };
    }>().summary;
    assert.equal(shiftedSummary.overdueCount, 6);
    assert.equal(shiftedSummary.dueSoonCount, 0);
    console.log(
      `✓ [FR-15/NFR-07] Panel /dev geser tanggal (+3 hr → 6 merah) & reset demo (${resetElapsed}ms, 12 kamar, 0 transaksi) lulus`
    );

    console.log("\n[verify-m4] SEMUA PENGUJIAN INTEGRASI M4 LULUS 100%!");
  } finally {
    await app.close();
    await resetDemoDatabase();
    await prisma.$disconnect();
    console.log(
      "[verify-m4] Database demo dikembalikan ke kondisi bersih (12 kamar, 0 transaksi)."
    );
  }
}

run().catch((err) => {
  console.error("[verify-m4] GAGAL:", err);
  process.exit(1);
});
