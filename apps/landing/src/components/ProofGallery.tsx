"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { SOCIAL_PROOF_SECTION } from "@/lib/content";
import { StaggerGroup, StaggerItem } from "./MotionPrimitives";
import {
  ProofCashflowVector,
  ProofReceiptVector,
  ProofWhatsAppVector,
} from "./VectorMockups";

export function ProofGallery() {
  const [zoomId, setZoomId] = useState<string | null>(null);

  useEffect(() => {
    if (!zoomId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomId]);

  function renderArtwork(id: string, variant: "card" | "lightbox" = "card") {
    if (id === "kuitansi") return <ProofReceiptVector variant={variant} />;
    if (id === "whatsapp") return <ProofWhatsAppVector variant={variant} />;
    return <ProofCashflowVector variant={variant} />;
  }

  const zoomedIndex = SOCIAL_PROOF_SECTION.items.findIndex((item) => item.id === zoomId);
  const zoomedItem = zoomedIndex >= 0 ? SOCIAL_PROOF_SECTION.items[zoomedIndex] : null;

  function stepZoom(delta: number) {
    if (zoomedIndex < 0) return;
    const total = SOCIAL_PROOF_SECTION.items.length;
    const nextIdx = (zoomedIndex + delta + total) % total;
    setZoomId(SOCIAL_PROOF_SECTION.items[nextIdx].id);
  }

  return (
    <>
      <StaggerGroup className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {SOCIAL_PROOF_SECTION.items.map((item) => (
          <StaggerItem key={item.id} className="h-full">
            <article className="group flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#e3dfd6] bg-white shadow-[0_4px_16px_-8px_rgba(20,18,16,0.08)] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[#a8520b]/50 hover:shadow-[0_22px_38px_-16px_rgba(20,18,16,0.18)]">
              <button
                type="button"
                onClick={() => setZoomId(item.id)}
                aria-label={`Perbesar pratinjau ${item.title}`}
                className="block w-full cursor-pointer border-b border-[#e3dfd6] bg-[#f2efe9] p-4 text-left sm:p-5"
              >
                <div className="transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-[1.02]">
                  {renderArtwork(item.id, "card")}
                </div>
              </button>

              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <h3 className="font-display text-[16px] font-medium leading-snug text-[#181614] transition-colors duration-200 group-hover:text-[#a8520b]">
                  {item.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setZoomId(item.id)}
                  aria-label={`Perbesar ${item.title}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e3dfd6] bg-[#faf9f6] text-[#181614] transition-all duration-200 group-hover:border-[#141210] group-hover:bg-[#141210] group-hover:text-white"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          </StaggerItem>
        ))}
      </StaggerGroup>

      <AnimatePresence>
        {zoomedItem ? (
          <motion.div
            key="proof-lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`Perbesar ${zoomedItem.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/80 p-4 backdrop-blur-sm"
            onClick={() => setZoomId(null)}
          >
            <motion.div
              key="proof-lightbox-dialog"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e3dfd6] bg-[#faf9f6] shadow-editorial-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#e3dfd6] bg-white px-5 py-3.5">
                <h4 className="font-display text-base font-medium text-[#181614]">
                  {zoomedItem.title}
                </h4>
                <button
                  type="button"
                  onClick={() => setZoomId(null)}
                  aria-label="Tutup tampilan besar"
                  className="rounded-lg border border-[#e3dfd6] bg-[#faf9f6] p-1.5 text-[#181614] hover:bg-[#e3dfd6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={zoomedItem.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {renderArtwork(zoomedItem.id, "lightbox")}
                  </motion.div>
                </AnimatePresence>
                <p className="mt-3 text-sm leading-relaxed text-[#625c54]">{zoomedItem.caption}</p>
              </div>

              <div className="flex items-center justify-between border-t border-[#e3dfd6] bg-white px-5 py-3 text-xs">
                <button
                  type="button"
                  onClick={() => stepZoom(-1)}
                  className="inline-flex items-center gap-1 font-medium text-[#181614] hover:text-[#9a7648]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>
                <span className="font-receipt-mono text-[#625c54]">
                  {zoomedIndex + 1} / {SOCIAL_PROOF_SECTION.items.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepZoom(1)}
                  className="inline-flex items-center gap-1 font-medium text-[#181614] hover:text-[#9a7648]"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
