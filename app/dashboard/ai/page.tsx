import { Bot } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const LEVELS = [
  { level: 1, name: "Beginner", elo: "~800 ELO" },
  { level: 2, name: "Casual", elo: "~1200 ELO" },
  { level: 3, name: "Intermediate", elo: "~1600 ELO" },
  { level: 4, name: "Advanced", elo: "~2000 ELO" },
  { level: 5, name: "Grandmaster", elo: "2600+ ELO" },
];

export default function AiArenaPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Bot className="size-5" />
              </div>
              <div>
                <CardTitle>Play vs Stockfish AI + Vercel eve</CardTitle>
                <CardDescription>
                  5 calibrated difficulty levels paired with a conversational
                  opponent agent
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              Phase 3
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {LEVELS.map((tier) => (
            <div
              key={tier.level}
              className="rounded-xl border border-border bg-background/60 p-4"
            >
              <span className="text-xs font-semibold text-amber-500">
                Level {tier.level}
              </span>
              <h3 className="mt-1 font-semibold">{tier.name}</h3>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {tier.elo}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}