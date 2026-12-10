import PDFDocument from "pdfkit";
import type {
  BonusContent,
  BonusKosContext,
  BonusSlug,
  ChecklistBonusContent,
  ElectronicsGuideBonusContent,
  HouseRulesBonusContent,
} from "@bantukos/shared";

const COLORS = {
  inkPrimary: "#181614",
  inkSecondary: "#5a544c",
  border: "#ded7cb",
  surface: "#f7f4ee",
  forest: "#1e4d3b",
  white: "#ffffff",
} as const;

function ensureSpace(doc: PDFKit.PDFDocument, neededPt: number): void {
  const bottomLimit = doc.page.height - 52;
  if (doc.y + neededPt > bottomLimit) {
    doc.addPage();
  }
}

function drawDocumentHeader(
  doc: PDFKit.PDFDocument,
  title: string,
  ctx: BonusKosContext,
  subtitle?: string
): void {
  const x = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  doc.rect(x, doc.y, width, 5).fill(COLORS.forest);
  doc.y += 14;

  doc
    .font("Helvetica-Bold")
    .fontSize(15)
    .fillColor(COLORS.inkPrimary)
    .text(ctx.kosName, x, doc.y, { width });

  if (ctx.kosAddress.trim()) {
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.inkSecondary)
      .text(ctx.kosAddress.trim(), x, doc.y + 2, { width });
  }

  doc.y += 10;
  doc
    .moveTo(x, doc.y)
    .lineTo(x + width, doc.y)
    .lineWidth(0.75)
    .strokeColor(COLORS.border)
    .stroke();
  doc.y += 12;

  doc
    .font("Helvetica-Bold")
    .fontSize(13.5)
    .fillColor(COLORS.forest)
    .text(title, x, doc.y, { width });

  if (subtitle) {
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.inkSecondary)
      .text(subtitle, x, doc.y + 3, { width });
  }

  doc.y += 12;
}

function drawSignatureBlock(
  doc: PDFKit.PDFDocument,
  ctx: BonusKosContext,
  dateLine: string
): void {
  ensureSpace(doc, 95);
  const x = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const halfW = (width - 24) / 2;

  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor(COLORS.inkPrimary)
    .text(dateLine, x, doc.y, { width });

  const sigY = doc.y + 12;
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor(COLORS.inkPrimary)
    .text("Pengelola Kos", x, sigY, { width: halfW, align: "center" })
    .text("Penghuni Kamar", x + halfW + 24, sigY, {
      width: halfW,
      align: "center",
    });

  const lineY = sigY + 46;
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor(COLORS.inkSecondary)
    .text(`( ${ctx.ownerName || ".............................."} )`, x, lineY, {
      width: halfW,
      align: "center",
    })
    .text("( .............................. )", x + halfW + 24, lineY, {
      width: halfW,
      align: "center",
    });

  doc.y = lineY + 18;
}

function renderChecklistPdf(
  doc: PDFKit.PDFDocument,
  ctx: BonusKosContext,
  content: ChecklistBonusContent
): void {
  drawDocumentHeader(
    doc,
    "Checklist Serah Terima Kamar (Anti Debat Deposit)",
    ctx,
    "Diisi bersama pemilik dan penghuni sebelum serah terima kunci."
  );

  const x = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  // Kotak data penghuni
  const infoBoxY = doc.y;
  const infoLines = [
    "Nomor / Nama Kamar : .........................       Tanggal Masuk : .... / .... / 20....",
    "Nama Lengkap (KTP) : ...........................................................................",
    "No. WhatsApp Aktif : ................................   Kontak Darurat : .......................",
    "Nominal Deposit    : Rp ............................",
  ];
  doc.roundedRect(x, infoBoxY, width, 74, 8).fillAndStroke(COLORS.surface, COLORS.border);
  let textY = infoBoxY + 10;
  for (const line of infoLines) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.inkPrimary)
      .text(line, x + 12, textY, { width: width - 24 });
    textY += 15;
  }
  doc.y = infoBoxY + 86;

  // Tabel kondisi kamar
  const colWidths = [28, 185, 68, 104, width - (28 + 185 + 68 + 104)];
  const headers = ["No", "Perlengkapan Kamar", "Ada/Tdk", "Kondisi Masuk", "Catatan"];

  const drawTableHeader = () => {
    ensureSpace(doc, 38);
    const hy = doc.y;
    doc.rect(x, hy, width, 22).fill(COLORS.forest);
    let cx = x;
    headers.forEach((h, i) => {
      doc
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .fillColor(COLORS.white)
        .text(h, cx + 5, hy + 6, { width: colWidths[i]! - 10 });
      cx += colWidths[i]!;
    });
    doc.y = hy + 22;
  };

  drawTableHeader();

  content.checklistItems.forEach((item, idx) => {
    const nameH = doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .heightOfString(item.name, { width: colWidths[1]! - 10 });
    const noteText = item.notePlaceholder || "";
    const noteH = noteText
      ? doc
          .font("Helvetica")
          .fontSize(8)
          .heightOfString(noteText, { width: colWidths[4]! - 10 })
      : 10;
    const rowH = Math.max(22, Math.ceil(Math.max(nameH, noteH)) + 10);

    if (doc.y + rowH > doc.page.height - 52) {
      doc.addPage();
      drawTableHeader();
    }

    const ry = doc.y;
    if (idx % 2 === 1) {
      doc.rect(x, ry, width, rowH).fill(COLORS.surface);
    }
    doc
      .rect(x, ry, width, rowH)
      .lineWidth(0.5)
      .strokeColor(COLORS.border)
      .stroke();

    let cx = x;
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(COLORS.inkSecondary)
      .text(String(idx + 1), cx + 5, ry + 6, { width: colWidths[0]! - 10 });
    cx += colWidths[0]!;

    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor(COLORS.inkPrimary)
      .text(item.name, cx + 5, ry + 6, { width: colWidths[1]! - 10 });
    cx += colWidths[1]!;

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.inkSecondary)
      .text("Ada / Tdk", cx + 5, ry + 6, { width: colWidths[2]! - 10 });
    cx += colWidths[2]!;

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.inkSecondary)
      .text(item.defaultCondition || "Baik", cx + 5, ry + 6, {
        width: colWidths[3]! - 10,
      });
    cx += colWidths[3]!;

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.inkSecondary)
      .text(noteText, cx + 5, ry + 6, { width: colWidths[4]! - 10 });

    doc.y = ry + rowH;
  });

  doc.y += 14;

  // Elektronik tambahan
  if (content.extraElectronics.length > 0) {
    ensureSpace(doc, 40 + content.extraElectronics.length * 16);
    doc
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .fillColor(COLORS.inkPrimary)
      .text("Barang Elektronik Tambahan Penghuni", x, doc.y, { width });
    doc.y += 4;
    for (const elec of content.extraElectronics) {
      ensureSpace(doc, 18);
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.inkPrimary)
        .text(
          `[   ]  ${elec.name}${elec.feeHint ? `  (${elec.feeHint})` : ""}`,
          x + 6,
          doc.y,
          { width: width - 12 }
        );
      doc.y += 3;
    }
    doc.y += 10;
  }

  // Kesepakatan deposit
  ensureSpace(doc, 50);
  doc
    .font("Helvetica-Bold")
    .fontSize(10.5)
    .fillColor(COLORS.inkPrimary)
    .text("Kesepakatan Pengembalian Deposit Saat Keluar", x, doc.y, { width });
  doc.y += 4;

  content.depositTerms.forEach((term, idx) => {
    const h = doc
      .font("Helvetica")
      .fontSize(9)
      .heightOfString(`${idx + 1}. ${term}`, { width: width - 8 });
    ensureSpace(doc, h + 6);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.inkPrimary)
      .text(`${idx + 1}. ${term}`, x + 4, doc.y, { width: width - 8, lineGap: 2 });
    doc.y += 5;
  });

  ensureSpace(doc, 22);
  doc
    .font("Helvetica-Bold")
    .fontSize(9)
    .fillColor(COLORS.forest)
    .text(
      `Batas waktu kabar pindah keluar: minimal ${content.noticeDaysLabel} sebelum berhenti sewa.`,
      x + 4,
      doc.y + 2,
      { width: width - 8 }
    );
  doc.y += 16;

  drawSignatureBlock(doc, ctx, "Disepakati pada tanggal: .... / .... / 20....");
}

function renderHouseRulesPdf(
  doc: PDFKit.PDFDocument,
  ctx: BonusKosContext,
  content: HouseRulesBonusContent
): void {
  drawDocumentHeader(
    doc,
    `Tata Tertib & Kesepakatan Sewa — ${ctx.kosName}`,
    ctx,
    "Pedoman tinggal bersama agar seluruh penghuni merasa aman dan saling menghormati."
  );

  const x = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const utilityLabel =
    ctx.utilityModel === "MASUK_SEWA"
      ? "Listrik Masuk Harga Sewa"
      : "Listrik Token (Token Mandiri)";

  const boxY = doc.y;
  doc.roundedRect(x, boxY, width, 86, 8).fillAndStroke(COLORS.surface, COLORS.border);
  const summaryRows = [
    `Nama Penghuni / Kamar : ........................................  / Kamar No. .......`,
    `Sistem Listrik Kos    : ${utilityLabel}`,
    `Jam Tenang Malam      : ${content.quietHour}       Batas Jam Tamu : ${content.guestCurfew}`,
    `Biaya Tamu Menginap   : ${content.overnightFee || "Sesuai kesepakatan"}       Kabar Pindah : min. ${content.noticeDaysLabel}`,
  ];
  let sy = boxY + 11;
  for (const row of summaryRows) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.inkPrimary)
      .text(row, x + 12, sy, { width: width - 24 });
    sy += 17;
  }
  doc.y = boxY + 98;

  content.rules.forEach((rule, idx) => {
    const titleStr = `${idx + 1}. ${rule.title}`;
    const bodyH = doc
      .font("Helvetica")
      .fontSize(9.5)
      .heightOfString(rule.body, { width: width - 12 });
    ensureSpace(doc, bodyH + 28);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(COLORS.forest)
      .text(titleStr, x, doc.y, { width });
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.inkPrimary)
      .text(rule.body, x + 12, doc.y + 2, { width: width - 12, lineGap: 2 });
    doc.y += 10;
  });

  ensureSpace(doc, 40);
  doc
    .font("Helvetica-Bold")
    .fontSize(10)
    .fillColor(COLORS.inkPrimary)
    .text("Pernyataan Penghuni", x, doc.y + 4, { width });
  doc
    .font("Helvetica")
    .fontSize(9.5)
    .fillColor(COLORS.inkPrimary)
    .text(
      `Saya sudah membaca, memahami, dan bersedia mematuhi seluruh tata tertib di atas selama menempati kamar di ${ctx.kosName}.`,
      x,
      doc.y + 3,
      { width, lineGap: 2 }
    );
  doc.y += 12;

  const cityPrefix = content.cityName.trim() || "....................";
  drawSignatureBlock(doc, ctx, `${cityPrefix}, .... / .... / 20....`);
}

function renderElectronicsGuidePdf(
  doc: PDFKit.PDFDocument,
  ctx: BonusKosContext,
  content: ElectronicsGuideBonusContent
): void {
  drawDocumentHeader(
    doc,
    "Panduan Hitung Cas Elektronik & Penyesuaian Tarif Sewa",
    ctx,
    "Patokan praktis bagi pemilik kos untuk menghitung biaya alat tambahan dan menyampaikan kenaikan tarif."
  );

  const x = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  // Kotak rumus + catatan tarif
  const noteH = doc
    .font("Helvetica")
    .fontSize(9)
    .heightOfString(content.tariffReferenceNote, { width: width - 24 });
  const boxH = Math.ceil(noteH) + 38;
  ensureSpace(doc, boxH + 10);
  const by = doc.y;
  doc.roundedRect(x, by, width, boxH, 8).fillAndStroke(COLORS.surface, COLORS.border);
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor(COLORS.forest)
    .text(
      "Rumus Praktis = (Daya Alat kWh) x (Jam Nyala/Hari x 30) x Tarif PLN/kWh",
      x + 12,
      by + 10,
      { width: width - 24 }
    );
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(COLORS.inkSecondary)
    .text(content.tariffReferenceNote, x + 12, by + 26, {
      width: width - 24,
      lineGap: 2,
    });
  doc.y = by + boxH + 14;

  // Tabel patokan cas elektronik
  ensureSpace(doc, 40);
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(COLORS.inkPrimary)
    .text("Tabel Acuan Cas Elektronik Bulanan", x, doc.y, { width });
  doc.y += 6;

  const colW = [165, 185, width - 350];
  const drawFeeHeader = () => {
    ensureSpace(doc, 32);
    const hy = doc.y;
    doc.rect(x, hy, width, 22).fill(COLORS.forest);
    ["Perangkat Tambahan", "Perkiraan Pemakaian", "Rekomendasi Cas"].forEach(
      (label, i) => {
        const offsetX = colW.slice(0, i).reduce((a, b) => a + b, 0);
        doc
          .font("Helvetica-Bold")
          .fontSize(8.5)
          .fillColor(COLORS.white)
          .text(label, x + offsetX + 6, hy + 6, { width: colW[i]! - 12 });
      }
    );
    doc.y = hy + 22;
  };

  drawFeeHeader();

  content.electronicFees.forEach((fee, idx) => {
    const h1 = doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .heightOfString(fee.device, { width: colW[0]! - 12 });
    const h2 = doc
      .font("Helvetica")
      .fontSize(8.5)
      .heightOfString(fee.usageEstimate || "-", { width: colW[1]! - 12 });
    const h3 = doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .heightOfString(fee.recommendedFee, { width: colW[2]! - 12 });
    const rowH = Math.max(22, Math.ceil(Math.max(h1, h2, h3)) + 10);

    if (doc.y + rowH > doc.page.height - 52) {
      doc.addPage();
      drawFeeHeader();
    }

    const ry = doc.y;
    if (idx % 2 === 1) {
      doc.rect(x, ry, width, rowH).fill(COLORS.surface);
    }
    doc
      .rect(x, ry, width, rowH)
      .lineWidth(0.5)
      .strokeColor(COLORS.border)
      .stroke();

    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor(COLORS.inkPrimary)
      .text(fee.device, x + 6, ry + 6, { width: colW[0]! - 12 });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(COLORS.inkSecondary)
      .text(fee.usageEstimate || "-", x + colW[0]! + 6, ry + 6, {
        width: colW[1]! - 12,
      });
    doc
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .fillColor(COLORS.forest)
      .text(fee.recommendedFee, x + colW[0]! + colW[1]! + 6, ry + 6, {
        width: colW[2]! - 12,
      });

    doc.y = ry + rowH;
  });

  doc.y += 16;

  // Tips penyesuaian tarif
  ensureSpace(doc, 34);
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(COLORS.inkPrimary)
    .text("Cara Menyesuaikan Harga Sewa dengan Baik", x, doc.y, { width });
  doc.y += 6;

  content.tips.forEach((tip, idx) => {
    const h = doc
      .font("Helvetica")
      .fontSize(9)
      .heightOfString(tip.detail, { width: width - 12 });
    ensureSpace(doc, h + 24);
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor(COLORS.forest)
      .text(`${idx + 1}. ${tip.title}`, x, doc.y, { width });
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.inkPrimary)
      .text(tip.detail, x + 12, doc.y + 2, { width: width - 12, lineGap: 2 });
    doc.y += 8;
  });

  doc.y += 8;
  ensureSpace(doc, 34);
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(COLORS.inkPrimary)
    .text("Contoh Pesan WhatsApp Siap Pakai", x, doc.y, { width });
  doc.y += 8;

  for (const tpl of content.waTemplates) {
    const msgH = doc
      .font("Helvetica")
      .fontSize(9)
      .heightOfString(tpl.message, { width: width - 24 });
    const cardH = Math.ceil(msgH) + 34;
    ensureSpace(doc, cardH + 8);
    const cy = doc.y;
    doc
      .roundedRect(x, cy, width, cardH, 8)
      .fillAndStroke(COLORS.surface, COLORS.border);
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor(COLORS.forest)
      .text(tpl.title, x + 12, cy + 10, { width: width - 24 });
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.inkPrimary)
      .text(tpl.message, x + 12, cy + 25, {
        width: width - 24,
        lineGap: 2,
      });
    doc.y = cy + cardH + 10;
  }
}

export async function generateBonusPdfBuffer(
  slug: BonusSlug,
  ctx: BonusKosContext,
  content: BonusContent
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 40,
      compress: true,
      info: {
        Title: `${slug} — ${ctx.kosName}`,
        Author: ctx.kosName,
        Creator: "BantuKos",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    switch (slug) {
      case "checklist-serah-terima-kamar":
        renderChecklistPdf(doc, ctx, content as ChecklistBonusContent);
        break;
      case "tata-tertib-perjanjian-kos":
        renderHouseRulesPdf(doc, ctx, content as HouseRulesBonusContent);
        break;
      case "panduan-cas-elektronik-penyesuaian-sewa":
        renderElectronicsGuidePdf(
          doc,
          ctx,
          content as ElectronicsGuideBonusContent
        );
        break;
    }

    ensureSpace(doc, 24);
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(COLORS.inkSecondary)
      .text(
        "Dokumen ini disediakan & disesuaikan melalui aplikasi BantuKos.",
        doc.page.margins.left,
        doc.y + 6,
        {
          width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
        }
      );

    doc.end();
  });
}
