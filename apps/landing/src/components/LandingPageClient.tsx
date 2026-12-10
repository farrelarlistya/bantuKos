"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, MessageCircle, ShieldCheck } from "lucide-react";
import { MotionConfig } from "motion/react";
import {
  BENEFITS_SECTION,
  BONUSES_SECTION,
  BRAND_NAME,
  GUARANTEE_COPY,
  HEADLINE_VARIANTS,
  PROBLEMS_SECTION,
  SOCIAL_PROOF_SECTION,
  SOLUTIONS_SECTION,
  UTILITY_MODELS,
  VIDEO_SECTION,
  formatRupiah,
  getDeliverablesRecap,
  getPricingPlans,
  type CtaPosition,
  type HighlightSegment,
  type PlanId,
  type VariantId,
} from "@/lib/content";
import type { PromoStatusResponse } from "@bantukos/shared";
import { trackCustomEvent, trackMetaEvent } from "@/lib/tracking";
import { CheckoutModal } from "./CheckoutModal";
import { FaqAccordion } from "./FaqAccordion";
import { HeroDemoPlayer } from "./HeroDemoPlayer";
import {
  DarkSpotlightCard,
  ParallaxBackdrop,
  ScrollProgressBar,
  SectionReveal,
  StaggerGroup,
  StaggerItem,
} from "./MotionPrimitives";
import { PromoScarcityBlock } from "./PromoScarcityBlock";
import { ProofGallery } from "./ProofGallery";
import { SolutionPhoneVector } from "./VectorMockups";

interface Props {
  variant: VariantId;
  initialPromoStatus: PromoStatusResponse;
  whatsappCs: string;
  appLoginUrl: string;
  hasDemoVideo: boolean;
  demoVideoSrc?: string | null;
  serverNowMs: number;
  bonusesEnabled: boolean;
}

function renderHighlightedSegments(
  segments: HighlightSegment[],
  highlightClassName: string
) {
  return segments.map((seg, idx) =>
    seg.highlight ? (
      <span key={idx} className={highlightClassName}>
        {seg.text}
      </span>
    ) : (
      <span key={idx}>{seg.text}</span>
    )
  );
}

export function LandingPageClient({
  variant,
  initialPromoStatus,
  whatsappCs,
  appLoginUrl,
  hasDemoVideo,
  demoVideoSrc,
  serverNowMs,
  bonusesEnabled,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalPlan, setModalPlan] = useState<PlanId>("annual");
  const [modalCtaPos, setModalCtaPos] = useState<CtaPosition>("cta_3_scarcity");

  const activeHeadline = HEADLINE_VARIANTS[variant];
  const plans = getPricingPlans(initialPromoStatus.promoActive, bonusesEnabled);
  const deliverablesRecap = getDeliverablesRecap(bonusesEnabled);

  useEffect(() => {
    trackMetaEvent("ViewContent", {
      content_name: `${BRAND_NAME} Landing Page`,
      variant,
    });

    let sent50 = false;
    let sent80 = false;

    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = (window.scrollY / docHeight) * 100;
      if (!sent50 && pct >= 50) {
        sent50 = true;
        trackCustomEvent("ScrollDepth", { depth: 50, variant });
      }
      if (!sent80 && pct >= 80) {
        sent80 = true;
        trackCustomEvent("ScrollDepth", { depth: 80, variant });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

  function openCheckout(ctaPos: CtaPosition, plan: PlanId = "annual") {
    setModalCtaPos(ctaPos);
    setModalPlan(plan);
    setModalOpen(true);
  }

  const waCsHref = `https://wa.me/${whatsappCs}?text=${encodeURIComponent(
    `Halo tim ${BRAND_NAME}, saya pemilik kos ingin berkonsultasi terkait aplikasi ${BRAND_NAME} ini.`
  )}`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#faf9f6] text-[#181614]">
        <ScrollProgressBar />

        {/* Header editorial minimalis */}
        <header className="sticky top-0 z-40 border-b border-[#e3dfd6] bg-[#faf9f6]">
          <div className="mx-auto flex w-full max-w-[1160px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <a href="#top" className="flex shrink-0 items-center whitespace-nowrap">
              <Image
                src="/images/bantukos-wordmark.png"
                alt={BRAND_NAME}
                width={1007}
                height={251}
                priority
                className="h-8 w-auto object-contain sm:h-9"
              />
            </a>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <a
                href={appLoginUrl}
                className="inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-[#e3dfd6] bg-white px-3.5 py-2 text-xs font-medium text-[#181614] transition-colors hover:bg-[#f2efe9] sm:text-[13px]"
              >
                Masuk
              </a>

              <a
                href={waCsHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackMetaEvent("Contact", {
                    source: "header_wa_cs",
                    variant,
                  })
                }
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1e4d3b] px-4 py-2 text-xs font-medium text-white shadow-[0_2px_10px_-3px_rgba(30,77,59,0.45)] transition-all duration-200 hover:-translate-y-px hover:bg-[#173d2f] active:translate-y-0 sm:text-[13px]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Tanya Lewat WhatsApp
              </a>
            </div>
          </div>
        </header>

        <main id="top">
          {/* BAGIAN 1: HERO ARSITEKTURAL (OBSIDIAN ESPRESSO + ASET FOTO KOS ASLI) */}
          <section
            aria-labelledby="hero-heading"
            className="bg-dark-editorial relative mx-3 mt-3 overflow-hidden rounded-2xl border border-[#2a2520] py-12 text-white shadow-editorial-lg sm:mx-6 sm:mt-5 sm:rounded-[28px] sm:py-16 lg:mx-auto lg:w-[calc(100%-3rem)] lg:max-w-[1320px] lg:py-20"
          >
            <ParallaxBackdrop>
              <Image
                src="/images/bg-hero-courtyard.jpg"
                alt=""
                fill
                priority
                sizes="(max-width: 1320px) 100vw, 1320px"
                className="object-cover object-center opacity-[0.42]"
              />
            </ParallaxBackdrop>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#141210]/94 via-[#141210]/78 to-[#141210]/50"
            />

            <div className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-6">
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                <div className="lg:col-span-6">
                  <h1
                    id="hero-heading"
                    className="font-display text-[32px] font-medium leading-[1.1] tracking-[-0.035em] text-white sm:text-[44px] lg:text-[50px]"
                  >
                    {renderHighlightedSegments(activeHeadline.headline, "font-semibold text-[#f5c763]")}
                  </h1>
                  <p className="mt-5 max-w-lg text-[16px] leading-[1.65] text-[#d6d0c7] sm:text-[17.5px]">
                    {activeHeadline.subheadline}
                  </p>

                  <div className="mt-8 border-t border-white/15 pt-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#d6d0c7]">
                      <span className="font-medium text-white">Cocok untuk sistem kos:</span>
                      {UTILITY_MODELS.map((model) => (
                        <span
                          key={model}
                          className="rounded-md border border-white/20 bg-white/[0.06] px-2.5 py-1 font-medium text-[#f5f3ee]"
                        >
                          {model}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Galeri asimetris menampilkan foto asli bangunan, koridor, dan kamar kos Indonesia */}
                <div className="lg:col-span-6">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="relative col-span-7 aspect-[3/4] overflow-hidden rounded-xl border border-white/15 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.65)]">
                      <Image
                        src="/images/kos-koridor-utama.jpg"
                        alt="Bangunan rumah kos modern bertingkat di Indonesia dengan koridor pintu kamar bernomor dan pencahayaan hangat"
                        fill
                        priority
                        sizes="(max-width: 1024px) 58vw, 320px"
                        className="object-cover object-[center_72%]"
                      />
                    </div>
                    <div className="col-span-5 flex flex-col gap-3">
                      <div className="relative flex-1 overflow-hidden rounded-xl border border-white/15 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.65)]">
                        <Image
                          src="/images/kos-atrium-hangat.jpg"
                          alt="Area atrium dan lobi rumah kos bertingkat bernuansa hangat dengan tanaman hijau"
                          fill
                          priority
                          sizes="(max-width: 1024px) 42vw, 240px"
                          className="object-cover object-[center_55%]"
                        />
                      </div>
                      <div className="relative flex-1 overflow-hidden rounded-xl border border-white/15 shadow-[0_14px_32px_-16px_rgba(0,0,0,0.65)]">
                        <Image
                          src="/images/kos-koridor-tanaman.jpg"
                          alt="Lorong lantai atas rumah kos modern bertingkat dengan tanaman gantung dan deretan pintu kamar"
                          fill
                          priority
                          sizes="(max-width: 1024px) 42vw, 240px"
                          className="object-cover object-[center_55%]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BAGIAN 2: VIDEO SHOWCASE (CARD ARSITEKTURAL ALABASTER) */}
          <section
            id="video-demo"
            aria-labelledby="video-intro-heading"
            className="mx-3 my-5 rounded-2xl border border-[#e3dfd6] bg-[#f2efe9] py-12 shadow-[0_8px_24px_-16px_rgba(20,18,16,0.1)] sm:mx-6 sm:my-7 sm:rounded-[28px] sm:py-16 lg:mx-auto lg:my-8 lg:w-[calc(100%-3rem)] lg:max-w-[1320px]"
          >
            <SectionReveal className="mx-auto w-full max-w-[1000px] px-4 sm:px-6">
              <div className="rounded-2xl border border-[#e3dfd6] bg-[#faf9f6] p-5 shadow-editorial sm:p-8 lg:p-10">
                <h2
                  id="video-intro-heading"
                  className="font-display mx-auto mb-6 max-w-xl text-center text-[24px] font-medium leading-[1.2] tracking-[-0.03em] text-[#181614] sm:mb-7 sm:text-[32px]"
                >
                  {VIDEO_SECTION.introPrefix}
                  <span className="font-semibold text-[#a8520b]">
                    {VIDEO_SECTION.introHighlight}
                  </span>
                  {VIDEO_SECTION.introSuffix}
                </h2>

                <div className="rounded-2xl border border-[#e3dfd6] bg-white p-2 shadow-editorial-lg sm:p-3">
                  <HeroDemoPlayer
                    hasDemoVideo={hasDemoVideo}
                    demoVideoSrc={demoVideoSrc}
                  />
                </div>

                <p className="mx-auto mt-5 text-center text-[14.5px] leading-[1.65] text-[#625c54] sm:text-[15px] lg:whitespace-nowrap">
                  {VIDEO_SECTION.caption}
                </p>
              </div>
            </SectionReveal>
          </section>

          {/* BAGIAN 3: PROBLEMS (KARTU KACA FROSTED ALA THE DIFFERENCE IS IN THE DETAILS) */}
          <section
            id="masalah"
            aria-labelledby="problems-heading"
            className="bg-dark-editorial relative mx-3 my-5 overflow-hidden rounded-2xl border border-[#2a2520] py-16 text-white shadow-editorial-lg sm:mx-6 sm:my-7 sm:rounded-[28px] lg:mx-auto lg:my-8 lg:w-[calc(100%-3rem)] lg:max-w-[1320px] lg:py-24"
          >
            <ParallaxBackdrop>
              <Image
                src="/images/bg-masalah-kamar.jpg"
                alt=""
                fill
                sizes="(max-width: 1320px) 100vw, 1320px"
                className="object-cover object-center opacity-[0.62]"
              />
            </ParallaxBackdrop>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#141210]/68 via-[#141210]/34 to-[#141210]/74"
            />

            <SectionReveal className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-6">
              <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
                <h2
                  id="problems-heading"
                  className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-white sm:text-[38px] lg:col-span-7"
                >
                  {renderHighlightedSegments(PROBLEMS_SECTION.heading, "font-semibold text-[#f5c763]")}
                </h2>

                <p className="border-l-2 border-[#f5c763]/70 pl-4 text-[15.5px] font-medium leading-[1.6] text-[#d6d0c7] lg:col-span-5">
                  {PROBLEMS_SECTION.closing}
                </p>
              </div>

              <StaggerGroup className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-6 lg:gap-y-8 lg:pb-4">
                {PROBLEMS_SECTION.items.map((segments, idx) => {
                  const placementClass =
                    idx === 0
                      ? "lg:col-span-2"
                      : idx === 1
                        ? "lg:col-span-2 lg:translate-y-4"
                        : idx === 2
                          ? "lg:col-span-2"
                          : idx === 3
                            ? "lg:col-span-2 lg:col-start-2"
                            : "md:col-span-2 md:mx-auto md:w-full md:max-w-[calc(50%-0.75rem)] lg:col-span-2 lg:col-start-4 lg:max-w-none lg:translate-y-4";

                  return (
                    <StaggerItem key={idx} className={placementClass}>
                      <DarkSpotlightCard className="h-full p-6 sm:p-7">
                        <span className="font-receipt-mono inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-[#141210] shadow-sm">
                          0{idx + 1}
                        </span>
                        <p className="mt-5 text-[16px] font-medium leading-[1.65] text-white/95">
                          {renderHighlightedSegments(
                            segments,
                            "font-semibold text-[#f5c763] underline decoration-[#f5c763]/55 decoration-2 underline-offset-4"
                          )}
                        </p>
                      </DarkSpotlightCard>
                    </StaggerItem>
                  );
                })}
              </StaggerGroup>
            </SectionReveal>
          </section>

          {/* BAGIAN 4: SOLUTIONS (SPLIT EDITORIAL + KARTU MENGAMBANG DI ATAS FOTO KAMAR HANGAT) */}
          <section
            id="solusi"
            aria-labelledby="solutions-heading"
            className="mx-auto w-full max-w-[1160px] px-4 py-16 sm:px-6 lg:py-24"
          >
            <SectionReveal className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-6">
                <h2
                  id="solutions-heading"
                  className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-[#181614] sm:text-[38px]"
                >
                  {renderHighlightedSegments(SOLUTIONS_SECTION.heading, "font-semibold text-[#a8520b]")}
                </h2>

                <div className="mt-8 divide-y divide-[#e3dfd6] border-y border-[#e3dfd6]">
                  {SOLUTIONS_SECTION.differentiators.map((diff, idx) => (
                    <div key={idx} className="py-5">
                      <div className="flex items-start gap-3.5">
                        <span className="font-receipt-mono mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#141210] text-xs font-medium text-[#faf9f6]">
                          {idx + 1}
                        </span>
                        <div>
                          <h3 className="font-display text-[17px] font-semibold text-[#181614]">
                            {diff.title}
                          </h3>
                          <p className="mt-1 text-[15px] leading-[1.65] text-[#625c54]">
                            {diff.detail}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6">
                <SolutionPhoneVector />
              </div>
            </SectionReveal>
          </section>

          {/* BAGIAN 5: BENEFIT (PANEL KACA GELAP ALA THE DIFFERENCE IS IN THE DETAILS) */}
          <section
            id="manfaat"
            aria-labelledby="benefits-heading"
            className="bg-dark-editorial relative mx-3 my-5 overflow-hidden rounded-2xl border border-[#2a2520] py-16 text-white shadow-editorial-lg sm:mx-6 sm:my-7 sm:rounded-[28px] lg:mx-auto lg:my-8 lg:w-[calc(100%-3rem)] lg:max-w-[1320px] lg:py-24"
          >
            <ParallaxBackdrop>
              <Image
                src="/images/bg-manfaat-lounge.jpg"
                alt=""
                fill
                sizes="(max-width: 1320px) 100vw, 1320px"
                className="object-cover object-center opacity-[0.6]"
              />
            </ParallaxBackdrop>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#141210]/68 via-[#141210]/36 to-[#141210]/76"
            />

            <SectionReveal className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-6">
              <h2
                id="benefits-heading"
                className="font-display max-w-xl text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-white sm:text-[38px]"
              >
                {renderHighlightedSegments(BENEFITS_SECTION.heading, "font-semibold text-[#f5c763]")}
              </h2>

              <StaggerGroup className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {BENEFITS_SECTION.items.map((item) => (
                  <StaggerItem key={item.number} className="h-full">
                    <DarkSpotlightCard className="h-full p-6">
                      <span className="font-receipt-mono inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-xs font-medium text-[#dec08f]">
                        0{item.number}
                      </span>
                      <h3 className="font-display mt-4 text-[18px] font-medium leading-snug text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-[1.68] text-[#d6d0c7]">
                        {renderHighlightedSegments(
                          item.segments,
                          "font-medium text-[#dec08f]"
                        )}
                      </p>
                    </DarkSpotlightCard>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </SectionReveal>
          </section>

          {/* BAGIAN 6: PRATINJAU HASIL NYATA */}
          <section
            id="pratinjau"
            aria-labelledby="proof-heading"
            className="py-16 lg:py-20"
          >
            <SectionReveal className="mx-auto w-full max-w-[1160px] px-4 sm:px-6">
              <h2
                id="proof-heading"
                className="font-display text-[26px] font-medium leading-[1.15] tracking-[-0.03em] text-[#181614] sm:text-[32px] lg:whitespace-nowrap lg:text-[36px]"
              >
                {renderHighlightedSegments(SOCIAL_PROOF_SECTION.heading, "font-semibold text-[#a8520b]")}
              </h2>

              <ProofGallery />
            </SectionReveal>
          </section>

          {/* BAGIAN 7: BONUS (dikendalikan oleh feature flag bonusesEnabled) */}
          {bonusesEnabled ? (
            <section
              id="bonus"
              aria-labelledby="bonus-heading"
              className="mx-3 my-5 rounded-2xl border border-[#e3dfd6] bg-[#f2efe9] py-16 shadow-[0_8px_24px_-16px_rgba(20,18,16,0.1)] sm:mx-6 sm:my-7 sm:rounded-[28px] lg:mx-auto lg:my-8 lg:w-[calc(100%-3rem)] lg:max-w-[1320px] lg:py-20"
            >
              <SectionReveal className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-6">
                <div className="max-w-2xl">
                  <h2
                    id="bonus-heading"
                    className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-[#181614] sm:text-[36px]"
                  >
                    {renderHighlightedSegments(BONUSES_SECTION.heading, "font-semibold text-[#a8520b]")}
                  </h2>
                  <p className="mt-3 text-[15.5px] leading-[1.6] text-[#625c54]">
                    {BONUSES_SECTION.intro}
                  </p>
                </div>

                <StaggerGroup className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
                  {BONUSES_SECTION.items.map((bonus) => (
                    <StaggerItem key={bonus.slug} className="h-full">
                      <article className="h-full rounded-xl border border-[#e3dfd6] bg-white p-6 shadow-[0_4px_16px_-8px_rgba(20,18,16,0.08)] sm:p-7">
                        <span className="font-receipt-mono inline-block rounded bg-[#efe7da] px-2.5 py-1 text-xs font-semibold text-[#78572d]">
                          {bonus.valueLabel}
                        </span>
                        <h3 className="font-display mt-3.5 text-[17px] font-semibold leading-snug text-[#181614]">
                          {bonus.number}. {bonus.title}
                        </h3>
                        <p className="mt-2 text-sm leading-[1.65] text-[#625c54]">
                          {bonus.description}
                        </p>
                      </article>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              </SectionReveal>
            </section>
          ) : null}

          {/* BAGIAN 8: PENAWARAN HARGA & GARANSI 7 HARI */}
          <section
            id="paket-harga"
            aria-labelledby="pricing-heading"
            className="py-16 lg:py-20"
          >
            <SectionReveal className="mx-auto w-full max-w-[1160px] px-4 sm:px-6">
              <h2
                id="pricing-heading"
                className="font-display max-w-2xl text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-[#181614] sm:text-[36px]"
              >
                Pilih paket <span className="font-semibold text-[#a8520b]">paling nyaman</span> buat Anda
              </h2>

              <StaggerGroup className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
                {plans.map((plan) => (
                  <StaggerItem key={plan.id} className="h-full">
                    <div
                      className={`flex h-full flex-col justify-between rounded-xl p-6 sm:p-7 ${
                        plan.isFeatured
                          ? "bg-[#141210] text-white shadow-[0_14px_32px_-14px_rgba(20,18,16,0.35)] ring-1 ring-[#9a7648]"
                          : "border border-[#e3dfd6] bg-white text-[#181614] shadow-[0_4px_16px_-8px_rgba(20,18,16,0.08)]"
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
                          {plan.isFeatured ? (
                            <span className="rounded bg-[#9a7648] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                              Paling Hemat
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-5 flex flex-wrap items-baseline gap-2">
                          {plan.normalPrice ? (
                            <span
                              className={`font-receipt-mono text-sm line-through ${
                                plan.isFeatured ? "text-white/50" : "text-[#625c54]"
                              }`}
                            >
                              {formatRupiah(plan.normalPrice)}
                            </span>
                          ) : null}
                          <span className="font-receipt-mono text-3xl font-semibold tracking-tight">
                            {formatRupiah(plan.price)}
                          </span>
                          <span
                            className={`text-sm ${
                              plan.isFeatured ? "text-white/70" : "text-[#625c54]"
                            }`}
                          >
                            / {plan.durationLabel}
                          </span>
                        </div>

                        <p
                          className={`mt-2 text-xs font-medium ${
                            plan.isFeatured ? "text-[#dec08f]" : "text-[#9a7648]"
                          }`}
                        >
                          {plan.monthlyEquivalent}
                        </p>
                        <p
                          className={`mt-3.5 text-sm leading-[1.6] ${
                            plan.isFeatured ? "text-[#d6d0c7]" : "text-[#625c54]"
                          }`}
                        >
                          {plan.summary}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openCheckout("cta_3_scarcity", plan.id)}
                        className={`mt-8 flex min-h-[48px] w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-8px_rgba(20,18,16,0.35)] active:translate-y-0 ${
                          plan.isFeatured
                            ? "bg-[#faf9f6] text-[#141210] hover:bg-[#e8dcc8]"
                            : "border border-[#141210] bg-white text-[#141210] hover:bg-[#141210] hover:text-white"
                        }`}
                      >
                        {plan.buttonLabel}
                      </button>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerGroup>

              <div className="mt-8 grid grid-cols-1 items-stretch gap-6 md:grid-cols-12">
                <div className="flex flex-col justify-between rounded-xl border border-[#e3dfd6] bg-white p-6 shadow-[0_4px_16px_-8px_rgba(20,18,16,0.07)] sm:p-7 md:col-span-6">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#181614]">
                      Ringkasan yang langsung Anda terima:
                    </h3>
                    <ul className="mt-4 space-y-3">
                      {deliverablesRecap.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-[#625c54]"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1e4d3b]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#d6cbb7] bg-[#f2efe9] p-6 shadow-[0_4px_16px_-8px_rgba(20,18,16,0.07)] sm:p-7 md:col-span-6">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 shrink-0 text-[#1e4d3b]" />
                      <h3 className="font-display text-base font-semibold text-[#181614]">
                        {GUARANTEE_COPY.title}
                      </h3>
                    </div>

                    <ul className="mt-4 space-y-3">
                      {GUARANTEE_COPY.points.map((segments, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-[#625c54]"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1e4d3b]" />
                          <span>
                            {renderHighlightedSegments(
                              segments,
                              "font-semibold text-[#181614] underline decoration-[#9a7648] decoration-2 underline-offset-4"
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </SectionReveal>
          </section>

          {/* BAGIAN 9: SCARCITY & URGENCY (BERNUANSA ARSITEKTURAL GELAP) */}
          <section
            id="promo"
            aria-labelledby="scarcity-heading"
            className="bg-dark-editorial relative mx-3 my-5 overflow-hidden rounded-2xl border border-[#2a2520] py-16 text-white shadow-editorial-lg sm:mx-6 sm:my-7 sm:rounded-[28px] lg:mx-auto lg:my-8 lg:w-[calc(100%-3rem)] lg:max-w-[1320px] lg:py-24"
          >
            <ParallaxBackdrop>
              <Image
                src="/images/bg-promo-koridor.jpg"
                alt=""
                fill
                sizes="(max-width: 1320px) 100vw, 1320px"
                className="object-cover object-center opacity-[0.5]"
              />
            </ParallaxBackdrop>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#141210]/74 via-[#141210]/48 to-[#141210]/78"
            />

            <SectionReveal className="relative z-10 mx-auto w-full max-w-[1160px] px-4 sm:px-6">
              <div className="mx-auto max-w-2xl text-center">
                <h2
                  id="scarcity-heading"
                  className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-white sm:text-[38px]"
                >
                  Promo Tahunan <span className="font-semibold text-[#f5c763]">Rp249.000</span> hanya untuk{" "}
                  {initialPromoStatus.quotaLimit} pemilik kos pertama
                </h2>
                <p className="mt-3 text-[15.5px] leading-[1.6] text-[#d6d0c7]">
                  Setelah kuota penuh atau waktu habis, tarif kembali normal{" "}
                  <strong className="font-semibold text-white">Rp299.000/tahun</strong>.
                </p>
              </div>

              <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-[#e3dfd6] bg-white p-5 text-[#181614] shadow-editorial-lg sm:p-8">
                <PromoScarcityBlock
                  initialStatus={initialPromoStatus}
                  initialNowMs={serverNowMs}
                />

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => openCheckout("cta_3_scarcity", "annual")}
                    className="flex min-h-[54px] w-full items-center justify-center rounded-xl bg-[#141210] px-5 py-4 text-base font-semibold text-white shadow-[0_6px_18px_-8px_rgba(20,18,16,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#9a7648] hover:shadow-[0_14px_28px_-10px_rgba(154,118,72,0.55)] active:translate-y-0"
                  >
                    Ambil Promo Sekarang
                  </button>
                  <p className="mt-3 text-center text-xs leading-relaxed text-[#625c54]">
                    Bayar aman via QRIS (m-banking, GoPay, OVO, DANA). Akses langsung aktif.
                  </p>

                  <div className="mt-4 text-center">
                    <a
                      href={waCsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackMetaEvent("Contact", {
                          source: "scarcity_wa_cs",
                          variant,
                        })
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#e3dfd6] bg-[#faf9f6] px-4 py-2.5 text-sm font-medium text-[#181614] transition-colors hover:bg-[#f2efe9]"
                    >
                      <MessageCircle className="h-4 w-4 text-[#1e4d3b]" />
                      Tanya Dulu ke WhatsApp CS Kami
                    </a>
                  </div>
                </div>
              </div>
            </SectionReveal>
          </section>

          {/* BAGIAN TAMBAHAN: FAQ HAIRLINE RINGKAS ALA YOUR STAY, SIMPLIFIED */}
          <section
            id="faq"
            aria-labelledby="faq-heading"
            className="mx-auto w-full max-w-[1160px] px-4 py-16 sm:px-6 lg:py-24"
          >
            <SectionReveal className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="md:col-span-4">
                <h2
                  id="faq-heading"
                  className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.03em] text-[#181614] sm:text-[34px]"
                >
                  Masih ragu? Cek <span className="font-semibold text-[#a8520b]">jawaban singkatnya</span>:
                </h2>
                <div className="mt-6 flex flex-wrap gap-2.5 text-sm">
                  <a
                    href="#paket-harga"
                    className="rounded-lg bg-[#141210] px-4 py-2.5 font-medium text-white transition-colors hover:bg-[#9a7648]"
                  >
                    Lihat Pilihan Paket
                  </a>
                  <a
                    href={waCsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackMetaEvent("Contact", {
                        source: "faq_wa_cs",
                        variant,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3dfd6] bg-white px-4 py-2.5 font-medium text-[#181614] transition-colors hover:bg-[#f2efe9]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#1e4d3b]" />
                    Tanya Lewat WhatsApp
                  </a>
                </div>
              </div>

              <div className="md:col-span-8">
                <FaqAccordion />
              </div>
            </SectionReveal>
          </section>
        </main>

        {/* Footer minimalis terkunci */}
        <footer className="border-t border-[#e3dfd6] bg-white py-6">
          <div className="mx-auto flex w-full max-w-[1160px] flex-col items-start justify-between gap-2 px-4 text-xs text-[#625c54] sm:flex-row sm:items-center sm:px-6">
            <div>
              <span className="font-display font-semibold text-[#181614]">{BRAND_NAME}</span> | Catatan
              Sewa &amp; Kas Kos dari HP
            </div>
            <span>&copy; {new Date(serverNowMs).getFullYear()} {BRAND_NAME}</span>
          </div>
        </footer>

        <CheckoutModal
          isOpen={modalOpen}
          initialPlan={modalPlan}
          ctaPosition={modalCtaPos}
          variant={variant}
          promoActive={initialPromoStatus.promoActive}
          bonusesEnabled={bonusesEnabled}
          onClose={() => setModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
