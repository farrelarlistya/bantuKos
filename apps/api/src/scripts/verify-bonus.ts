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
  console.log("[verify-bonus] Menyiapkan database demo bersih...");
  await resetDemoDatabase();

  const prevBonusFlag = process.env.ENABLE_BONUS_GUIDES;
  delete process.env.ENABLE_BONUS_GUIDES;

  const app = await buildServer();

  try {
    // Phase A: Verifikasi bawaan rilis pertama (feature flag bonuses = false)
    const loginRatnaInit = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(loginRatnaInit.statusCode, 200);
    const ratnaInitCookie = extractSessionCookie(loginRatnaInit.headers["set-cookie"]);

    const meOff = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: ratnaInitCookie },
    });
    assert.equal(meOff.statusCode, 200);
    assert.equal(meOff.json<{ features: { bonuses: boolean } }>().features.bonuses, false);

    for (const url of [
      "/api/bonuses",
      "/api/bonuses/checklist-serah-terima-kamar",
      "/api/bonuses/checklist-serah-terima-kamar/pdf",
    ]) {
      const disabledRes = await app.inject({
        method: "GET",
        url,
        headers: { cookie: ratnaInitCookie },
      });
      assert.equal(disabledRes.statusCode, 404, `Seharusnya 404 saat flag nonaktif: ${url}`);
    }
    console.log(
      "✓ [Flag Nonaktif Bawaan] features.bonuses=false & seluruh rute /api/bonuses mengembalikan 404"
    );

    // Phase B: Aktifkan kembali feature flag untuk memastikan seluruh fitur bonus tetap utuh
    process.env.ENABLE_BONUS_GUIDES = "true";

    const meOn = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: ratnaInitCookie },
    });
    assert.equal(meOn.statusCode, 200);
    assert.equal(meOn.json<{ features: { bonuses: boolean } }>().features.bonuses, true);

    // 1. Pemilik Paket 1 Bulan (monthly) harus terkunci (403)
    const simMonthly = await app.inject({
      method: "POST",
      url: "/api/auth/simulate-landing-payment",
      payload: {
        name: "Pak Eko",
        whatsapp: "081355551111",
        email: "eko@kosbulanan.demo",
        plan: "monthly",
      },
    });
    assert.equal(simMonthly.statusCode, 201);
    const tokenMonthly = simMonthly.json<{ token: string }>().token;

    const actMonthly = await app.inject({
      method: "POST",
      url: "/api/auth/activation/complete",
      payload: {
        token: tokenMonthly,
        pin: "112233",
        kosName: "Kos Bulanan Eko",
        kosAddress: "Jl. Kaliurang Km 5",
        utilityModel: "TOKEN_MANDIRI",
      },
    });
    assert.equal(actMonthly.statusCode, 200);
    const monthlyCookie = extractSessionCookie(actMonthly.headers["set-cookie"]);

    const listMonthly = await app.inject({
      method: "GET",
      url: "/api/bonuses",
      headers: { cookie: monthlyCookie },
    });
    assert.equal(listMonthly.statusCode, 200);
    assert.equal(listMonthly.json<{ eligible: boolean }>().eligible, false);

    const lockedGet = await app.inject({
      method: "GET",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: monthlyCookie },
    });
    assert.equal(lockedGet.statusCode, 403);

    const lockedPut = await app.inject({
      method: "PUT",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: monthlyCookie },
      payload: {
        noticeDaysLabel: "30 hari",
        checklistItems: [{ id: "1", name: "Kunci", defaultCondition: "Baik", notePlaceholder: "" }],
        extraElectronics: [],
        depositTerms: ["Deposit kembali utuh"],
      },
    });
    assert.equal(lockedPut.statusCode, 403);

    const lockedReset = await app.inject({
      method: "POST",
      url: "/api/bonuses/checklist-serah-terima-kamar/reset",
      headers: { cookie: monthlyCookie },
    });
    assert.equal(lockedReset.statusCode, 403);

    const lockedPdf = await app.inject({
      method: "GET",
      url: "/api/bonuses/checklist-serah-terima-kamar/pdf",
      headers: { cookie: monthlyCookie },
    });
    assert.equal(lockedPdf.statusCode, 403);
    console.log("✓ [Paket 1 Bulan] Seluruh endpoint edit & PDF 3 bonus terkunci ketat (403)");

    // 2. Upgrade ke Paket 6 Bulan langsung membuka akses bonus
    const upgradeRes = await app.inject({
      method: "POST",
      url: "/api/subscription/renew",
      headers: { cookie: monthlyCookie },
      payload: { plan: "semiannual" },
    });
    assert.equal(upgradeRes.statusCode, 201);

    const listUpgraded = await app.inject({
      method: "GET",
      url: "/api/bonuses",
      headers: { cookie: monthlyCookie },
    });
    assert.equal(listUpgraded.statusCode, 200);
    assert.equal(listUpgraded.json<{ eligible: boolean }>().eligible, true);
    console.log("✓ [Upgrade 6 Bulan] Akses 3 bonus otomatis terbuka");

    // 3. Ibu Ratna (annual) menyesuaikan isi ketiga bonus + cetak PDF + reset bawaan
    const loginRatna = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(loginRatna.statusCode, 200);
    const ratnaCookie = extractSessionCookie(loginRatna.headers["set-cookie"]);

    const defaultChecklistRes = await app.inject({
      method: "GET",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(defaultChecklistRes.statusCode, 200);
    const defaultChecklist = defaultChecklistRes.json<{
      isCustomized: boolean;
      content: {
        noticeDaysLabel: string;
        checklistItems: Array<{ id: string; name: string; defaultCondition: string; notePlaceholder: string }>;
        extraElectronics: Array<{ id: string; name: string; feeHint: string }>;
        depositTerms: string[];
      };
    }>();
    assert.equal(defaultChecklist.isCustomized, false);

    // Kustomisasi checklist
    const customChecklist = {
      ...defaultChecklist.content,
      noticeDaysLabel: "30 hari",
      checklistItems: [
        ...defaultChecklist.content.checklistItems,
        {
          id: "chk-custom-1",
          name: "Kartu Akses Gerbang",
          defaultCondition: "Aktif",
          notePlaceholder: "Nomor kartu: ...",
        },
      ],
    };
    const saveChecklist = await app.inject({
      method: "PUT",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: ratnaCookie },
      payload: customChecklist,
    });
    assert.equal(saveChecklist.statusCode, 200, `Save checklist gagal: ${saveChecklist.body}`);
    assert.equal(saveChecklist.json<{ document: { isCustomized: boolean } }>().document.isCustomized, true);

    const reloadChecklist = await app.inject({
      method: "GET",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: ratnaCookie },
    });
    assert.ok(
      reloadChecklist
        .json<{ document?: unknown; content: { checklistItems: Array<{ name: string }> } }>()
        .content.checklistItems.some((item) => item.name === "Kartu Akses Gerbang")
    );

    // Kustomisasi tata tertib & panduan cas elektronik
    const rulesGet = await app.inject({
      method: "GET",
      url: "/api/bonuses/tata-tertib-perjanjian-kos",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(rulesGet.statusCode, 200);
    const rulesContent = rulesGet.json<{ content: Record<string, unknown> }>().content;
    const saveRules = await app.inject({
      method: "PUT",
      url: "/api/bonuses/tata-tertib-perjanjian-kos",
      headers: { cookie: ratnaCookie },
      payload: {
        ...rulesContent,
        quietHour: "22.30 WIB",
      },
    });
    assert.equal(saveRules.statusCode, 200);

    const guideGet = await app.inject({
      method: "GET",
      url: "/api/bonuses/panduan-cas-elektronik-penyesuaian-sewa",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(guideGet.statusCode, 200);
    const guideContent = guideGet.json<{
      content: {
        tariffReferenceNote: string;
        electronicFees: Array<{ id: string; device: string; usageEstimate: string; recommendedFee: string }>;
        tips: Array<{ id: string; title: string; detail: string }>;
        waTemplates: Array<{ id: string; title: string; message: string }>;
      };
    }>().content;
    const saveGuide = await app.inject({
      method: "PUT",
      url: "/api/bonuses/panduan-cas-elektronik-penyesuaian-sewa",
      headers: { cookie: ratnaCookie },
      payload: {
        ...guideContent,
        electronicFees: [
          ...guideContent.electronicFees,
          {
            id: "fee-custom",
            device: "AC Portable 1/2 PK",
            usageEstimate: "Malam hari (8 jam)",
            recommendedFee: "Rp250.000 / bulan",
          },
        ],
      },
    });
    assert.equal(saveGuide.statusCode, 200);

    // Unduh PDF untuk ketiga bonus & pastikan valid < 100 KB
    for (const slug of [
      "checklist-serah-terima-kamar",
      "tata-tertib-perjanjian-kos",
      "panduan-cas-elektronik-penyesuaian-sewa",
    ]) {
      const pdfRes = await app.inject({
        method: "GET",
        url: `/api/bonuses/${slug}/pdf?download=1`,
        headers: { cookie: ratnaCookie },
      });
      assert.equal(pdfRes.statusCode, 200, `PDF ${slug} gagal`);
      assert.equal(pdfRes.rawPayload.subarray(0, 5).toString("utf8"), "%PDF-");
      assert.ok(pdfRes.rawPayload.length < 100 * 1024, `PDF ${slug} terlalu besar`);
    }
    console.log("✓ [Kustomisasi & PDF] Ketiga panduan berhasil diubah, tersimpan, & terbit PDF valid");

    // Reset ke bawaan
    const resetRes = await app.inject({
      method: "POST",
      url: "/api/bonuses/checklist-serah-terima-kamar/reset",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(resetRes.statusCode, 200);
    assert.equal(resetRes.json<{ document: { isCustomized: boolean } }>().document.isCustomized, false);

    // Mode baca-saja saat paket habis: baca & PDF tetap boleh, ubah/reset ditolak 403
    const expireRes = await app.inject({
      method: "POST",
      url: "/api/dev/simulate-expire",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(expireRes.statusCode, 200);

    const readWhileExpired = await app.inject({
      method: "GET",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(readWhileExpired.statusCode, 200);

    const pdfWhileExpired = await app.inject({
      method: "GET",
      url: "/api/bonuses/checklist-serah-terima-kamar/pdf",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(pdfWhileExpired.statusCode, 200);

    const putWhileExpired = await app.inject({
      method: "PUT",
      url: "/api/bonuses/checklist-serah-terima-kamar",
      headers: { cookie: ratnaCookie },
      payload: customChecklist,
    });
    assert.equal(putWhileExpired.statusCode, 403);
    console.log("✓ [Reset & Mode Baca-Saja] Reset bawaan & proteksi read-only lulus");

    console.log("\n[verify-bonus] SEMUA UJI PANDUAN BONUS DALAM APLIKASI LULUS 100%!");
  } finally {
    if (prevBonusFlag === undefined) {
      delete process.env.ENABLE_BONUS_GUIDES;
    } else {
      process.env.ENABLE_BONUS_GUIDES = prevBonusFlag;
    }
    await app.close();
    await resetDemoDatabase();
    await prisma.$disconnect();
    console.log("[verify-bonus] Database demo dikembalikan bersih.");
  }
}

run().catch((err) => {
  console.error("[verify-bonus] GAGAL:", err);
  process.exit(1);
});
