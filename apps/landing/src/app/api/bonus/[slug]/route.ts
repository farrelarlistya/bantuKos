import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { fetchLandingOrder } from "@/lib/bantukos-api";
import { isBonusesFeatureEnabled } from "@/lib/features";

const BONUS_FILE_MAP: Record<string, { file: string; title: string }> = {
  "checklist-serah-terima-kamar": {
    file: "1_checklist_serah_terima_kamar.md",
    title: "Checklist Serah Terima Kamar (Anti Debat Deposit)",
  },
  "tata-tertib-perjanjian-kos": {
    file: "2_tata_tertib_dan_perjanjian_kos.md",
    title: "Tata Tertib dan Kesepakatan Sewa Kamar",
  },
  "panduan-cas-elektronik-penyesuaian-sewa": {
    file: "3_panduan_cas_elektronik_dan_penyesuaian_sewa.md",
    title: "Panduan Hitung Cas Elektronik dan Penyesuaian Tarif Sewa",
  },
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!isBonusesFeatureEnabled()) {
    return NextResponse.json(
      { error: "Fitur panduan bonus sedang dinonaktifkan sementara." },
      { status: 404 }
    );
  }

  const { slug } = await context.params;
  const orderId = req.nextUrl.searchParams.get("order") || "";
  const entry = BONUS_FILE_MAP[slug];

  if (!entry) {
    return NextResponse.json(
      { error: "Bonus tidak ditemukan." },
      { status: 404 }
    );
  }

  let order = null;
  try {
    order = await fetchLandingOrder(orderId);
  } catch {
    order = null;
  }

  if (!order || order.status !== "PAID" || !order.hasBonus) {
    return NextResponse.json(
      {
        error:
          "Akses bonus hanya tersedia untuk pesanan lunas Paket 6 Bulan atau 1 Tahun.",
      },
      { status: 403 }
    );
  }

  const filePath = path.join(process.cwd(), "bonus", entry.file);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: "File bonus belum tersedia." },
      { status: 404 }
    );
  }

  const content = fs.readFileSync(filePath, "utf8");
  const mode = req.nextUrl.searchParams.get("mode");

  if (mode === "download") {
    return new NextResponse(content, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${entry.file}"`,
      },
    });
  }

  const escaped = content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${entry.title} - BantuKos</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #13221b; max-width: 720px; margin: 2rem auto; padding: 0 1rem; line-height: 1.65; }
    .bar { display: flex; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 1px solid #d7e2dc; }
    button, a { background: #15803d; color: #fff; border: none; padding: 0.6rem 1rem; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; cursor: pointer; }
    a.secondary { background: #f2f7f4; color: #13221b; border: 1px solid #d7e2dc; }
    pre { white-space: pre-wrap; font-family: inherit; font-size: 15px; }
    @media print { .bar { display: none; } body { margin: 0; } }
  </style>
</head>
<body>
  <div class="bar">
    <button onclick="window.print()">Cetak Sekarang</button>
    <a class="secondary" href="?order=${encodeURIComponent(orderId)}&mode=download">Unduh Dokumen (.md)</a>
  </div>
  <pre>${escaped}</pre>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
