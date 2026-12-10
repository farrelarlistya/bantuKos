#!/usr/bin/env node
/**
 * Skrip lintas perangkat BantuKos PWA (M5 — FR-15 & NFR-05).
 *
 * Menjalankan API (port 3001) dan bundle PWA produksi via Vite Preview (port 4173,
 * proxy /api satu origin) sehingga Service Worker & manifest.webmanifest aktif penuh.
 *
 * Pemakaian:
 *   npm run mobile          -> Akses HP di Wi-Fi lokal (LAN)
 *   npm run mobile:https    -> Akses HP lewat tautan HTTPS (Cloudflare Quick Tunnel)
 *                              agar Android/iOS memasang PWA layar penuh tanpa bilah browser
 *   node scripts/start-mobile.mjs --https --rebuild
 */
import { existsSync } from "node:fs";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const args = new Set(process.argv.slice(2));
const useHttpsTunnel = args.has("--https") || args.has("--tunnel");
const forceRebuild = args.has("--rebuild") || args.has("--build");

const API_PORT = Number(process.env.API_PORT || "3001");
const WEB_PORT = Number(process.env.WEB_PORT || "4173");
const isWin = process.platform === "win32";

function spawnCrossPlatform(command, commandArgs, options = {}) {
  if (isWin) {
    return spawn("cmd.exe", ["/d", "/s", "/c", command, ...commandArgs], {
      ...options,
      shell: false,
    });
  }
  return spawn(command, commandArgs, { ...options, shell: false });
}

function spawnSyncCrossPlatform(command, commandArgs, options = {}) {
  if (isWin) {
    return spawnSync("cmd.exe", ["/d", "/s", "/c", command, ...commandArgs], {
      ...options,
      shell: false,
    });
  }
  return spawnSync(command, commandArgs, { ...options, shell: false });
}

function getLanIps() {
  const nets = networkInterfaces();
  const ips = [];
  for (const [name, list] of Object.entries(nets)) {
    if (!list) continue;
    for (const item of list) {
      if (item.family === "IPv4" && !item.internal && !item.address.startsWith("169.254.")) {
        ips.push({ name, address: item.address });
      }
    }
  }
  return ips;
}

async function waitForUrl(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Belum siap, tunggu sebentar
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function runSyncCommand(command, commandArgs, label) {
  console.log(`\n[BantuKos] ${label}...`);
  const result = spawnSyncCrossPlatform(command, commandArgs, {
    cwd: rootDir,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error(`[BantuKos] Gagal menjalankan: ${label}`);
    process.exit(result.status ?? 1);
  }
}

const distManifestPath = path.join(rootDir, "apps", "web", "dist", "manifest.webmanifest");
const distSwPath = path.join(rootDir, "apps", "web", "dist", "sw.js");
const apiDistPath = path.join(rootDir, "apps", "api", "dist", "index.js");

if (forceRebuild || !existsSync(distManifestPath) || !existsSync(distSwPath) || !existsSync(apiDistPath)) {
  runSyncCommand("npm", ["run", "build"], "Membangun bundle produksi (shared, api, dan PWA web)");
}

const children = [];
let shuttingDown = false;

function cleanup(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    try {
      if (process.platform === "win32" && child.pid) {
        spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
      } else {
        child.kill("SIGTERM");
      }
    } catch {
      // Abaikan proses yang sudah berhenti
    }
  }
  process.exit(exitCode);
}

process.on("SIGINT", () => cleanup(0));
process.on("SIGTERM", () => cleanup(0));

console.log(`\n[BantuKos] Menjalankan server API (port ${API_PORT}) dan PWA Preview (port ${WEB_PORT})...`);

const apiProc = spawnCrossPlatform("npm", ["--workspace=@bantukos/api", "run", "start"], {
  cwd: rootDir,
  env: { ...process.env, PORT: String(API_PORT), HOST: "0.0.0.0" },
  stdio: ["ignore", "pipe", "pipe"],
});
children.push(apiProc);

const webProc = spawnCrossPlatform(
  "npm",
  ["--workspace=@bantukos/web", "run", "preview", "--", "--host", "0.0.0.0", "--port", String(WEB_PORT), "--strictPort"],
  {
    cwd: rootDir,
    env: { ...process.env },
    stdio: ["ignore", "pipe", "pipe"],
  }
);
children.push(webProc);

apiProc.stderr?.on("data", (chunk) => {
  const text = chunk.toString().trim();
  if (text) console.error(`[api] ${text}`);
});

webProc.stderr?.on("data", (chunk) => {
  const text = chunk.toString().trim();
  if (text) console.error(`[web] ${text}`);
});

apiProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[BantuKos] Server API berhenti lebih awal (kode ${code ?? "?"}).`);
    cleanup(1);
  }
});

webProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[BantuKos] Server PWA berhenti lebih awal (kode ${code ?? "?"}).`);
    cleanup(1);
  }
});

const apiReady = await waitForUrl(`http://127.0.0.1:${API_PORT}/api/health`);
const webReady = await waitForUrl(`http://127.0.0.1:${WEB_PORT}/manifest.webmanifest`);

if (!apiReady || !webReady) {
  console.error("[BantuKos] Server belum merespons dalam batas waktu. Periksa apakah port 3001/4173 sedang dipakai.");
  cleanup(1);
}

const lanIps = getLanIps();
console.log("\n==============================================================");
console.log("  BantuKos PWA Siap Diakses Lintas Perangkat (Mode PWA Penuh)");
console.log("==============================================================");
console.log(`  Komputer (lokal) : http://localhost:${WEB_PORT}`);
if (lanIps.length > 0) {
  for (const ip of lanIps) {
    console.log(`  Wi-Fi (${ip.name})  : http://${ip.address}:${WEB_PORT}`);
  }
} else {
  console.log("  Wi-Fi (LAN)      : Tidak terdeteksi (pastikan terhubung Wi-Fi)");
}
console.log("--------------------------------------------------------------");
console.log("  Akun Demo (DEMO_MODE=true):");
console.log("   - Pemilik Kos (Ibu Ratna) : WA 081234567890 | PIN 123456");
console.log("   - Admin BantuKos          : WA 081100009999 | PIN 123456");
console.log("   - Panel Demo              : /dev");
console.log("--------------------------------------------------------------");

if (useHttpsTunnel) {
  console.log("  Membuka terowongan HTTPS (Cloudflare Quick Tunnel)...");
  console.log("  Tautan HTTPS diperlukan Android/iOS agar shortcut Layar Utama");
  console.log("  terbuka layar penuh selayaknya aplikasi (tanpa bilah alamat).");
  console.log("==============================================================\n");

  const hasCloudflared =
    spawnSync(isWin ? "where" : "which", ["cloudflared"], {
      stdio: "ignore",
    }).status === 0;

  const tunnelCmd = hasCloudflared ? "cloudflared" : "npx";
  const tunnelArgs = hasCloudflared
    ? ["tunnel", "--url", `http://127.0.0.1:${WEB_PORT}`, "--no-autoupdate"]
    : ["--yes", "cloudflared", "tunnel", "--url", `http://127.0.0.1:${WEB_PORT}`, "--no-autoupdate"];

  const tunnelProc = spawnCrossPlatform(tunnelCmd, tunnelArgs, {
    cwd: rootDir,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(tunnelProc);

  let printedUrl = false;
  const handleTunnelOutput = (chunk) => {
    const text = chunk.toString();
    const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
    if (match && !printedUrl) {
      printedUrl = true;
      console.log("==============================================================");
      console.log(`  TAUTAN HTTPS HP  : ${match[0]}`);
      console.log("--------------------------------------------------------------");
      console.log("  Cara Pasang di HP (Layar Penuh Tanpa Bilah Browser):");
      console.log("  - Android Chrome : Buka tautan -> Menu (⋮) -> Tambahkan ke");
      console.log("                     layar utama -> Instal (atau tombol di /akun)");
      console.log("  - iPhone Safari  : Buka tautan -> Bagikan -> Tambah ke Layar Utama");
      console.log("==============================================================\n");
    }
  };

  tunnelProc.stdout?.on("data", handleTunnelOutput);
  tunnelProc.stderr?.on("data", handleTunnelOutput);
  tunnelProc.on("exit", (code) => {
    if (!shuttingDown && !printedUrl) {
      console.error(
        `[BantuKos] Terowongan Cloudflare tidak dapat dimulai (kode ${code ?? "?"}).\n` +
          `Alternatif cepat: jalankan di terminal lain -> npx localtunnel --port ${WEB_PORT}`
      );
    }
  });
} else {
  console.log("  Tips Pasang Tanpa Bilah Browser di HP:");
  console.log("  Jalankan `npm run mobile:https` untuk mendapat tautan HTTPS.");
  console.log("  Tekan Ctrl+C untuk menghentikan server.");
  console.log("==============================================================\n");
}
