import { Clock, Swords } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PvpPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
                <Swords className="size-5" />
              </div>
              <div>
                <CardTitle>Online PvP Matchmaking</CardTitle>
                <CardDescription>
                  Real-time matchmaking queue, clocks, and authoritative Convex
                  move validation
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              Phase 2
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/50 p-8 text-center">
            <Clock className="mb-3 size-10 text-sky-500" />
            <h2 className="text-lg font-semibold">PvP Queue &amp; Live Arena</h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Players will join the Convex matchmaking queue by time control
              (`3+0`, `5+0`, `10+0`, `15+10`) and pair into live 3D matches.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}