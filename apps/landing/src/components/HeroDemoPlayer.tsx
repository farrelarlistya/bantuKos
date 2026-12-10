"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

interface HeroDemoPlayerProps {
  hasDemoVideo?: boolean;
  demoVideoSrc?: string | null;
}

export function HeroDemoPlayer({
  hasDemoVideo = false,
  demoVideoSrc = null,
}: HeroDemoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resolvedVideoSrc =
    demoVideoSrc || (hasDemoVideo ? "/video/finalVideoHero.mp4" : null);

  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced && videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

  function toggleMute() {
    if (!videoRef.current) return;
    const nextMuted = !muted;
    videoRef.current.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted && videoRef.current.paused) {
      void videoRef.current.play();
    }
  }

  if (resolvedVideoSrc) {
    return (
      <div className="relative overflow-hidden rounded-xl bg-[#141210]">
        <div className="relative aspect-video w-full bg-[#141210]">
          <video
            ref={videoRef}
            src={resolvedVideoSrc}
            autoPlay
            muted={muted}
            loop
            playsInline
            controls={false}
            className="h-full w-full object-contain"
          />

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Nyalakan suara video" : "Bisukan suara video"}
            className={`absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium shadow-md backdrop-blur-md transition-colors sm:bottom-4 sm:right-4 ${
              muted
                ? "bg-[#141210]/85 text-white ring-1 ring-white/25 hover:bg-[#9a7648]"
                : "bg-white/95 text-[#181614] ring-1 ring-[#e3dfd6] hover:bg-white"
            }`}
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 text-[#dec08f]" />
                Nyalakan Suara
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#9a7648]" />
                Suara Aktif
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#e3dfd6] bg-[#141210] shadow-editorial-lg">
      <div className="flex aspect-video items-center justify-center p-6 text-center text-sm text-white/80">
        Pratinjau Video Cara Kerja BantuKos
      </div>
    </div>
  );
}
