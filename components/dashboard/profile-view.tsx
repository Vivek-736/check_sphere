"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { createAvatar } from "@dicebear/core";
import {
  avataaars,
  botttsNeutral,
  lorelei,
  pixelArt,
  shapes,
  thumbs,
} from "@dicebear/collection";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  Bot,
  Check,
  Loader2,
  Percent,
  Save,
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
import { api } from "@/convex/_generated/api";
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

export function ProfileView() {
  const { user: clerkUser } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const ensureUser = useMutation(api.users.ensureCurrentUser);
  const updateAvatar = useMutation(api.users.updateUserAvatar);
  const stats = useQuery(
    api.dashboard.getProfileStats,
    isAuthenticated ? {} : "skip"
  );

  const syncedRef = useRef(false);
  const [styleId, setStyleId] = useState<AvatarStyleId>("bottts");
  const [seed, setSeed] = useState("CheckSphere-Player");
  const [hasEditedAvatar, setHasEditedAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const clerkDisplayName =
    clerkUser?.username ??
    clerkUser?.fullName ??
    clerkUser?.firstName ??
    clerkUser?.primaryEmailAddress?.emailAddress?.split("@")[0];

  useEffect(() => {
    if (!isAuthenticated || syncedRef.current || stats === undefined) return;
    if (stats === null) {
      syncedRef.current = true;
      void ensureUser({
        username: clerkDisplayName,
        avatarUrl: clerkUser?.imageUrl,
      }).catch(() => {
        syncedRef.current = false;
      });
    }
  }, [
    isAuthenticated,
    stats,
    clerkDisplayName,
    clerkUser?.imageUrl,
    ensureUser,
  ]);

  const generatedAvatarUri = useMemo(
    () => generateDiceBearUri(styleId, seed),
    [styleId, seed]
  );

  const savedDiceBearUri = stats?.user.avatarUrl?.startsWith(
    "data:image/svg+xml"
  )
    ? stats.user.avatarUrl
    : null;

  const displayedAvatarUri = hasEditedAvatar
    ? generatedAvatarUri
    : (savedDiceBearUri ?? generatedAvatarUri);

  function handleSelectStyle(nextStyle: AvatarStyleId) {
    setStyleId(nextStyle);
    setHasEditedAvatar(true);
    setSavedNotice(false);
  }

  function handleRandomizeAvatar() {
    setSeed(`CheckSphere-${Math.random().toString(36).slice(2, 8)}`);
    setHasEditedAvatar(true);
    setSavedNotice(false);
  }

  async function handleSaveAvatar() {
    if (!isAuthenticated || isSaving) return;
    setIsSaving(true);
    try {
      await updateAvatar({ avatarUrl: generatedAvatarUri });
      setHasEditedAvatar(false);
      setSavedNotice(true);
    } finally {
      setIsSaving(false);
    }
  }

  const combined = stats?.combined ?? {
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: "0%",
  };
  const online = stats?.online ?? {
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: "0%",
  };
  const ai = stats?.ai ?? {
    wins: 0,
    losses: 0,
    draws: 0,
    total: 0,
    winRate: "0%",
  };

  const categories = [
    {
      id: "combined",
      title: "Combined Record",
      subtitle: "All Online PvP & Stockfish AI matches",
      icon: Trophy,
      iconBg: "bg-amber-500/15 text-amber-500",
      ...combined,
    },
    {
      id: "online",
      title: "Online PvP",
      subtitle: "Rated multiplayer matches against real players",
      icon: Swords,
      iconBg: "bg-sky-500/15 text-sky-500",
      ...online,
    },
    {
      id: "ai",
      title: "vs CheckSphere AI",
      subtitle: "Matches against AI difficulty levels 1–5",
      icon: Bot,
      iconBg: "bg-violet-500/15 text-violet-500",
      ...ai,
    },
  ];

  const playerName =
    stats?.user.username && stats.user.username !== "Player"
      ? stats.user.username
      : (clerkDisplayName ?? "Player");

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
                src={displayedAvatarUri}
                alt="Player DiceBear avatar"
                className="size-full object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {playerName}
                </h1>
                <Badge
                  variant="outline"
                  className="border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-500"
                >
                  {stats?.user.rating ?? 1200} ELO
                </Badge>
                <Badge variant="outline" className="font-mono text-xs">
                  {combined.total} Total Games
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Customize your DiceBear avatar and save it to your profile
              </p>

              {/* Avatar Style Switcher + Randomize + Save */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {AVATAR_STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectStyle(item.id)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      styleId === item.id && (hasEditedAvatar || !savedDiceBearUri)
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
                {hasEditedAvatar && (
                  <Button
                    type="button"
                    size="xs"
                    disabled={isSaving}
                    onClick={handleSaveAvatar}
                    className="gap-1 rounded-lg"
                  >
                    {isSaving ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      <Save className="size-3" />
                    )}
                    <span>{isSaving ? "Saving..." : "Save"}</span>
                  </Button>
                )}
                {savedNotice && !hasEditedAvatar && (
                  <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-emerald-500">
                    <Check className="size-3.5" />
                    <span>Saved</span>
                  </span>
                )}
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
                {combined.wins}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Total Losses
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {combined.losses}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/70 px-4 py-3 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Win %
              </p>
              <p className="mt-1 font-mono text-2xl font-bold">
                {combined.winRate}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Categorized Stats: Combined, Online PvP, vs CheckSphere AI */}
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-5">
        {categories.map((cat) => {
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