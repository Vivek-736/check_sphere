"use client";

import { useMemo, useState } from "react";
import { createAvatar } from "@dicebear/core";
import {
  avataaars,
  botttsNeutral,
  lorelei,
  pixelArt,
  shapes,
  thumbs,
} from "@dicebear/collection";
import {
  Bot,
  Percent,
  Settings2,
  Shuffle,
  Swords,
  Trophy,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type AvatarStyleId =
  | "bottts"
  | "avataaars"
  | "lorelei"
  | "pixel"
  | "shapes"
  | "thumbs";

const AVATAR_STYLES: { id: AvatarStyleId; label: string }[] = [
  { id: "bottts", label: "Bottts" },
  { id: "avataaars", label: "Avataaars" },
  { id: "lorelei", label: "Lorelei" },
  { id: "pixel", label: "Pixel Art" },
  { id: "shapes", label: "Shapes" },
  { id: "thumbs", label: "Thumbs" },
];

function generateDiceBearUri(styleId: AvatarStyleId, seed: string): string {
  switch (styleId) {
    case "avataaars":
      return createAvatar(avataaars, { seed, size: 128 }).toDataUri();
    case "lorelei":
      return createAvatar(lorelei, { seed, size: 128 }).toDataUri();
    case "pixel":
      return createAvatar(pixelArt, { seed, size: 128 }).toDataUri();
    case "shapes":
      return createAvatar(shapes, { seed, size: 128 }).toDataUri();
    case "thumbs":
      return createAvatar(thumbs, { seed, size: 128 }).toDataUri();
    case "bottts":
    default:
      return createAvatar(botttsNeutral, { seed, size: 128 }).toDataUri();
  }
}

type StatCategory = {
  id: string;
  title: string;
  subtitle: string;
  icon: typeof Trophy;
  iconBg: string;
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: string;
};

const STATIC_CATEGORIES: StatCategory[] = [
  {
    id: "combined",
    title: "Combined Record",
    subtitle: "All Online PvP & Stockfish AI matches",
    icon: Trophy,
    iconBg: "bg-amber-500/15 text-amber-500",
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: "0%",
  },
  {
    id: "online",
    title: "Online PvP",
    subtitle: "Rated multiplayer matches against real players",
    icon: Swords,
    iconBg: "bg-sky-500/15 text-sky-500",
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: "0%",
  },
  {
    id: "ai",
    title: "vs Stockfish AI",
    subtitle: "Matches against AI difficulty levels 1–5",
    icon: Bot,
    iconBg: "bg-violet-500/15 text-violet-500",
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: "0%",
  },
];

export function ProfileView() {
  const [styleId, setStyleId] = useState<AvatarStyleId>("bottts");
  const [seed, setSeed] = useState("CheckSphere-Player");

  const avatarUri = useMemo(
    () => generateDiceBearUri(styleId, seed),
    [styleId, seed]
  );

  function handleRandomizeAvatar() {
    setSeed(`CheckSphere-${Math.random().toString(36).slice(2, 8)}`);
  }

  return (
    <div className="flex flex-1 flex-col gap-4 lg:gap-5">
      {/* Settings Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Settings2 className="size-4 text-amber-500" />
          <span className="text-sm font-semibold tracking-tight">
            Player Profile &amp; Preferences
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">Appearance</span>
          <ThemeToggle />
        </div>
      </div>

      {/* Player Avatar & Identity Card */}
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardContent className="flex flex-col justify-between gap-6 p-6 lg:flex-row lg:items-center">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-500/45 bg-background shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarUri}
                alt="Player DiceBear avatar"
                className="size-full object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">Player</h1>
                <Badge
                  variant="outline"
                  className="border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-500"
                >
                  0 Total Games
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Default DiceBear avatar • Pick a style or randomize below
              </p>

              {/* Avatar Style Switcher */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {AVATAR_STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStyleId(item.id)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      styleId === item.id
                        ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                        : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleRandomizeAvatar}
                  className="ml-1 gap-1 rounded-lg"
                >
                  <Shuffle className="size-3" />
                  <span>Randomize</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Combined Top Summary Pills */}
          <div className="grid grid-cols-3 gap-3 sm:w-auto">
            <div className="rounded-xl border border-border bg-background/70 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Total Wins
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-500">
                0
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Total Losses
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">0</p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Win %
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">0%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Categorized Stats: Combined, Online PvP, vs Stockfish AI */}
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
        {STATIC_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <Card
              key={cat.id}
              className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl",
                      cat.iconBg
                    )}
                  >
                    <Icon className="size-5" />
                  </div>
                  <Badge variant="outline" className="gap-1 font-mono text-xs">
                    <Percent className="size-3 text-amber-500" />
                    <span>{cat.winRate} Win Rate</span>
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-lg">{cat.title}</CardTitle>
                <CardDescription className="text-xs">
                  {cat.subtitle}
                </CardDescription>
              </CardHeader>

              <CardContent className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Wins
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-amber-500">
                    {cat.wins}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Losses
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold">
                    {cat.losses}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Draws
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold">
                    {cat.draws}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Total
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold">
                    {cat.total}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}