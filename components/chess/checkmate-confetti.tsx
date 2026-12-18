"use client";

import { useEffect, useRef } from "react";

type ConfettiPiece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
};

const CONFETTI_COLORS = [
  "#ef4444",
  "#f59e0b",
  "#fde68a",
  "#10b981",
  "#ffffff",
];

export function CheckmateConfetti({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces: ConfettiPiece[] = Array.from({ length: 130 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: -Math.random() * (canvas.height * 0.45) - 10,
      vx: (Math.random() - 0.5) * 3.2,
      vy: 2.6 + Math.random() * 4.2,
      size: 6 + Math.random() * 6,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.16,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    }));

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const alpha = elapsed > 4000 ? Math.max(0, 1 - (elapsed - 4000) / 1200) : 1;
      ctx.globalAlpha = alpha;

      for (const p of pieces) {
        p.x += p.vx + Math.sin(elapsed * 0.003 + p.rotation) * 0.6;
        p.y += p.vy;
        p.vy = Math.min(p.vy + 0.04, 7.5);
        p.rotation += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }

      if (elapsed < 5200) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}