"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { GoToDashboardButton } from "@/components/go-to-dashboard-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

function smoothStep(a: number, b: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return clamped * clamped * (3 - 2 * clamped);
}

function roundedRectSDF(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): number {
  const qx = Math.abs(x) - width + radius;
  const qy = Math.abs(y) - height + radius;
  return (
    Math.min(Math.max(qx, qy), 0) +
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) -
    radius
  );
}

export function LandingNavbar() {
  const [visible, setVisible] = useState(true);
  const [glassReady, setGlassReady] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 960, height: 56 });
  const [displacementScale, setDisplacementScale] = useState(0);
  const [mapDataUrl, setMapDataUrl] = useState("");

  const lastScrollY = useRef(0);
  const pillRef = useRef<HTMLDivElement>(null);

  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = `liquid-glass-${safeId}-filter`;
  const mapId = `liquid-glass-${safeId}-map`;

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    function handleScroll() {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;

      if (currentY < 32) {
        setVisible(true);
      } else if (delta > 6 && currentY > 72) {
        setVisible(false);
      } else if (delta < -6) {
        setVisible(true);
      }

      lastScrollY.current = currentY;
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const el = pillRef.current;
    if (!el) return;

    function generateDisplacementMap(width: number, height: number) {
      const w = Math.max(1, Math.round(width));
      const h = Math.max(1, Math.round(height));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const data = new Uint8ClampedArray(w * h * 4);
      const rawValues: number[] = [];
      let maxScale = 0;

      for (let i = 0; i < data.length; i += 4) {
        const px = (i / 4) % w;
        const py = Math.floor(i / 4 / w);
        const uvX = px / w;
        const uvY = py / h;

        const ix = uvX - 0.5;
        const iy = uvY - 0.5;
        const distanceToEdge = roundedRectSDF(ix, iy, 0.35, 0.25, 0.45);
        const displacement = smoothStep(0.8, 0, distanceToEdge - 0.15);
        const scaled = smoothStep(0, 1, displacement);

        const targetX = ix * scaled + 0.5;
        const targetY = iy * scaled + 0.5;

        const dx = targetX * w - px;
        const dy = targetY * h - py;

        maxScale = Math.max(maxScale, Math.abs(dx), Math.abs(dy));
        rawValues.push(dx, dy);
      }

      maxScale *= 0.5;
      const safeMaxScale = maxScale > 0.0001 ? maxScale : 1;

      let idx = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = rawValues[idx++] / safeMaxScale + 0.5;
        const g = rawValues[idx++] / safeMaxScale + 0.5;
        data[i] = Math.max(0, Math.min(255, r * 255));
        data[i + 1] = Math.max(0, Math.min(255, g * 255));
        data[i + 2] = 0;
        data[i + 3] = 255;
      }

      ctx.putImageData(new ImageData(data, w, h), 0, 0);
      setDimensions({ width: w, height: h });
      setDisplacementScale(maxScale);
      setMapDataUrl(canvas.toDataURL());
      setGlassReady(true);
    }

    const rect = el.getBoundingClientRect();
    generateDisplacementMap(rect.width, rect.height);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          generateDisplacementMap(width, height);
        }
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Hidden SVG Displacement Filter */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0"
      >
        <defs>
          <filter
            id={filterId}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
            x="0"
            y="0"
            width={dimensions.width}
            height={dimensions.height}
          >
            {mapDataUrl && (
              <feImage
                id={mapId}
                href={mapDataUrl}
                width={dimensions.width}
                height={dimensions.height}
                result={mapId}
              />
            )}
            <feDisplacementMap
              in="SourceGraphic"
              in2={mapId}
              scale={displacementScale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <header
        className={cn(
          "fixed inset-x-0 top-3 z-40 px-4 sm:px-6 lg:px-8",
          "transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)]",
          visible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-[calc(100%+1.5rem)] opacity-0"
        )}
      >
        <div
          ref={pillRef}
          className={cn(
            "mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 overflow-hidden rounded-full px-4 sm:px-6",
            "border border-border bg-card/45 backdrop-blur-xl",
            "shadow-[0_4px_16px_rgba(0,0,0,0.12),inset_0_-8px_20px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.35)]"
          )}
          style={
            glassReady
              ? {
                  backdropFilter: `url(#${filterId}) blur(0.25px) contrast(1.15) brightness(1.04) saturate(1.15)`,
                  WebkitBackdropFilter: `url(#${filterId}) blur(0.25px) contrast(1.15) brightness(1.04) saturate(1.15)`,
                }
              : undefined
          }
        >
          <a
            href="#"
            className="flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-85"
          >
            <Image
              src="/logo.svg"
              alt="CheckSphere logo"
              width={28}
              height={28}
              priority
              className="size-7"
            />
            <span className="text-base font-bold tracking-tight sm:text-lg">
              CheckSphere
            </span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            <a
              href="#features"
              className="transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#ai-opponent"
              className="transition-colors hover:text-foreground"
            >
              Stockfish &amp; AI
            </a>
            <a
              href="#pro-tutor"
              className="transition-colors hover:text-foreground"
            >
              Pro AI Tutor
            </a>
            <a
              href="#pricing"
              className="transition-colors hover:text-foreground"
            >
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <GoToDashboardButton
              size="sm"
              className="gap-1.5 rounded-full px-3 sm:h-9 sm:px-4"
            >
              <span>Enter Arena</span>
              <ArrowRight className="size-3.5" />
            </GoToDashboardButton>
          </div>
        </div>
      </header>
    </>
  );
}
