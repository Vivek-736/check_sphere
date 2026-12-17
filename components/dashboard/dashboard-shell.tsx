"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  ArrowRight,
  Bot,
  Box,
  Crown,
  GraduationCap,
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

type DashboardShellProps = {
  clerkUserId: string;
};

export function DashboardShell({ clerkUserId: _clerkUserId }: DashboardShellProps) {
  const { user: clerkUser } = useUser();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const ensureUser = useMutation(api.users.ensureCurrentUser);
  const summary = useQuery(
    api.dashboard.getDashboardSummary,
    isAuthenticated ? {} : "skip"
  );

  const syncedRef = useRef(false);

  const clerkDisplayName =
    clerkUser?.username ??
    clerkUser?.fullName ??
    clerkUser?.firstName ??
    clerkUser?.primaryEmailAddress?.emailAddress?.split("@")[0];

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current || summary === undefined) return;
    const needsCreate = summary === null;
    const needsNameSync =
      summary !== null &&
      Boolean(clerkDisplayName) &&
      summary.user.username !== clerkDisplayName;

    if (needsCreate || needsNameSync) {
      syncedRef.current = true;
      void ensureUser({
        username: clerkDisplayName,
        avatarUrl: clerkUser?.imageUrl,
      }).catch(() => {
        syncedRef.current = false;
      });
    }
  }, [isAuthenticated, summary, clerkDisplayName, clerkUser?.imageUrl, ensureUser]);

  const user = summary?.user;
  const displayName =
    user?.username && user.username !== "Player"
      ? user.username
      : clerkDisplayName;
  const activeGames = summary?.activeGames ?? [];
  const recentGames = summary?.recentGames ?? [];
  const leaderboard = summary?.leaderboard ?? [];
  const allMatches = [...activeGames, ...recentGames];

  return (
    <div className="flex flex-1 flex-col gap-4 lg:gap-5">
      {/* Compact Player HUD */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-500">
              <span className="size-1.5 rounded-full bg-amber-500" />
              {isLoading
                ? "Connecting..."
                : isAuthenticated
                  ? "Realtime Synced"
                  : "Authenticating..."}
            </span>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome Player
              {displayName ? (
                <span className="text-amber-500"> {displayName}</span>
              ) : null}
            </h1>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-amber-500/35 bg-background/70 px-4 py-2.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Rating
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold text-amber-500">
                {user?.rating ?? "—"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-2.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Wins
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold">
                {user?.wins ?? "—"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-2.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Draws
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold">
                {user?.draws ?? "—"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-2.5 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Losses
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold">
                {user?.losses ?? "—"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Concise 3 Mode Launch Cards */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3 lg:gap-5">
        <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex size-9 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                <Swords className="size-4.5" />
              </div>
              {summary?.queueEntry && (
                <Badge variant="outline" className="font-mono text-[11px]">
                  In Queue ({summary.queueEntry.timeControl})
                </Badge>
              )}
            </div>
            <CardTitle className="pt-2 text-base">Online PvP</CardTitle>
            <CardDescription className="text-xs">
              Rated real-time matches with live clocks.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Link href="/dashboard/pvp" className="w-full">
              <Button size="sm" className="w-full gap-1.5 rounded-xl">
                <span>Open PvP Lobby</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
              <Bot className="size-4.5" />
            </div>
            <CardTitle className="pt-2 text-base">Play vs Stockfish</CardTitle>
            <CardDescription className="text-xs">
              5 AI tiers paired with conversational{" "}
              <code className="font-mono text-foreground">eve</code> rival.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Link href="/dashboard/ai" className="w-full">
              <Button
                size="sm"
                variant="outline"
                className="w-full gap-1.5 rounded-xl"
              >
                <span>Start AI Match</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </CardFooter>
        </Card>

        <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
              <GraduationCap className="size-4.5" />
            </div>
            <CardTitle className="pt-2 text-base">AI Chess Tutor</CardTitle>
            <CardDescription className="text-xs">
              3D move arrows, threat highlights, and coaching chat.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Link href="/dashboard/tutor" className="w-full">
              <Button
                size="sm"
                variant="outline"
                className="w-full gap-1.5 rounded-xl"
              >
                <span>Open AI Tutor</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </section>

      {/* Live Convex Matches & Leaderboard (stretches to match sidebar bottom) */}
      <section className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="flex flex-col rounded-2xl border-border bg-card shadow-xs lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recent Matches</CardTitle>
              <Badge variant="secondary" className="font-mono text-xs">
                {activeGames.length} active
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            {!summary ? (
              <p className="my-auto text-center text-xs text-muted-foreground">
                Loading matches...
              </p>
            ) : allMatches.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/40 p-6 text-center">
                <Box className="mb-2 size-7 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  No matches yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Completed and active games will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {allMatches.map((game) => (
                  <div
                    key={game._id}
                    className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm"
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
                          {game.status}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {game.result ?? "Active"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col rounded-2xl border-border bg-card shadow-xs lg:col-span-5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="size-4 text-amber-500" />
                <span>Leaderboard</span>
              </CardTitle>
              <Link
                href="/dashboard/leaderboard"
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-500 hover:underline"
              >
                <span>View all</span>
                <Crown className="size-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            {!summary ? (
              <p className="my-auto text-center text-xs text-muted-foreground">
                Loading standings...
              </p>
            ) : leaderboard.length === 0 ? (
              <p className="my-auto text-center text-xs text-muted-foreground">
                No ranked players yet.
              </p>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((player, index) => (
                  <div
                    key={player._id}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-3.5 py-2 text-sm",
                      player._id === user?._id
                        ? "border-amber-500/45 bg-amber-500/8"
                        : "border-border bg-background/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 font-mono text-xs font-semibold text-muted-foreground">
                        #{index + 1}
                      </span>
                      <span className="font-medium text-foreground">
                        {player.username}
                      </span>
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