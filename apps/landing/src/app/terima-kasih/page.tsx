import Link from "next/link";
import { TerimaKasihClient } from "@/components/TerimaKasihClient";
import { fetchLandingOrder } from "@/lib/bantukos-api";
import { isBonusesFeatureEnabled } from "@/lib/features";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ order?: string; simulasi?: string }>;
}

export default async function TerimaKasihPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const orderCode = (params.order || "").trim();
  const isSimulation = params.simulasi === "1";
  const whatsappCs = process.env.NEXT_PUBLIC_WHATSAPP_CS || "6285748223770";
  const bonusesEnabled = isBonusesFeatureEnabled();

  let order = null;
  if (orderCode) {
    try {
      order = await fetchLandingOrder(orderCode);
    } catch {
      order = null;
    }
  }

  if (!order) {
    return (
      <main className="mx-auto max-w-[640px] px-4 py-12">
        <div className="rounded-2xl border border-[#d7e2dc] bg-white p-6 text-center">
          <h1 className="text-xl font-bold text-[#13221b]">
            Pesanan Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-[#475a51]">
            Pastikan Anda membuka halaman ini langsung setelah menyelesaikan
            pembayaran QRIS.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-[#15803d] px-5 py-3 text-sm font-bold text-white"
          >
            Kembali ke Halaman Utama
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[640px] px-4 py-8 sm:px-6 sm:py-12">
      <TerimaKasihClient
        orderCode={order.orderCode}
        name={order.buyerName}
        whatsapp={order.buyerWhatsapp}
        planLabel={order.planLabel}
        amount={order.amount}
        status={order.status}
        hasBonus={bonusesEnabled && order.hasBonus}
        hasPin={order.hasPin}
        isExistingAccount={order.isExistingAccount}
        activationUrl={order.activationUrl}
        loginUrl={order.loginUrl}
        isSimulation={isSimulation}
        whatsappCs={whatsappCs}
        variant={order.variant}
      />
    </main>
  );
}
