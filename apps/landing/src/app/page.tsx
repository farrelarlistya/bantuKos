import fs from "fs";
import path from "path";
import { LandingPageClient } from "@/components/LandingPageClient";
import { fetchPromoStatus, getAppBaseUrl } from "@/lib/bantukos-api";
import type { VariantId } from "@/lib/content";
import { isBonusesFeatureEnabled } from "@/lib/features";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ v?: string }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const variant: VariantId = params.v === "b" ? "b" : "a";
  const initialPromoStatus = await fetchPromoStatus();
  const whatsappCs = process.env.NEXT_PUBLIC_WHATSAPP_CS || "6285748223770";
  const appLoginUrl = `${getAppBaseUrl()}/masuk`;

  const finalVideoPath = path.join(
    process.cwd(),
    "public",
    "video",
    "finalVideoHero.mp4"
  );
  const demoVideoSrc = fs.existsSync(finalVideoPath)
    ? "/video/finalVideoHero.mp4"
    : null;

  const serverNowMs = Date.now();
  const bonusesEnabled = isBonusesFeatureEnabled();

  return (
    <LandingPageClient
      variant={variant}
      initialPromoStatus={initialPromoStatus}
      whatsappCs={whatsappCs}
      appLoginUrl={appLoginUrl}
      hasDemoVideo={Boolean(demoVideoSrc)}
      demoVideoSrc={demoVideoSrc}
      serverNowMs={serverNowMs}
      bonusesEnabled={bonusesEnabled}
    />
  );
}
