import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Target } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  mode: "sign-in" | "sign-up";
  children: ReactNode;
};

type SquarePiece = {
  piece: string;
  color: "w" | "b";
};

const FULL_BOARD_PIECES: Record<string, SquarePiece> = {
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

export function AuthShell({ mode, children }: AuthShellProps) {
  const isSignIn = mode === "sign-in";

  return (
    <div className="relative grid min-h-screen grid-cols-1 bg-background text-foreground lg:grid-cols-12">
      {/* Left Brand & Visual Showcase Panel (5 cols) */}
      <aside className="relative flex flex-col justify-between border-b border-border bg-card/50 p-6 sm:p-8 lg:col-span-5 lg:border-r lg:border-b-0 lg:p-10">
        {/* Top Row: Brand + Theme Toggle */}
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-85"
          >
            <Image
              src="/logo.svg"
              alt="CheckSphere logo"
              width={26}
              height={26}
              priority
              className="size-6.5"
            />
            <span className="text-base font-bold tracking-tight">CheckSphere</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              <span>Home</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* Centerpiece: Compact Headline + Full Flat 8x8 Chessboard */}
        <div className="my-8 space-y-5 lg:my-0">
          <div className="space-y-2.5">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              <span className="hero-3d-text block">
                {isSignIn ? "Return to the" : "Step Into"}
              </span>
              <span className="hero-3d-gold block">
                {isSignIn ? "3D Chess Arena." : "Three Dimensions."}
              </span>
            </h1>

            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {isSignIn
                ? "Resume rated 3D PvP matches, Stockfish battles, and AI coaching."
                : "Play real-time 3D PvP, challenge 5-tier Stockfish AI, and train with your AI Tutor."}
            </p>
          </div>

          {/* Full Flat 8x8 Chessboard Card */}
          <div className="overflow-hidden rounded-2xl border border-border bg-background/85 p-4 shadow-lg">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-500">
                <Target className="size-3.5" />
                <span>AI Chess Tutor • 4. Ng5!</span>
              </span>
              <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                +1.85
              </span>
            </div>

            <div className="relative mx-auto aspect-square w-full max-w-[272px] overflow-hidden rounded-lg border-2 border-border shadow-md">
              <div className="grid h-full w-full grid-cols-8 grid-rows-8">
                {RANKS.map((rank, rIdx) =>
                  FILES.map((file, fIdx) => {
                    const sq = `${file}${rank}`;
                    const isDark = (rIdx + fIdx) % 2 === 1;
                    const occupant = FULL_BOARD_PIECES[sq];
                    const isSource = sq === "f3";
                    const isTarget = sq === "g5";
                    const isThreat = sq === "f7";

                    return (
                      <div
                        key={sq}
                        className={cn(
                          "relative flex items-center justify-center select-none",
                          isDark ? "bg-zinc-700/90" : "bg-stone-200",
                          isSource &&
                            "bg-amber-500/25 ring-2 ring-inset ring-amber-400",
                          isTarget &&
                            "bg-amber-500/40 ring-2 ring-inset ring-amber-400",
                          isThreat &&
                            "bg-rose-500/30 ring-2 ring-inset ring-rose-500/85"
                        )}
                      >
                        {fIdx === 0 && (
                          <span
                            className={cn(
                              "pointer-events-none absolute top-0.5 left-0.5 text-[7px] font-semibold leading-none opacity-65",
                              isDark ? "text-stone-200" : "text-zinc-700"
                            )}
                          >
                            {rank}
                          </span>
                        )}
                        {rIdx === 7 && (
                          <span
                            className={cn(
                              "pointer-events-none absolute right-0.5 bottom-0.5 text-[7px] font-semibold leading-none opacity-65",
                              isDark ? "text-stone-200" : "text-zinc-700"
                            )}
                          >
                            {file}
                          </span>
                        )}

                        {occupant && (
                          <span
                            className={cn(
                              "relative z-10 text-base leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] sm:text-lg",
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

              {/* Golden Move Arrow (f3 -> g5) */}
              <svg
                viewBox="0 0 800 800"
                className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="auth-tutor-arrow"
                    markerWidth="6"
                    markerHeight="6"
                    refX="4"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L6,3 L0,6 Z" fill="rgb(245 158 11)" />
                  </marker>
                </defs>
                <line
                  x1="550"
                  y1="550"
                  x2="638"
                  y2="372"
                  stroke="rgb(245 158 11)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeOpacity="0.9"
                  markerEnd="url(#auth-tutor-arrow)"
                />
              </svg>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px] text-muted-foreground">
              <span>Knight pressures f7</span>
              <span className="font-mono text-foreground">Stockfish + eve</span>
            </div>
          </div>
        </div>

        {/* Footer Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Made with 💖 by Vivek.</span>
          <span>Secured by Clerk</span>
        </div>
      </aside>

      {/* Right Auth Component Panel (wider 7 cols) */}
      <main className="relative flex items-center justify-center overflow-hidden p-6 sm:p-10 lg:col-span-7 lg:p-14">
        {/* Subtle 3D Perspective Coordinate Plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[320px] overflow-hidden perspective-[900px]"
        >
          <div className="mx-auto h-[460px] w-[140%] translate-x-[-14%] origin-bottom transform-[rotateX(68deg)] bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[56px_56px] opacity-50 mask-[linear-gradient(to_top,#000_20%,transparent_100%)]" />
        </div>
        <div className="flex w-full max-w-md justify-center">
          {children}
        </div>
      </main>
    </div>
  );
}