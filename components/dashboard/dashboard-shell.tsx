"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  Bot,
  Box,
  Clock,
  Compass,
  Crown,
  Flame,
  GraduationCap,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

const TIME_CONTROLS = ["3+0", "5+0", "10+0", "15+10"] as const;

const AI_LEVELS = [
  { level: 1, label: "Lvl 1", name: "Beginner", elo: "800" },
  { level: 2, label: "Lvl 2", name: "Casual", elo: "1200" },
  { level: 3, label: "Lvl 3", name: "Intermediate", elo: "1600" },
  { level: 4, label: "Lvl 4", name: "Advanced", elo: "2000" },
  { level: 5, label: "Lvl 5", name: "Grandmaster", elo: "2600+" },
];

type DashboardShellProps = {
  clerkUserId: string;
};

export function DashboardShell({ clerkUserId }: DashboardShellProps) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const ensureUser = useMutation(api.users.ensureCurrentUser);
  const summary = useQuery(
    api.dashboard.getDashboardSummary,
    isAuthenticated ? {} : "skip"
  );

  const syncedRef = useRef(false);
  const [selectedTimeControl, setSelectedTimeControl] =
    useState<(typeof TIME_CONTROLS)[number]>("5+0");
  const [selectedAiLevel, setSelectedAiLevel] = useState(3);
  const [selectedSide, setSelectedSide] = useState<"w" | "b" | "random">("w");

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current) return;
    if (summary === null) {
      syncedRef.current = true;
      void ensureUser().catch(() => {
        syncedRef.current = false;
      });
    }
  }, [isAuthenticated, summary, ensureUser]);

  const user = summary?.user;
  const activeGames = summary?.activeGames ?? [];
  const recentGames = summary?.recentGames ?? [];
  const leaderboard = summary?.leaderboard ?? [];
  const activeLevelInfo = AI_LEVELS[selectedAiLevel - 1];

  return (
    <div className="space-y-6">
      {/* Gaming Hero HUD Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-full w-1/2 bg-[linear-gradient(to_left,oklch(0.75_0.15_75/0.07),transparent)]"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                <Flame className="size-3" />
                {isLoading
                  ? "Connecting..."
                  : isAuthenticated
                    ? "Convex Realtime Synced"
                    : "Authenticating..."}
              </span>
              <code className="font-mono text-[11px] text-muted-foreground">
                {clerkUserId}
              </code>
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to play{user ? `, ${user.username}` : ""}?
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Enter the 3D arena—queue for rated PvP, battle Stockfish with our
              conversational Vercel{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
                eve
              </code>{" "}
              opponent, or train with the AI Chess Tutor.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link href="/dashboard/pvp">
                <Button size="sm" className="gap-1.5 rounded-xl">
                  <Swords className="size-3.5" />
                  <span>Quick PvP</span>
                </Button>
              </Link>
              <Link href="/dashboard/ai">
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 rounded-xl"
                >
                  <Bot className="size-3.5 text-amber-500" />
                  <span>Play vs Stockfish</span>
                </Button>
              </Link>
              <Link href="/dashboard/sandbox">
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1.5 rounded-xl"
                >
                  <Box className="size-3.5" />
                  <span>3D Sandbox</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* Player Telemetry Tiles */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto">
            <div className="rounded-xl border border-amber-500/35 bg-background/80 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                ELO Rating
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-500">
                {user?.rating ?? 1200}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/80 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Wins
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {user?.wins ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/80 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Draws
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {user?.draws ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/80 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Losses
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {user?.losses ?? 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Play Mode Cards */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Card 1: Online PvP Matchmaking */}
        <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                <Swords className="size-5" />
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                {summary?.queueEntry ? "In Queue" : "Rated PvP"}
              </Badge>
            </div>
            <CardTitle className="pt-2">Online PvP Matchmaking</CardTitle>
            <CardDescription>
              Match against real Clerk-authenticated opponents with live clocks
              and server-validated moves.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground">
              Select Time Control
            </p>
            <div className="grid grid-cols-4 gap-2">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc}
                  type="button"
                  onClick={() => setSelectedTimeControl(tc)}
                  className={cn(
                    "cursor-pointer rounded-lg border py-2 font-mono text-xs font-medium transition-colors",
                    selectedTimeControl === tc
                      ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tc}
                </button>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/dashboard/pvp" className="w-full">
              <Button className="w-full gap-2 rounded-xl" variant="default">
                <Clock className="size-4" />
                <span>Open PvP Lobby ({selectedTimeControl})</span>
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>

        {/* Card 2: Stockfish AI + Vercel eve Opponent */}
        <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Bot className="size-5" />
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                {activeLevelInfo.elo} ELO
              </Badge>
            </div>
            <CardTitle className="pt-2">Stockfish AI + eve Rival</CardTitle>
            <CardDescription>
              Battle 5 calibrated Stockfish tiers while our Vercel{" "}
              <code className="font-mono text-foreground">eve</code> agent talks
              with you during gameplay.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-muted-foreground">
                Difficulty: {activeLevelInfo.name}
              </span>
              <div className="flex gap-1">
                {(["w", "b", "random"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setSelectedSide(side)}
                    className={cn(
                      "cursor-pointer rounded border px-2 py-0.5 text-[11px] font-medium capitalize transition-colors",
                      selectedSide === side
                        ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {side === "w" ? "White" : side === "b" ? "Black" : "Rand"}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {AI_LEVELS.map((tier) => (
                <button
                  key={tier.level}
                  type="button"
                  onClick={() => setSelectedAiLevel(tier.level)}
                  className={cn(
                    "cursor-pointer rounded-lg border py-2 text-center text-xs font-medium transition-colors",
                    selectedAiLevel === tier.level
                      ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/dashboard/ai" className="w-full">
              <Button className="w-full gap-2 rounded-xl" variant="outline">
                <Bot className="size-4 text-amber-500" />
                <span>Configure Level {selectedAiLevel} Match</span>
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>

        {/* Card 3: AI Chess Tutor */}
        <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                <GraduationCap className="size-5" />
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                6 Tools
              </Badge>
            </div>
            <CardTitle className="pt-2">AI Chess Tutor (eve)</CardTitle>
            <CardDescription>
              Interactive coaching with 3D best-move arrows, threat highlights,
              and real-time Q&amp;A.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {[
                "analyze_position",
                "highlight_squares_3d",
                "explain_best_move",
                "evaluate_user_move",
                "get_opening_info",
                "show_variation_line",
              ].map((tool) => (
                <span
                  key={tool}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background/70 px-2 py-1 font-mono text-[10px] text-muted-foreground"
                >
                  <Compass className="size-3 text-amber-500" />
                  {tool}
                </span>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Link href="/dashboard/tutor" className="w-full">
              <Button className="w-full gap-2 rounded-xl" variant="outline">
                <Sparkles className="size-4 text-amber-500" />
                <span>Open AI Chess Tutor</span>
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </section>

      {/* Lower 2-Column Workspace */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Active & Recent Matches */}
        <Card className="rounded-2xl border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Active &amp; Recent Matches</CardTitle>
                <CardDescription>
                  Live Convex game records for your account
                </CardDescription>
              </div>
              <Badge variant="secondary" className="font-mono text-xs">
                {activeGames.length} active
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {activeGames.length === 0 && recentGames.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/40 px-6 py-10 text-center">
                <Box className="mb-3 size-8 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  No matches played yet
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  Your 3D PvP and Stockfish AI games will appear here in real
                  time as you play.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {[...activeGames, ...recentGames].map((game) => (
                  <div
                    key={game._id}
                    className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {game.mode}
                      </Badge>
                      <div>
                        <p className="font-medium text-foreground">
                          {game.mode === "ai"
                            ? `vs Stockfish (Lvl ${game.aiDifficulty ?? 1})`
                            : `Online PvP (${game.timeControl})`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Turn: {game.turn === "w" ? "White" : "Black"} •{" "}
                          {game.status}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {game.result ?? "In progress"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Players Leaderboard */}
        <Card className="rounded-2xl border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="size-4 text-amber-500" />
                  <span>Top Players</span>
                </CardTitle>
                <CardDescription>
                  Highest ELO ratings on CheckSphere
                </CardDescription>
              </div>
              <Link
                href="/dashboard/leaderboard"
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-500 hover:underline"
              >
                <span>View all</span>
                <Crown className="size-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {leaderboard.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Syncing player standings...
              </p>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((player, index) => (
                  <div
                    key={player._id}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm",
                      player._id === user?._id
                        ? "border-amber-500/45 bg-amber-500/8"
                        : "border-border bg-background/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 font-mono text-xs font-semibold text-muted-foreground">
                        #{index + 1}
                      </span>
                      <div>
                        <p className="font-medium text-foreground">
                          {player.username}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {player.wins}W • {player.draws}D • {player.losses}L
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                      {player.rating}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}