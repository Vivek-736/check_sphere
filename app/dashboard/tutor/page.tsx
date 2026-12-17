import { Compass, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const TUTOR_TOOLS = [
  {
    name: "analyze_position",
    desc: "Evaluates current FEN with Stockfish MultiPV (top 3 lines, centipawn/mate score).",
  },
  {
    name: "explain_best_move",
    desc: "Identifies the best move and explains strategic/tactical reasoning in plain language.",
  },
  {
    name: "highlight_squares_3d",
    desc: "Emits 3D directional arrows and pulsing square rings directly onto the Three.js board.",
  },
  {
    name: "evaluate_user_move",
    desc: "Grades your move as Brilliant, Best, Good, Inaccuracy, Mistake, or Blunder.",
  },
  {
    name: "get_opening_info",
    desc: "Identifies opening name, ECO code, and key middlegame plans.",
  },
  {
    name: "show_variation_line",
    desc: "Walks through a 3–5 ply continuation to demonstrate why a move works or fails.",
  },
];

export default function TutorPage() {
  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                <GraduationCap className="size-5" />
              </div>
              <div>
                <CardTitle>AI Chess Tutor (Vercel eve)</CardTitle>
                <CardDescription>
                  Interactive Q&amp;A coaching with 3D best-move arrows and
                  tactical highlights
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              Phase 4
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TUTOR_TOOLS.map((tool) => (
            <div
              key={tool.name}
              className="rounded-xl border border-border bg-background/60 p-4"
            >
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-amber-500">
                <Compass className="size-3.5" />
                <span>{tool.name}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {tool.desc}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}