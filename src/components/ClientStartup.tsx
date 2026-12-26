"use client";

import { useEffect, useRef, useState } from "react";

const INTRO_KEY = "cloudwise-intro-seen";

export default function ClientStartup({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const startedAt = useRef<number | null>(null);
  const duration = useRef<number | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const now = performance.now();
    if (startedAt.current === null) startedAt.current = now;

    if (duration.current === null) {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let returning = false;
      try {
        returning = window.sessionStorage.getItem(INTRO_KEY) === "seen";
        if (!returning) window.sessionStorage.setItem(INTRO_KEY, "seen");
      } catch {
        returning = false;
      }
      duration.current = reducedMotion || returning ? 0 : 4950;
    }

    const remaining = Math.max(0, duration.current - (now - startedAt.current));
    timer.current = window.setTimeout(() => setReady(true), remaining);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  function skipIntro() {
    if (timer.current !== null) window.clearTimeout(timer.current);
    setReady(true);
  }

  return (
    <>
      {children}
      <div className={`startup-splash${ready ? " startup-splash-ready" : ""}`} aria-hidden={ready} aria-live="polite">
        <div className="startup-scene" aria-hidden="true">
          <span className="splash-particle splash-particle-one" />
          <span className="splash-particle splash-particle-two" />
          <span className="splash-particle splash-particle-three" />
          <span className="splash-particle splash-particle-four" />
          <svg className="startup-cloud" viewBox="0 0 180 120" fill="none">
            <defs>
              <linearGradient id="cloud-gold-fill" x1="42" y1="20" x2="136" y2="100" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F4D99C" />
                <stop offset=".52" stopColor="#C6A05C" />
                <stop offset="1" stopColor="#8D6B37" />
              </linearGradient>
              <filter id="cloud-gold-glow" x="12" y="4" width="156" height="112" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
                <feGaussianBlur stdDeviation="9" />
              </filter>
              <clipPath id="cloud-logo-mask">
                <path d="M42 83h91a25 25 0 0 0 2-50 39 39 0 0 0-74-7 29 29 0 0 0-19 57Z" />
              </clipPath>
            </defs>
            <path className="cloud-logo-glow" d="M42 83h91a25 25 0 0 0 2-50 39 39 0 0 0-74-7 29 29 0 0 0-19 57Z" filter="url(#cloud-gold-glow)" />
            <g clipPath="url(#cloud-logo-mask)">
              <rect className="cloud-logo-fill" x="18" y="18" width="146" height="76" fill="url(#cloud-gold-fill)" />
              <path className="cloud-logo-sheen" d="M20 57c28-15 54 12 78-1 23-13 42-6 67-14v55H20V57Z" />
            </g>
            <path className="cloud-logo-outline" d="M42 83h91a25 25 0 0 0 2-50 39 39 0 0 0-74-7 29 29 0 0 0-19 57Z" />
          </svg>
        </div>
        <div className="startup-copy">
          <p className="startup-author">
            <span className="startup-author-name">Tushar Chaudhary</span>
            <span className="startup-star" aria-hidden="true">✦</span>
          </p>
          <div className="startup-wordmark">
            <span className="startup-name">CloudWise</span>
            <span className="startup-tagline">Cloud decisions, with clarity.</span>
          </div>
        </div>
        <p className="startup-status">Initializing CloudWise...</p>
        <span className="startup-substatus"><i /> Preparing your cloud workspace</span>
        {!ready && <button type="button" className="startup-skip" onClick={skipIntro}>Skip intro</button>}
      </div>
    </>
  );
}
