"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { Crown, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api } from "@/convex/_generated/api";

export default function LeaderboardPage() {
  const { isAuthenticated } = useConvexAuth();
  const players = useQuery(
    api.dashboard.getLeaderboard,
    isAuthenticated ? {} : "skip"
  );

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Trophy className="size-5" />
              </div>
              <div>
                <CardTitle>Global ELO Leaderboard</CardTitle>
                <CardDescription>
                  Live top 25 CheckSphere players ranked by rating
                </CardDescription>
              </div>
            </div>
            <Crown className="size-5 text-amber-500" />
          </div>
        </CardHeader>
        <CardContent>
          {!players ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Loading standings...
            </p>
          ) : players.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No ranked players yet. Sign in to claim #1!
            </p>
          ) : (
            <div className="space-y-2.5">
              {players.map((player, index) => (
                <div
                  key={player._id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-7 font-mono text-xs font-bold text-amber-500">
                      #{index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">
                        {player.username}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {player.wins} Wins • {player.draws} Draws •{" "}
                        {player.losses} Losses
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs">
                    {player.rating} ELO
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}