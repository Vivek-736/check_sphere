import Image from "next/image";
import {
  ArrowRight,
  Bot,
  Box,
  Check,
  Compass,
  Cpu,
  Crown,
  Eye,
  GraduationCap,
  Layers,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import { GoToDashboardButton } from "@/components/go-to-dashboard-button";
import { InteractiveBoardPreview } from "@/components/landing/interactive-board-preview";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const STOCKFISH_TIERS = [
  {
    level: "Level 1",
    name: "Beginner",
    elo: "~800 ELO",
    desc: "Gentle openings and forgiving tactics while you learn the board.",
    accent: "bg-emerald-500/15 text-emerald-500",
  },
  {
    level: "Level 2",
    name: "Casual",
    elo: "~1200 ELO",
    desc: "Develops pieces cleanly and punishes hanging material.",
    accent: "bg-sky-500/15 text-sky-500",
  },
  {
    level: "Level 3",
    name: "Intermediate",
    elo: "~1600 ELO",
    desc: "Calculates 8-ply combinations and defends endgames solidly.",
    accent: "bg-amber-500/15 text-amber-500",
  },
  {
    level: "Level 4",
    name: "Advanced",
    elo: "~2000 ELO",
    desc: "Tournament-grade positional pressure and sharp tactical vision.",
    accent: "bg-orange-500/15 text-orange-500",
  },
  {
    level: "Level 5",
    name: "Grandmaster",
    elo: "2600+ ELO",
    desc: "Full-strength Stockfish engine at depth 18+ with zero mercy.",
    accent: "bg-rose-500/15 text-rose-500",
  },
];

const TUTOR_TOOLS = [
  {
    name: "analyze_position",
    label: "MultiPV Engine Scan",
    desc: "Evaluates the current FEN across top 3 candidate lines with centipawn & mate scores.",
  },
  {
    name: "highlight_squares_3d",
    label: "3D Visual Overlays",
    desc: "Draws glowing 3D directional arrows and threat rings directly on the Three.js board.",
  },
  {
    name: "explain_best_move",
    label: "Plain-English Reasoning",
    desc: "Translates engine calculations into clear strategic and tactical takeaways.",
  },
  {
    name: "evaluate_user_move",
    label: "Move Quality Grading",
    desc: "Classifies your move as Brilliant, Best, Good, Inaccuracy, Mistake, or Blunder.",
  },
  {
    name: "get_opening_info",
    label: "Opening & ECO Explorer",
    desc: "Identifies the opening name, ECO code, and key middlegame plans.",
  },
  {
    name: "show_variation_line",
    label: "What-If Continuations",
    desc: "Walks through 3–5 ply variations so you see why a tactic works or fails.",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Subtle architectural background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[64px_64px] opacity-[0.18]"
      />

      {/* Liquid Glass Scroll-Aware Navbar */}
      <LandingNavbar />

      <main>
        {/* HERO SECTION */}
        <section className="relative mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 sm:pt-28 sm:pb-24 lg:px-8 lg:pt-32">
          {/* 3D Perspective Coordinate Plane */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[360px] overflow-hidden perspective-[900px]"
          >
            <div className="mx-auto h-[520px] w-[140%] translate-x-[-14%] origin-bottom transform-[rotateX(68deg)] bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[56px_56px] opacity-65 mask-[linear-gradient(to_top,#000_25%,transparent_100%)]" />
          </div>
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
            <div className="animate-hero-badge inline-flex flex-wrap items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-xs">
              <span className="inline-block size-2 rounded-full bg-emerald-500" />
              <span>3D Multiplayer • Stockfish AI • Vercel eve Agents</span>
            </div>

            <h1 className="animate-hero-lead text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Master Chess in{" "}
              <span className="block text-emerald-500">Three Dimensions.</span>
            </h1>

            <p className="animate-hero-support max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Play real-time 3D PvP matches against authenticated players,
              challenge calibrated Stockfish AI from Beginner to Grandmaster
              with a conversational
              opponent, and unlock an interactive Pro AI Tutor that visually
              shows your best next move on the board.
            </p>

            <div className="animate-hero-support flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
              <GoToDashboardButton size="lg" className="h-11 gap-2 px-6 text-base">
                <span>Play Now — Go to Dashboard</span>
                <ArrowRight className="size-4" />
              </GoToDashboardButton>

              <GoToDashboardButton
                size="lg"
                variant="outline"
                className="h-11 gap-2 px-5 text-base"
              >
                <Sparkles className="size-4 text-amber-500" />
                <span>Try Pro AI Tutor</span>
              </GoToDashboardButton>
            </div>

            {/* Tech Stack Strip */}
            <div className="animate-hero-badge flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Box className="size-3.5 text-foreground/70" />
                Three.js 3D
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="size-3.5 text-foreground/70" />
                Convex Realtime
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="size-3.5 text-foreground/70" />
                Stockfish WASM
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Bot className="size-3.5 text-foreground/70" />
                Vercel eve
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-foreground/70" />
                Clerk Auth &amp; Billing
              </span>
            </div>
          </div>

          {/* Wide Horizontal App-Window Showcase Below */}
          <div className="animate-hero-visual mt-12 sm:mt-14">
            <InteractiveBoardPreview />
          </div>
        </section>

        <Separator className="mx-auto max-w-7xl opacity-60" />

        {/* BENTO FEATURES SECTION */}
        <section
          id="features"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <Badge variant="outline" className="mb-3">
              Core Platform
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to play, compete, and improve
            </h2>
            <p className="mt-3 text-muted-foreground sm:text-lg">
              Built from the ground up with real-time multiplayer infrastructure,
              spatial 3D rendering, and agentic chess coaching.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Card className="hover-card-lift border-border bg-card shadow-xs">
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
                  <Box className="size-5" />
                </div>
                <CardTitle>Three.js 3D Arena</CardTitle>
                <CardDescription>
                  Orbitable camera, raycasted piece selection, legal-move
                  indicators, and smooth piece animations.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Includes a dedicated 3D overlay layer for tactical arrows and
                threat highlights.
              </CardContent>
            </Card>

            <Card className="hover-card-lift border-border bg-card shadow-xs">
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                  <Swords className="size-5" />
                </div>
                <CardTitle>Online PvP Matchmaking</CardTitle>
                <CardDescription>
                  Sign in with Clerk and enter ELO-matched queues powered by
                  Convex real-time subscriptions.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Authoritative server-side move validation, live clocks, and
                automatic rating updates.
              </CardContent>
            </Card>

            <Card className="hover-card-lift border-border bg-card shadow-xs">
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500">
                  <Bot className="size-5" />
                </div>
                <CardTitle>Stockfish + eve Opponent</CardTitle>
                <CardDescription>
                  Battle 5 calibrated Stockfish tiers while a Vercel{" "}
                  <code className="font-mono text-foreground">eve</code> agent
                  talks with you mid-game.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Reacts dynamically to openings, captures, blunders, and
                evaluation swings.
              </CardContent>
            </Card>

            <Card className="hover-card-lift border-border bg-card shadow-xs">
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                  <GraduationCap className="size-5" />
                </div>
                <CardTitle>Pro AI Chess Tutor</CardTitle>
                <CardDescription>
                  Unlocked via Clerk Billing—an on-screen{" "}
                  <code className="font-mono text-foreground">eve</code> tutor
                  with 6 specialized teaching tools.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Ask questions in chat and see the best move drawn directly onto
                your 3D board.
              </CardContent>
            </Card>
          </div>
        </section>

        {/* AI OPPONENT & 5 DIFFICULTY LEVELS */}
        <section
          id="ai-opponent"
          className="scroll-mt-20 border-y border-border/60 bg-muted/25 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5">
                <Badge variant="outline">Stockfish Engine + Vercel eve</Badge>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  5 Difficulty Levels. One Conversational Rival.
                </h2>
                <p className="leading-relaxed text-muted-foreground">
                  Whether you are playing your very first game or sharpening
                  grandmaster endgames, Stockfish scales cleanly across five
                  calibrated tiers—paired with a Vercel{" "}
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                    eve
                  </code>{" "}
                  opponent agent that brings every match to life.
                </p>

                {/* Sample eve Opponent Dialogue Card */}
                <Card className="border-border/80 bg-card/90">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
                          <MessageSquare className="size-4" />
                        </span>
                        <span className="text-sm font-semibold">
                          Live eve Opponent Feed
                        </span>
                      </div>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        Level 3 • 1600 ELO
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5 text-sm">
                    <div className="rounded-lg bg-muted/60 p-2.5 text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        AI (eve):
                      </span>{" "}
                      &ldquo;Bold queen sacrifice! Let&apos;s see if you spotted
                      the back-rank mate after 18...Rxd1+.&rdquo;
                    </div>
                    <div className="rounded-lg border border-border/60 bg-background/70 p-2.5 text-muted-foreground">
                      <span className="font-semibold text-foreground">You:</span>{" "}
                      &ldquo;Did you expect 19. Bf1?&rdquo;
                    </div>
                  </CardContent>
                </Card>

                <GoToDashboardButton className="gap-2">
                  <span>Challenge AI in Dashboard</span>
                  <ArrowRight className="size-4" />
                </GoToDashboardButton>
              </div>

              <div className="space-y-3 lg:col-span-7">
                {STOCKFISH_TIERS.map((tier) => (
                  <div
                    key={tier.level}
                    className="hover-card-lift flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-card/85 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3.5 sm:items-center">
                      <span
                        className={`inline-flex shrink-0 items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${tier.accent}`}
                      >
                        {tier.level}
                      </span>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {tier.name}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {tier.desc}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="w-fit shrink-0 font-mono text-xs"
                    >
                      {tier.elo}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* PRO AI TUTOR & TEACHING TOOLS */}
        <section
          id="pro-tutor"
          className="scroll-mt-20 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
        >
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <Badge className="mb-3 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/20">
              Pro Feature • ai_tutor
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              An On-Screen AI Tutor That Shows You Why
            </h2>
            <p className="mt-3 text-muted-foreground sm:text-lg">
              Pro members unlock a dedicated Vercel{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                eve
              </code>{" "}
              chess coach equipped with visual 3D board overlays and interactive
              analysis tools.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TUTOR_TOOLS.map((tool) => (
              <Card
                key={tool.name}
                className="hover-card-lift border-border bg-card shadow-xs"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Compass className="size-4 text-emerald-500" />
                      {tool.label}
                    </span>
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {tool.name}
                    </code>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {tool.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <GoToDashboardButton size="lg" variant="outline" className="gap-2">
              <Eye className="size-4 text-emerald-500" />
              <span>Open Pro Tutor in Dashboard</span>
              <ArrowRight className="size-4" />
            </GoToDashboardButton>
          </div>
        </section>

        {/* PRICING SECTION (Clerk Billing) */}
        <section
          id="pricing"
          className="scroll-mt-20 border-t border-border/60 bg-muted/25 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Clerk Billing • Monthly &amp; Annual
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Simple, Transparent Plans
              </h2>
              <p className="mt-3 text-muted-foreground sm:text-lg">
                Play 3D PvP and Stockfish AI free forever. Upgrade to Pro for
                $9.99/month—or save with annual billing—to unlock your visual
                AI Chess Tutor.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Free Plan */}
              <Card className="flex flex-col justify-between border-border/80 bg-card/85">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl">Free</CardTitle>
                    <Badge variant="secondary">Starter</Badge>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight">$0</span>
                    <span className="text-sm text-muted-foreground">/ forever</span>
                  </div>
                  <CardDescription className="pt-1">
                    Everything you need to play 3D chess online and against AI.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {[
                    "Full Three.js 3D chessboard & piece animations",
                    "Online PvP matchmaking with Clerk + Convex sync",
                    "Stockfish AI across all 5 difficulty levels",
                    "Conversational Vercel eve AI opponent chat",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      <span className="text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </CardContent>
                <CardFooter>
                  <GoToDashboardButton
                    variant="outline"
                    className="w-full gap-2"
                  >
                    <span>Start Playing Free</span>
                    <ArrowRight className="size-4" />
                  </GoToDashboardButton>
                </CardFooter>
              </Card>

              {/* Pro Plan */}
              <Card className="relative flex flex-col justify-between border-emerald-500/50 bg-card shadow-xl shadow-emerald-500/5">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <Crown className="size-5 text-amber-500" />
                      <span>Pro</span>
                    </CardTitle>
                    <Badge className="bg-emerald-500 text-white hover:bg-emerald-600">
                      AI Tutor Included
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight">
                      $9.99
                    </span>
                    <span className="text-sm text-muted-foreground">
                      / month
                    </span>
                    <Badge variant="outline" className="text-[11px]">
                      Annual option available
                    </Badge>
                  </div>
                  <CardDescription className="pt-1">
                    Unlock the visual 3D AI Chess Tutor and interactive coaching
                    tools.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {[
                    "Everything in Free (3D PvP + 5-level AI)",
                    "On-screen Pro AI Tutor powered by Vercel eve",
                    "Visual 3D best-move arrows & threat highlights",
                    "Interactive Q&A chat during live or review play",
                    "Full teaching toolset: MultiPV, move grading & ECO openings",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      <span className="text-foreground">{item}</span>
                    </div>
                  ))}
                </CardContent>
                <CardFooter>
                  <GoToDashboardButton className="w-full gap-2">
                    <span>Upgrade to Pro in Dashboard</span>
                    <ArrowRight className="size-4" />
                  </GoToDashboardButton>
                </CardFooter>
              </Card>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-12 text-center shadow-lg sm:px-12 sm:py-16">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
              <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-background shadow-xs">
                <Layers className="size-6 text-emerald-500" />
              </div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Your 3D Chessboard Awaits
              </h2>
              <p className="text-muted-foreground sm:text-lg">
                Sign in to enter the arena, queue for a rated PvP match, or
                spar with Stockfish and your AI coach.
              </p>
              <GoToDashboardButton size="lg" className="h-11 gap-2 px-7 text-base">
                <span>Go to Dashboard</span>
                <ArrowRight className="size-4" />
              </GoToDashboardButton>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border/60 py-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-4 px-4 text-xs text-muted-foreground sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="flex items-center justify-center gap-2 lg:justify-start">
            <Image
              src="/logo.svg"
              alt="CheckSphere logo"
              width={20}
              height={20}
            />
            <span className="font-medium text-foreground">CheckSphere</span>
            <span>— 3D Chess Multiplayer &amp; AI Coaching</span>
          </div>

          <p className="text-center text-xs font-medium text-foreground">
            Made with 💖 by Vivek.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 lg:justify-end">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#ai-opponent" className="hover:text-foreground">
              Stockfish AI
            </a>
            <a href="#pro-tutor" className="hover:text-foreground">
              Pro Tutor
            </a>
            <a href="#pricing" className="hover:text-foreground">
              Pricing
            </a>
            <GoToDashboardButton
              variant="link"
              size="xs"
              className="h-auto p-0 text-xs"
            >
              Dashboard
            </GoToDashboardButton>
          </div>
        </div>
      </footer>
    </div>
  );
}