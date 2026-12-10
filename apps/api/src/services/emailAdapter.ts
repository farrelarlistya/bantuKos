export interface SimulatedEmailRecord {
  id: string;
  purpose: "ACTIVATION" | "RECOVERY";
  to: string;
  recipientName: string;
  subject: string;
  actionUrl: string;
  sentAtIso: string;
}

export interface SendMagicLinkEmailInput {
  to: string;
  recipientName: string;
  whatsapp: string;
  purpose: "ACTIVATION" | "RECOVERY";
  actionUrl: string;
  planLabel?: string;
  orderCode?: string;
  includesBonus?: boolean;
  landingBaseUrl?: string;
}

export interface EmailAdapter {
  sendMagicLinkEmail(input: SendMagicLinkEmailInput): Promise<SimulatedEmailRecord>;
  getRecentSimulatedEmails(): SimulatedEmailRecord[];
  clearSimulatedEmails(): void;
}

class LocalEmailAdapter implements EmailAdapter {
  private recent: SimulatedEmailRecord[] = [];

  async sendMagicLinkEmail(
    input: SendMagicLinkEmailInput
  ): Promise<SimulatedEmailRecord> {
    const subject =
      input.purpose === "ACTIVATION"
        ? input.orderCode
          ? `Akses BantuKos Anda Aktif (${input.orderCode})`
          : "Akses BantuKos Anda Aktif — Masuk & Atur PIN"
        : "Tautan Masuk BantuKos (Pemulihan PIN)";

    const record: SimulatedEmailRecord = {
      id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      purpose: input.purpose,
      to: input.to,
      recipientName: input.recipientName,
      subject,
      actionUrl: input.actionUrl,
      sentAtIso: new Date().toISOString(),
    };

    this.recent = [record, ...this.recent].slice(0, 15);

    const provider = (process.env.EMAIL_PROVIDER || "SIMULATION").toUpperCase();
    const apiKey = process.env.RESEND_API_KEY?.trim();

    if (provider === "RESEND" && apiKey) {
      const fromEmail =
        process.env.RESEND_FROM_EMAIL || "BantuKos <halo@bantukos.example>";
      const intro =
        input.purpose === "ACTIVATION"
          ? `<p>Pembayaran <strong>${input.planLabel || "paket BantuKos"}</strong> Anda sudah diterima. Nomor WhatsApp terdaftar: <strong>${input.whatsapp}</strong>.</p><p>Klik tombol di bawah untuk langsung masuk ke BantuKos dan mengatur PIN 6 angka pribadi Anda:</p>`
          : `<p>Kami menerima permintaan pemulihan akses untuk akun WhatsApp <strong>${input.whatsapp}</strong>.</p><p>Klik tombol di bawah untuk langsung masuk dan mengatur PIN 6 angka baru Anda:</p>`;

      const buttonText =
        input.purpose === "ACTIVATION"
          ? "Masuk & Aktifkan BantuKos"
          : "Masuk & Atur PIN Baru";

      const bonusSection =
        input.purpose === "ACTIVATION" &&
        input.includesBonus &&
        input.orderCode &&
        input.landingBaseUrl
          ? `
            <p style="margin-top:20px;"><strong>3 Panduan Bonus Siap Pakai Anda:</strong></p>
            <ul>
              <li><a href="${input.landingBaseUrl}/api/bonus/checklist-serah-terima-kamar?order=${encodeURIComponent(input.orderCode)}">Checklist Serah Terima Kamar Anti Debat Deposit</a></li>
              <li><a href="${input.landingBaseUrl}/api/bonus/tata-tertib-perjanjian-kos?order=${encodeURIComponent(input.orderCode)}">Draf Tata Tertib dan Perjanjian Sewa Kos 1 Halaman</a></li>
              <li><a href="${input.landingBaseUrl}/api/bonus/panduan-cas-elektronik-penyesuaian-sewa?order=${encodeURIComponent(input.orderCode)}">Panduan Hitung Cas Elektronik dan Penyesuaian Tarif Sewa</a></li>
            </ul>
          `
          : "";

      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [input.to],
            subject,
            html: `
              <div style="font-family: sans-serif; color: #181614; line-height: 1.6; max-width: 520px;">
                <h2>Halo ${input.recipientName}</h2>
                ${intro}
                <p><a href="${input.actionUrl}" style="display:inline-block;padding:12px 24px;background:#1e4d3b;color:#ffffff;text-decoration:none;border-radius:9999px;font-weight:600;">${buttonText}</a></p>
                ${bonusSection}
                <p style="font-size:13px;color:#5a544c;">Tautan ini hanya berlaku satu kali pakai.</p>
              </div>
            `,
          }),
        });
      } catch (err) {
        console.warn("[BantuKos EmailAdapter] Gagal mengirim via Resend:", err);
      }
    } else {
      console.info("[BantuKos Simulated Email]", {
        purpose: record.purpose,
        to: record.to,
        actionUrl: record.actionUrl,
      });
    }

    return record;
  }

  getRecentSimulatedEmails(): SimulatedEmailRecord[] {
    return this.recent;
  }

  clearSimulatedEmails(): void {
    this.recent = [];
  }
}

export const emailAdapter: EmailAdapter = new LocalEmailAdapter();
