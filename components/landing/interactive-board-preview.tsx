"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Bot,
  Box,
  Compass,
  Crown,
  MessageSquare,
  Sparkles,
  Swords,
  Target,
  Timer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type PreviewMode = "tutor" | "ai" | "pvp";

type SquarePiece = {
  piece: string;
  color: "w" | "b";
};

const INITIAL_PREVIEW_BOARD: Record<string, SquarePiece> = {
  a8: { piece: "♜", color: "b" },
  b8: { piece: "♞", color: "b" },
  c8: { piece: "♝", color: "b" },
  d8: { piece: "♛", color: "b" },
  e8: { piece: "♚", color: "b" },
  f8: { piece: "♝", color: "b" },
  h8: { piece: "♜", color: "b" },
  a7: { piece: "♟", color: "b" },
  b7: { piece: "♟", color: "b" },
  c7: { piece: "♟", color: "b" },
  d7: { piece: "♟", color: "b" },
  f7: { piece: "♟", color: "b" },
  g7: { piece: "♟", color: "b" },
  h7: { piece: "♟", color: "b" },
  c6: { piece: "♞", color: "b" },
  e5: { piece: "♟", color: "b" },
  c4: { piece: "♗", color: "w" },
  e4: { piece: "♙", color: "w" },
  f3: { piece: "♘", color: "w" },
  a2: { piece: "♙", color: "w" },
  b2: { piece: "♙", color: "w" },
  c2: { piece: "♙", color: "w" },
  d2: { piece: "♙", color: "w" },
  f2: { piece: "♙", color: "w" },
  g2: { piece: "♙", color: "w" },
  h2: { piece: "♙", color: "w" },
  a1: { piece: "♖", color: "w" },
  b1: { piece: "♘", color: "w" },
  c1: { piece: "♗", color: "w" },
  d1: { piece: "♕", color: "w" },
  e1: { piece: "♔", color: "w" },
  h1: { piece: "♖", color: "w" },
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

const SIDEBAR_MODES: {
  id: PreviewMode;
  label: string;
  sublabel: string;
  icon: typeof Sparkles;
  iconColor: string;
}[] = [
  {
    id: "tutor",
    label: "Pro AI Tutor",
    sublabel: "Visual 3D hints",
    icon: Sparkles,
    iconColor: "text-amber-500",
  },
  {
    id: "ai",
    label: "Stockfish AI",
    sublabel: "5 Levels + eve",
    icon: Bot,
    iconColor: "text-emerald-500",
  },
  {
    id: "pvp",
    label: "Online PvP",
    sublabel: "Clerk + Convex",
    icon: Swords,
    iconColor: "text-sky-500",
  },
];

export function InteractiveBoardPreview() {
  const [mode, setMode] = useState<PreviewMode>("tutor");
  const [is3D, setIs3D] = useState(true);
  const windowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = windowRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    if (prefersReduced || !finePointer) return;

    let rafId = 0;
    let px = 50;
    let py = 50;

    function handleMove(e: PointerEvent) {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      px = ((e.clientX - rect.left) / rect.width) * 100;
      py = ((e.clientY - rect.top) / rect.height) * 100;
      const rx = ((py - 50) / 50) * -4;
      const ry = ((px - 50) / 50) * 5;

      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
          el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
          rafId = 0;
        });
      }
    }

    function handleLeave() {
      if (!el) return;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    }

    el.addEventListener("pointermove", handleMove, { passive: true });
    el.addEventListener("pointerleave", handleLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div
        ref={windowRef}
        className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        style={
          {
            "--rx": "0deg",
            "--ry": "0deg",
          } as React.CSSProperties
        }
      >
        {/* macOS-style Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="size-3 rounded-full bg-rose-500/80" />
              <span className="size-3 rounded-full bg-amber-400/80" />
              <span className="size-3 rounded-full bg-emerald-500/80" />
            </div>
            <div className="flex items-center gap-2 border-l border-border pl-3">
              <Image
                src="/logo.svg"
                alt="CheckSphere"
                width={18}
                height={18}
                className="size-4.5"
              />
              <span className="text-xs font-semibold tracking-tight text-foreground sm:text-sm">
                CheckSphere Arena
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIs3D((prev) => !prev)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150",
                is3D
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                  : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
              )}
            >
              <Box className="size-3" />
              <span>{is3D ? "3D Depth" : "2D Flat"}</span>
            </button>
            <Badge variant="outline" className="hidden font-mono text-[11px] sm:inline-flex">
              {mode === "tutor" && "Pro Tutor Active • +1.85"}
              {mode === "ai" && "Stockfish Level 4 • 2000 ELO"}
              {mode === "pvp" && "Live PvP • 5+0 Blitz"}
            </Badge>
          </div>
        </div>

        {/* Horizontal 3-Column Arena Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Sidebar: Mode Switcher */}
          <aside className="border-b border-border bg-muted/20 p-3 lg:col-span-3 lg:border-r lg:border-b-0 lg:p-4">
            <p className="mb-2.5 hidden px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground lg:block">
              Game Modes
            </p>
            <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
              {SIDEBAR_MODES.map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors duration-150",
                      active
                        ? "border-emerald-500/40 bg-emerald-500/10 text-foreground"
                        : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", item.iconColor)} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold sm:text-sm">
                        {item.label}
                      </p>
                      <p className="hidden truncate text-[11px] text-muted-foreground lg:block">
                        {item.sublabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Arena Telemetry */}
            <div className="mt-4 hidden space-y-2 rounded-lg border border-border/70 bg-background/60 p-3 text-xs lg:block">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Engine</span>
                <span className="font-mono font-medium text-foreground">
                  Stockfish 17
                </span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Agent</span>
                <span className="font-mono font-medium text-foreground">
                  Vercel eve
                </span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Sync</span>
                <span className="font-mono font-medium text-emerald-500">
                  Realtime
                </span>
              </div>
            </div>
          </aside>

          {/* Center: Interactive 3D / Flat Chessboard */}
          <div className="relative flex items-center justify-center bg-muted/20 p-4 sm:p-6 lg:col-span-5 perspective-[1000px]">
            {/* Three.js-style 3D Axis Gizmo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-2 rounded-md border border-border bg-card/90 px-2 py-1 font-mono text-[10px] text-muted-foreground shadow-xs sm:inline-flex"
            >
              <span className="text-rose-500">X</span>
              <span className="text-emerald-500">Y</span>
              <span className="text-sky-500">Z</span>
            </div>
            <div
              className={cn(
                "relative aspect-square w-full max-w-[340px] overflow-hidden rounded-lg border-2 border-border transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
                is3D
                  ? "border-b-[6px] border-b-zinc-800/80 shadow-[0_24px_40px_-14px_rgba(0,0,0,0.45)]"
                  : "shadow-md"
              )}
              style={{
                transform: is3D
                  ? "rotateX(calc(12deg + var(--rx))) rotateY(var(--ry))"
                  : "none",
              }}
            >
              <div className="grid h-full w-full grid-cols-8 grid-rows-8">
                {RANKS.map((rank, rIdx) =>
                  FILES.map((file, fIdx) => {
                    const sq = `${file}${rank}`;
                    const isDark = (rIdx + fIdx) % 2 === 1;
                    const occupant = INITIAL_PREVIEW_BOARD[sq];

                    const isTutorSource = mode === "tutor" && sq === "f3";
                    const isTutorTarget = mode === "tutor" && sq === "g5";
                    const isTutorThreat = mode === "tutor" && sq === "f7";
                    const isAiLastMove =
                      mode === "ai" && (sq === "c4" || sq === "c6");
                    const isPvpLastMove =
                      mode === "pvp" && (sq === "e4" || sq === "e5");

                    return (
                      <div
                        key={sq}
                        className={cn(
                          "relative flex items-center justify-center select-none transition-colors duration-200",
                          isDark ? "bg-zinc-700/90" : "bg-stone-200",
                          isTutorSource &&
                            "bg-amber-500/35 ring-2 ring-inset ring-amber-400",
                          isTutorTarget &&
                            "bg-emerald-500/40 ring-2 ring-inset ring-emerald-400",
                          isTutorThreat &&
                            "bg-rose-500/30 ring-2 ring-inset ring-rose-500/90",
                          isAiLastMove && "bg-sky-500/30",
                          isPvpLastMove && "bg-amber-500/25"
                        )}
                      >
                        {fIdx === 0 && (
                          <span
                            className={cn(
                              "pointer-events-none absolute top-0.5 left-0.5 text-[8px] font-semibold leading-none opacity-65",
                              isDark ? "text-stone-200" : "text-zinc-700"
                            )}
                          >
                            {rank}
                          </span>
                        )}
                        {rIdx === 7 && (
                          <span
                            className={cn(
                              "pointer-events-none absolute right-0.5 bottom-0.5 text-[8px] font-semibold leading-none opacity-65",
                              isDark ? "text-stone-200" : "text-zinc-700"
                            )}
                          >
                            {file}
                          </span>
                        )}

                        {isTutorTarget && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute size-5/6 rounded-full border-2 border-emerald-300/90"
                          />
                        )}

                        {occupant && (
                          <span
                            className={cn(
                              "relative z-10 text-xl leading-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] sm:text-2xl",
                              occupant.color === "w"
                                ? "text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.8)]"
                                : "text-zinc-950 [text-shadow:0_1px_1px_rgba(255,255,255,0.25)]"
                            )}
                          >
                            {occupant.piece}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Flat SVG Move Arrow Overlay (f3 -> g5) */}
              {mode === "tutor" && (
                <svg
                  viewBox="0 0 800 800"
                  className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id="tutor-arrow-head"
                      markerWidth="6"
                      markerHeight="6"
                      refX="4"
                      refY="3"
                      orient="auto"
                    >
                      <path d="M0,0 L6,3 L0,6 Z" fill="rgb(16 185 129)" />
                    </marker>
                  </defs>
                  <line
                    x1="550"
                    y1="550"
                    x2="638"
                    y2="372"
                    stroke="rgb(16 185 129)"
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeOpacity="0.9"
                    markerEnd="url(#tutor-arrow-head)"
                  />
                </svg>
              )}
            </div>
          </div>

          {/* Right Panel: Context-Sensitive Live Inspector */}
          <div className="flex flex-col justify-between gap-4 border-t border-border bg-card p-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:p-5">
            {mode === "tutor" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
                      <Target className="size-4" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
                      Pro AI Tutor
                    </span>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    4. Ng5! (+1.85)
                  </Badge>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-sm leading-relaxed text-muted-foreground">
                  &ldquo;Play <strong className="text-foreground">Ng5</strong> to
                  double-attack the weak{" "}
                  <strong className="text-foreground">f7</strong> pawn with your
                  Bishop on c4. Black is forced onto the defensive.&rdquo;
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Active Teaching Tools
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "analyze_position",
                      "highlight_squares_3d",
                      "explain_best_move",
                      "show_variation_line",
                    ].map((tool) => (
                      <span
                        key={tool}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-1 font-mono text-[10px] text-foreground"
                      >
                        <Compass className="size-3 text-emerald-500" />
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {mode === "ai" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
                      <Bot className="size-4" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                      Vercel eve Opponent
                    </span>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    Level 4 • 2000 ELO
                  </Badge>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="rounded-xl border border-border bg-muted/40 p-3 text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      eve (AI):
                    </span>{" "}
                    &ldquo;Sharp Italian Game! I&apos;ve developed my Knight to
                    c6—let&apos;s see if you strike f7 or castle.&rdquo;
                  </div>
                  <div className="rounded-xl border border-border/70 bg-background p-3 text-muted-foreground">
                    <span className="font-semibold text-foreground">You:</span>{" "}
                    &ldquo;Watch out for the Bishop on c4.&rdquo;
                  </div>
                </div>
              </div>
            )}

            {mode === "pvp" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                      <Crown className="size-4" />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                      Online Matchmaking
                    </span>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    5+0 Rated
                  </Badge>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3">
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Alex_GM (1640)
                      </p>
                      <p className="text-[11px] text-muted-foreground">Black</p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-muted-foreground">
                      04:48
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3">
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        You (1655)
                      </p>
                      <p className="text-[11px] text-emerald-500">Your Turn</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground">
                      <Timer className="size-3.5 text-emerald-500" />
                      04:52
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="size-3.5" />
                Move 4 • Italian Game
              </span>
              <span className="font-mono">1. e4 e5 2. Nf3 Nc6</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
