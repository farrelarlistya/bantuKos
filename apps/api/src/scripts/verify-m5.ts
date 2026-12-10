import "dotenv/config";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildServer } from "../server.js";
import { prisma } from "../lib/prisma.js";
import { resetDemoDatabase } from "../seed/resetDemo.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../../..");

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

function listSourceFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...listSourceFiles(full, exts));
    } else if (exts.some((ext) => full.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath);
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `Bukan PNG valid: ${filePath}`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function verifyPwaProductionBundle() {
  const webDistDir = path.join(repoRoot, "apps", "web", "dist");
  const manifestPath = path.join(webDistDir, "manifest.webmanifest");
  const swPath = path.join(webDistDir, "sw.js");
  const indexHtmlPath = path.join(webDistDir, "index.html");

  assert.ok(existsSync(manifestPath), "manifest.webmanifest belum terbentuk — jalankan npm run build dulu.");
  assert.ok(existsSync(swPath), "sw.js belum terbentuk — pastikan vite-plugin-pwa aktif.");
  assert.ok(existsSync(indexHtmlPath), "dist/index.html tidak ditemukan.");

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    name: string;
    short_name: string;
    display: string;
    display_override?: string[];
    start_url: string;
    scope: string;
    icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
  };

  assert.equal(manifest.short_name, "BantuKos");
  assert.equal(manifest.display, "standalone", "Manifest PWA wajib display=standalone agar tanpa bilah browser.");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");

  const has192 = manifest.icons.some((i) => i.sizes === "192x192");
  const has512 = manifest.icons.some((i) => i.sizes === "512x512" && i.purpose !== "maskable");
  const hasMaskable = manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable");
  assert.ok(has192 && has512 && hasMaskable, "Manifest harus menyediakan ikon 192, 512, dan maskable 512.");

  for (const icon of manifest.icons) {
    const rel = icon.src.replace(/^\//, "");
    const abs = path.join(webDistDir, rel);
    assert.ok(existsSync(abs), `File ikon tidak ada di dist: ${rel}`);
    const dims = readPngDimensions(abs);
    const [expectedW, expectedH] = icon.sizes.split("x").map(Number);
    assert.equal(dims.width, expectedW, `Lebar ${rel} tidak sesuai ${icon.sizes}`);
    assert.equal(dims.height, expectedH, `Tinggi ${rel} tidak sesuai ${icon.sizes}`);
  }

  const appleTouchPath = path.join(webDistDir, "icons", "apple-touch-icon.png");
  assert.ok(existsSync(appleTouchPath), "apple-touch-icon.png wajib tersedia di dist/icons/.");
  const appleDims = readPngDimensions(appleTouchPath);
  assert.equal(appleDims.width, 180);
  assert.equal(appleDims.height, 180);

  const indexHtml = readFileSync(indexHtmlPath, "utf8");
  assert.match(indexHtml, /apple-mobile-web-app-capable"\s+content="yes"/i);
  assert.match(indexHtml, /mobile-web-app-capable"\s+content="yes"/i);
  assert.match(indexHtml, /viewport-fit=cover/i);
  assert.match(indexHtml, /apple-touch-icon/i);
  assert.match(indexHtml, /manifest\.webmanifest/i);

  const swContent = readFileSync(swPath, "utf8");
  assert.match(swContent, /denylist:\[.*api/i, "Service Worker wajib mengecualikan /api/ pada navigateFallbackDenylist.");

  console.log("✓ [NFR-05/PWA] Bundle PWA standalone (manifest, sw.js, ikon 192/512/maskable/180, meta iOS/Android) lulus");
}

function verifyCodebaseAudit() {
  const webSrcDir = path.join(repoRoot, "apps", "web", "src");
  const webFiles = listSourceFiles(webSrcDir, [".ts", ".tsx"]);

  for (const file of webFiles) {
    const content = readFileSync(file, "utf8");
    assert.doesNotMatch(
      content,
      /\bwindow\.(alert|confirm|prompt)\s*\(/,
      `Dilarang memakai dialog browser bawaan di ${file}`
    );
  }

  const apiRoutesDir = path.join(repoRoot, "apps", "api", "src", "routes");
  const apiFiles = listSourceFiles(apiRoutesDir, [".ts"]);
  const forbiddenApiErrorTerms = /\b(Unauthorized|Session expired|SQL error|Exception|Webhook|Payload|Reversal)\b/;
  for (const file of apiFiles) {
    const content = readFileSync(file, "utf8");
    const matches = content.matchAll(/error:\s*"([^"]+)"/g);
    for (const m of matches) {
      assert.doesNotMatch(
        m[1]!,
        forbiddenApiErrorTerms,
        `Pesan error API mengandung istilah teknis terlarang di ${file}: "${m[1]}"`
      );
    }
  }

  console.log("✓ [NFR-03/NFR-04] Audit bebas alert/confirm/prompt & bahasa sehari-hari lulus");
}

async function run() {
  verifyPwaProductionBundle();
  verifyCodebaseAudit();

  console.log("[verify-m5] Menjalankan skenario demo ujung-ke-ujung (PRD Bagian 10)...");
  await resetDemoDatabase();
  const app = await buildServer();

  try {
    // 1. Login Ibu Ratna
    const loginRatna = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "123456" },
    });
    assert.equal(loginRatna.statusCode, 200);
    const ratnaCookie = extractSessionCookie(loginRatna.headers["set-cookie"]);
    const ratnaId = loginRatna.json<{ user: { id: string } }>().user.id;

    // 2. Cek Beranda 0 transaksi (3 merah, 3 kuning, 4 terjadwal, 2 kosong, Kas Rp0)
    const berandaRes = await app.inject({
      method: "GET",
      url: "/api/dashboard/beranda",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(berandaRes.statusCode, 200);
    const beranda = berandaRes.json<{
      billingPeriod: string;
      summary: {
        totalRooms: number;
        overdueCount: number;
        dueSoonCount: number;
        scheduledCount: number;
        vacantRooms: number;
        netCashThisMonth: number;
      };
      priorityRooms: Array<{ id: string; code: string }>;
    }>();
    assert.equal(beranda.summary.totalRooms, 12);
    assert.equal(beranda.summary.overdueCount, 3);
    assert.equal(beranda.summary.dueSoonCount, 3);
    assert.equal(beranda.summary.scheduledCount, 4);
    assert.equal(beranda.summary.vacantRooms, 2);
    assert.equal(beranda.summary.netCashThisMonth, 0);

    // 3-4. Catat lunas kamar A-02 + verifikasi performa PDF < 1 detik & < 100 KB (Pemilik & Publik)
    const roomA02 = beranda.priorityRooms.find((r) => r.code === "A-02")!;
    assert.ok(roomA02);
    const payRes = await app.inject({
      method: "POST",
      url: `/api/rooms/${roomA02.id}/pay`,
      headers: { cookie: ratnaCookie },
      payload: {},
    });
    assert.equal(payRes.statusCode, 201);
    const receiptCode = payRes.json<{ receipt: { receiptCode: string } }>().receipt.receiptCode;

    const pdfStart = Date.now();
    const publicPdf = await app.inject({
      method: "GET",
      url: `/api/public/receipts/${receiptCode}/pdf`,
    });
    const pdfElapsedMs = Date.now() - pdfStart;
    assert.equal(publicPdf.statusCode, 200);
    assert.equal(publicPdf.rawPayload.subarray(0, 5).toString("utf8"), "%PDF-");
    assert.ok(publicPdf.rawPayload.length < 100 * 1024, `Ukuran PDF melebihi 100 KB: ${publicPdf.rawPayload.length}`);
    assert.ok(pdfElapsedMs < 1000, `Generasi PDF melebihi 1 detik: ${pdfElapsedMs}ms`);
    console.log(
      `✓ [FR-08/FR-09/FR-10/NFR-05] Catat lunas ${receiptCode} & kuitansi PDF publik (${(publicPdf.rawPayload.length / 1024).toFixed(1)} KB, ${pdfElapsedMs}ms) lulus`
    );

    // 5. Catat pengeluaran servis keran Rp150.000 -> Untung Bersih Rp1.000.000
    const expRes = await app.inject({
      method: "POST",
      url: "/api/cash/expenses",
      headers: { cookie: ratnaCookie },
      payload: {
        category: "SERVIS_PERBAIKAN",
        amount: 150000,
        description: "Servis keran kamar mandi",
      },
    });
    assert.equal(expRes.statusCode, 201);
    const expId = expRes.json<{ entry: { id: string } }>().entry.id;

    const cash1 = await app.inject({
      method: "GET",
      url: `/api/cash?period=${beranda.billingPeriod}`,
      headers: { cookie: ratnaCookie },
    });
    assert.equal(cash1.json<{ summary: { netProfit: number } }>().summary.netProfit, 1000000);

    // 6. Batalkan pengeluaran -> saldo kembali Rp1.150.000 (append-only)
    const voidExp = await app.inject({
      method: "POST",
      url: `/api/cash/entries/${expId}/void`,
      headers: { cookie: ratnaCookie },
      payload: { reason: "Salah tulis nominal" },
    });
    assert.equal(voidExp.statusCode, 201);

    const cash2 = await app.inject({
      method: "GET",
      url: `/api/cash?period=${beranda.billingPeriod}`,
      headers: { cookie: ratnaCookie },
    });
    assert.equal(cash2.json<{ summary: { netProfit: number } }>().summary.netProfit, 1150000);
    console.log("✓ [FR-11/FR-12] Pengeluaran kas Rp150.000 (untung Rp1.000.000) & koreksi batal lulus");

    // 7. Simulasi paket habis -> ditolak 403 -> perpanjang paket -> terbuka lagi
    const simExp = await app.inject({
      method: "POST",
      url: "/api/dev/simulate-expire",
      headers: { cookie: ratnaCookie },
    });
    assert.equal(simExp.statusCode, 200);

    const blockedWrite = await app.inject({
      method: "POST",
      url: "/api/cash/expenses",
      headers: { cookie: ratnaCookie },
      payload: { category: "LAINNYA", amount: 25000, description: "Harus ditolak" },
    });
    assert.equal(blockedWrite.statusCode, 403);

    const renew = await app.inject({
      method: "POST",
      url: "/api/subscription/renew",
      headers: { cookie: ratnaCookie },
      payload: { plan: "monthly" },
    });
    assert.equal(renew.statusCode, 201);
    console.log("✓ [FR-13] Mode baca-saja saat paket habis & perpanjangan simulasi lulus");

    // 8. Admin reset PIN Ibu Ratna -> Ibu Ratna masuk memakai PIN baru
    const loginAdmin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081100009999", pin: "123456" },
    });
    assert.equal(loginAdmin.statusCode, 200);
    const adminCookie = extractSessionCookie(loginAdmin.headers["set-cookie"]);

    const resetPin = await app.inject({
      method: "POST",
      url: `/api/admin/owners/${ratnaId}/reset-pin`,
      headers: { cookie: adminCookie },
      payload: { newPin: "778899" },
    });
    assert.equal(resetPin.statusCode, 200);

    const loginNewPin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { whatsapp: "081234567890", pin: "778899" },
    });
    assert.equal(loginNewPin.statusCode, 200);
    console.log("✓ [FR-14] Admin reset PIN pemilik & login PIN baru lulus");

    // 9. Reset Demo bersih -> kembali 12 kamar & 0 transaksi (< 5 detik)
    const resetStart = Date.now();
    const resetRes = await app.inject({
      method: "POST",
      url: "/api/dev/reset-demo",
      headers: { cookie: ratnaCookie },
    });
    const resetMs = Date.now() - resetStart;
    assert.equal(resetRes.statusCode, 200);
    const resetData = resetRes.json<{
      roomsCount: number;
      paymentsCount: number;
      ledgerCount: number;
    }>();
    assert.equal(resetData.roomsCount, 12);
    assert.equal(resetData.paymentsCount, 0);
    assert.equal(resetData.ledgerCount, 0);
    assert.ok(resetMs < 5000);
    console.log(`✓ [FR-15/NFR-07] Reset demo bersih (${resetMs}ms, 12 kamar, 0 transaksi) lulus`);

    console.log("\n[verify-m5] SEMUA PENGUJIAN LINTAS PERAN & STANDAR PWA M5 LULUS 100%!");
  } finally {
    await app.close();
    await resetDemoDatabase();
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error("[verify-m5] GAGAL:", err);
  process.exit(1);
});
