import PDFDocument from "pdfkit";
import {
  formatDateId,
  formatMonthYearId,
  formatRupiah,
  getUtilityReceiptNote,
  type UtilityModel,
} from "@bantukos/shared";

export interface ReceiptPdfInput {
  receiptCode: string;
  kosName: string;
  kosAddress: string;
  ownerName?: string;
  utilityModel?: UtilityModel;
  tenantName: string;
  roomCode: string;
  billingPeriod: string;
  amount: number;
  status: "PAID" | "VOIDED";
  paidAt: Date;
  voidedAt: Date | null;
  voidReason: string | null;
  verificationUrl: string;
}

const COLORS = {
  bgWarm: "#f7f4ee",
  cardWhite: "#ffffff",
  inkPrimary: "#181614",
  inkSecondary: "#5a544c",
  borderLedger: "#ded7cb",
  forest: "#1e4d3b",
  forestSoft: "#eaf3ef",
  danger: "#9a3d20",
  dangerSoft: "#fdf1ed",
  darkHero: "#181614",
  champagne: "#dec08f",
} as const;

/**
 * Menghasilkan file PDF Kuitansi Resmi ukuran A5 vertikal (420 x 595 pt) < 100 KB.
 * Dipakai seragam oleh endpoint pemilik dan endpoint kuitansi publik (FR-09, FR-10, NFR-05).
 */
export async function generateReceiptPdfBuffer(input: ReceiptPdfInput): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: [420, 595],
      margin: 28,
      compress: true,
      info: {
        Title: `Kuitansi ${input.receiptCode} — ${input.kosName}`,
        Author: input.kosName,
        Subject: `Tanda Terima Pembayaran Sewa Kamar ${input.roomCode}`,
        Creator: "BantuKos",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = 420;
    const margin = 28;
    const contentWidth = pageWidth - margin * 2;
    const isVoided = input.status === "VOIDED";

    // Latar hangat halus di tepi halaman
    doc.rect(0, 0, pageWidth, 595).fill(COLORS.bgWarm);

    // Lembar kartu kuitansi putih bersih
    const cardX = 20;
    const cardY = 20;
    const cardW = pageWidth - 40;
    const cardH = 555;
    doc
      .roundedRect(cardX, cardY, cardW, cardH, 16)
      .fillAndStroke(COLORS.cardWhite, COLORS.borderLedger);

    // Garis aksen atas sesuai status
    doc
      .save()
      .roundedRect(cardX, cardY, cardW, 8, 4)
      .fill(isVoided ? COLORS.danger : COLORS.forest)
      .restore();

    const innerX = cardX + 22;
    const innerW = cardW - 44;
    let cursorY = cardY + 28;

    // 1. Kepala: Nama Kos + Alamat + Cap LUNAS / DIBATALKAN
    const stampW = isVoided ? 104 : 74;
    const stampH = 26;
    const stampX = innerX + innerW - stampW;
    const stampY = cursorY + 2;

    doc
      .roundedRect(stampX, stampY, stampW, stampH, 13)
      .fillAndStroke(
        isVoided ? COLORS.dangerSoft : COLORS.forestSoft,
        isVoided ? COLORS.danger : COLORS.forest
      );

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(isVoided ? COLORS.danger : COLORS.forest)
      .text(isVoided ? "DIBATALKAN" : "LUNAS", stampX, stampY + 8, {
        width: stampW,
        align: "center",
      });

    const titleMaxW = innerW - stampW - 12;
    doc
      .font("Helvetica-Bold")
      .fontSize(17)
      .fillColor(COLORS.inkPrimary)
      .text(input.kosName, innerX, cursorY, { width: titleMaxW });

    cursorY = doc.y + 4;

    if (input.kosAddress.trim()) {
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .fillColor(COLORS.inkSecondary)
        .text(input.kosAddress.trim(), innerX, cursorY, { width: titleMaxW });
      cursorY = doc.y + 6;
    }

    cursorY = Math.max(cursorY, stampY + stampH + 8);

    doc
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .fillColor(isVoided ? COLORS.danger : COLORS.forest)
      .text("Tanda Terima Pembayaran Sewa", innerX, cursorY, { width: innerW });

    cursorY = doc.y + 3;

    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.inkSecondary)
      .text(getUtilityReceiptNote(input.utilityModel), innerX, cursorY, {
        width: innerW,
      });

    cursorY = doc.y + 10;

    // Pembatas kepala
    doc
      .moveTo(innerX, cursorY)
      .lineTo(innerX + innerW, cursorY)
      .lineWidth(1)
      .strokeColor(COLORS.borderLedger)
      .stroke();

    cursorY += 16;

    // 2. Rincian Pembayaran
    const rows: Array<{ label: string; value: string; bold?: boolean }> = [
      { label: "Nomor Kuitansi", value: input.receiptCode, bold: true },
      { label: "Nama Penghuni", value: input.tenantName, bold: true },
      { label: "Nomor Kamar", value: `Kamar ${input.roomCode}` },
      { label: "Periode Sewa", value: formatMonthYearId(input.billingPeriod) },
      { label: "Tanggal Catat", value: formatDateId(input.paidAt) },
    ];

    for (const row of rows) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(COLORS.inkSecondary)
        .text(row.label, innerX, cursorY, { width: 120 });

      doc
        .font(row.bold ? "Helvetica-Bold" : "Helvetica")
        .fontSize(10.5)
        .fillColor(COLORS.inkPrimary)
        .text(row.value, innerX + 122, cursorY, {
          width: innerW - 122,
          align: "right",
        });

      cursorY = Math.max(doc.y + 8, cursorY + 24);
      doc
        .moveTo(innerX, cursorY - 4)
        .lineTo(innerX + innerW, cursorY - 4)
        .lineWidth(0.5)
        .strokeColor("#f0ece4")
        .stroke();
    }

    cursorY += 10;

    // 3. Kotak Total Diterima
    const totalBoxH = 66;
    doc
      .roundedRect(innerX, cursorY, innerW, totalBoxH, 12)
      .fill(isVoided ? COLORS.dangerSoft : COLORS.darkHero);

    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(isVoided ? COLORS.danger : "#c8c0b4")
      .text(isVoided ? "Nominal Tercatat (Dibatalkan)" : "Total Diterima", innerX + 16, cursorY + 13, {
        width: innerW - 32,
      });

    doc
      .font("Helvetica-Bold")
      .fontSize(22)
      .fillColor(isVoided ? COLORS.danger : COLORS.champagne)
      .text(formatRupiah(input.amount), innerX + 16, cursorY + 30, {
        width: innerW - 32,
        align: "right",
      });

    cursorY += totalBoxH + 16;

    // 4. Catatan Pembatalan (Khusus VOIDED)
    if (isVoided) {
      const reasonText = input.voidReason?.trim() || "Catatan dibatalkan oleh pemilik kos.";
      const voidDateText = input.voidedAt ? formatDateId(input.voidedAt) : "-";
      const voidBoxH = 62;

      doc
        .roundedRect(innerX, cursorY, innerW, voidBoxH, 10)
        .fillAndStroke(COLORS.dangerSoft, COLORS.danger);

      doc
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .fillColor(COLORS.danger)
        .text(`Kuitansi Dibatalkan · ${voidDateText}`, innerX + 12, cursorY + 10, {
          width: innerW - 24,
        });

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.inkPrimary)
        .text(`Alasan: ${reasonText}`, innerX + 12, cursorY + 26, {
          width: innerW - 24,
          height: 30,
          ellipsis: true,
        });

      cursorY += voidBoxH + 14;
    } else {
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .fillColor(COLORS.inkSecondary)
        .text(
          "Simpan tanda terima ini sebagai bukti resmi pelunasan sewa kamar untuk periode tersebut.",
          innerX,
          cursorY,
          { width: innerW, lineGap: 3 }
        );
      cursorY = doc.y + 16;
    }

    // Pengesahan singkat pemilik bila ada
    if (input.ownerName?.trim()) {
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.inkSecondary)
        .text("Pengelola Kos,", innerX, cursorY, { width: innerW, align: "right" });
      doc
        .font("Helvetica-Bold")
        .fontSize(10.5)
        .fillColor(COLORS.inkPrimary)
        .text(input.ownerName.trim(), innerX, doc.y + 3, {
          width: innerW,
          align: "right",
        });
    }

    // 5. Kaki Halaman
    const footerY = cardY + cardH - 54;
    doc
      .moveTo(innerX, footerY)
      .lineTo(innerX + innerW, footerY)
      .lineWidth(0.75)
      .strokeColor(COLORS.borderLedger)
      .stroke();

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(COLORS.inkPrimary)
      .text("Dicatat lewat BantuKos", innerX, footerY + 10, { width: innerW });

    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(COLORS.inkSecondary)
      .text(`Cek keabsahan: ${input.verificationUrl}`, innerX, footerY + 24, {
        width: innerW,
        ellipsis: true,
      });

    doc.end();
  });
}
