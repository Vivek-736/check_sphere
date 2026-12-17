import { Box, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SandboxPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Box className="size-5" />
              </div>
              <div>
                <CardTitle>3D Chess Sandbox</CardTitle>
                <CardDescription>
                  Interactive Three.js 3D board &amp; chess.js local engine
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              Phase 1
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/50 p-8 text-center">
            <Layers className="mb-3 size-10 text-amber-500" />
            <h2 className="text-lg font-semibold">
              Three.js Viewport Ready to Mount
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              This route will host the interactive 3D chessboard, OrbitControls,
              raycasted piece selection, legal move highlights, and smooth piece
              animations.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}