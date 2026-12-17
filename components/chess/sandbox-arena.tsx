"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import {
  Camera,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Undo2,
} from "lucide-react";
import {
  ChessBoard3D,
  type CameraPreset,
} from "@/components/chess/chess-board-3d";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ENVIRONMENT_LIST,
  type ChessEnvironmentId,
} from "@/lib/chess/environments";
import { cn } from "@/lib/utils";

const PIECE_UNICODE: Record<"w" | "b", Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const PROMOTION_OPTIONS: { symbol: PieceSymbol; label: string }[] = [
  { symbol: "q", label: "Queen" },
  { symbol: "r", label: "Rook" },
  { symbol: "b", label: "Bishop" },
  { symbol: "n", label: "Knight" },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "white", label: "White" },
  { id: "black", label: "Black" },
  { id: "isometric", label: "Iso" },
  { id: "top", label: "Top" },
];

const INITIAL_FEN = new Chess().fen();

export function SandboxArena() {
  const chessRef = useRef<Chess | null>(null);
  const arenaWrapperRef = useRef<HTMLDivElement>(null);

  const [fen, setFen] = useState(INITIAL_FEN);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [lastMove, setLastMove] = useState<{
    from: Square;
    to: Square;
  } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
  } | null>(null);
  const [environment, setEnvironment] =
    useState<ChessEnvironmentId>("classic-room");
  const [cameraPreset, setCameraPreset] = useState<{
    id: CameraPreset;
    seq: number;
  }>({ id: "white", seq: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === arenaWrapperRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = arenaWrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const getChess = useCallback(() => {
    if (!chessRef.current) {
      chessRef.current = new Chess();
    }
    return chessRef.current;
  }, []);

  // Derived chess state from FEN and moveHistory
  const gameInfo = useMemo(() => {
    const chess = new Chess(fen);
    const capturedByWhite: PieceSymbol[] = [];
    const capturedByBlack: PieceSymbol[] = [];

    for (const move of moveHistory) {
      if (move.captured) {
        if (move.color === "w") {
          capturedByWhite.push(move.captured);
        } else {
          capturedByBlack.push(move.captured);
        }
      }
    }

    let checkSquare: Square | null = null;
    if (chess.inCheck()) {
      const turn = chess.turn();
      const board = chess.board();
      const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
      for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
          const p = board[r][f];
          if (p && p.type === "k" && p.color === turn) {
            checkSquare = `${files[f]}${8 - r}` as Square;
          }
        }
      }
    }

    let statusText =
      chess.turn() === "w" ? "White to move" : "Black to move";
    if (chess.isCheckmate()) {
      statusText = `Checkmate — ${chess.turn() === "w" ? "Black" : "White"} wins`;
    } else if (chess.isStalemate()) {
      statusText = "Stalemate — Draw";
    } else if (chess.isDraw()) {
      statusText = "Draw";
    } else if (chess.inCheck()) {
      statusText = `${chess.turn() === "w" ? "White" : "Black"} is in check`;
    }

    return {
      turn: chess.turn(),
      sanHistory: moveHistory.map((m) => m.san),
      capturedByWhite,
      capturedByBlack,
      checkSquare,
      statusText,
      isGameOver: chess.isGameOver(),
    };
  }, [fen, moveHistory]);

  const validMoves = useMemo(() => {
    if (!selectedSquare) return [];
    const chess = new Chess(fen);
    const moves = chess.moves({
      square: selectedSquare,
      verbose: true,
    });
    return moves.map((m) => ({
      to: m.to,
      isCapture: m.isCapture(),
    }));
  }, [selectedSquare, fen]);

  const executeMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      try {
        const chess = getChess();
        const result = chess.move({ from, to, promotion });
        if (!result) return false;
        setFen(chess.fen());
        setMoveHistory(chess.history({ verbose: true }));
        setLastMove({ from, to });
        setSelectedSquare(null);
        setPendingPromotion(null);
        return true;
      } catch {
        return false;
      }
    },
    [getChess]
  );

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (pendingPromotion || gameInfo.isGameOver) return;

      const chess = getChess();

      if (selectedSquare) {
        if (selectedSquare === square) {
          setSelectedSquare(null);
          return;
        }

        const legalFromSelected = chess.moves({
          square: selectedSquare,
          verbose: true,
        });
        const matchingMove = legalFromSelected.find((m) => m.to === square);

        if (matchingMove) {
          if (matchingMove.isPromotion()) {
            setPendingPromotion({ from: selectedSquare, to: square });
            return;
          }
          executeMove(selectedSquare, square);
          return;
        }
      }

      const piece = chess.get(square);
      if (piece && piece.color === chess.turn()) {
        setSelectedSquare(square);
      } else {
        setSelectedSquare(null);
      }
    },
    [selectedSquare, pendingPromotion, gameInfo.isGameOver, executeMove, getChess]
  );

  const handleUndo = () => {
    const chess = getChess();
    const undone = chess.undo();
    if (!undone) return;
    const history = chess.history({ verbose: true });
    setFen(chess.fen());
    setMoveHistory(history);
    setSelectedSquare(null);
    setPendingPromotion(null);
    const prev = history[history.length - 1];
    setLastMove(prev ? { from: prev.from, to: prev.to } : null);
  };

  const handleReset = () => {
    const chess = getChess();
    chess.reset();
    setFen(chess.fen());
    setMoveHistory([]);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setLastMove(null);
  };

  // Group SAN history into move pairs
  const movePairs = useMemo(() => {
    const pairs: { moveNumber: number; white: string; black?: string }[] = [];
    for (let i = 0; i < gameInfo.sanHistory.length; i += 2) {
      pairs.push({
        moveNumber: i / 2 + 1,
        white: gameInfo.sanHistory[i],
        black: gameInfo.sanHistory[i + 1],
      });
    }
    return pairs;
  }, [gameInfo.sanHistory]);

  return (
    <div
      ref={arenaWrapperRef}
      className={cn(
        "flex flex-1 flex-col gap-4",
        isFullscreen ? "h-screen w-screen bg-background p-4" : "lg:min-h-0"
      )}
    >
      {/* Dedicated Non-Overlapping Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-xs">
        {/* Environment Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-amber-500" />
            <span>Environment:</span>
          </span>
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-background/70 p-1">
            {ENVIRONMENT_LIST.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEnvironment(env.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                  environment === env.id
                    ? "bg-amber-500/15 text-amber-500"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {env.label}
              </button>
            ))}
          </div>
        </div>

        {/* Camera Presets & Fullscreen */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-border bg-background/70 p-1">
            <Camera className="mx-1.5 size-3.5 text-muted-foreground" />
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  setCameraPreset((prev) => ({
                    id: preset.id,
                    seq: prev.seq + 1,
                  }))
                }
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                  cameraPreset.id === preset.id && cameraPreset.seq > 0
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={toggleFullscreen}
            className="gap-1.5 rounded-xl"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="size-3.5" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="size-3.5" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Promotion Picker Bar (outside 3D canvas so it never overlaps) */}
      {pendingPromotion && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 px-4 py-3">
          <span className="text-sm font-medium text-foreground">
            Choose promotion piece for{" "}
            <code className="font-mono">{pendingPromotion.to}</code>:
          </span>
          <div className="flex items-center gap-2">
            {PROMOTION_OPTIONS.map((opt) => (
              <Button
                key={opt.symbol}
                size="sm"
                variant="outline"
                onClick={() =>
                  executeMove(
                    pendingPromotion.from,
                    pendingPromotion.to,
                    opt.symbol
                  )
                }
                className="gap-1.5 rounded-xl"
              >
                <span>{PIECE_UNICODE[gameInfo.turn][opt.symbol]}</span>
                <span>{opt.label}</span>
              </Button>
            ))}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPendingPromotion(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Main Split Grid: 3D Viewport (8 cols) + Side Panel (4 cols) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Dedicated 3D Viewport Container */}
        <div
          className={cn(
            "relative overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:col-span-8",
            isFullscreen ? "h-full min-h-[380px]" : "h-[440px] sm:h-[520px] lg:h-full"
          )}
        >
          <ChessBoard3D
            fen={fen}
            environment={environment}
            selectedSquare={selectedSquare}
            validMoves={validMoves}
            lastMove={lastMove}
            checkSquare={gameInfo.checkSquare}
            cameraPreset={cameraPreset}
            onSquareClick={handleSquareClick}
          />
        </div>

        {/* Non-Overlapping Game Info & Controls Panel */}
        <Card className="flex min-h-0 flex-col justify-between rounded-2xl border-border bg-card shadow-xs lg:col-span-4 lg:h-full">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Sandbox Match</CardTitle>
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  gameInfo.checkSquare && "border-rose-500/50 text-rose-500"
                )}
              >
                {gameInfo.statusText}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col gap-4">
            {/* Captured Pieces */}
            <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">
                  White captured:
                </span>
                <span className="text-base tracking-wide">
                  {gameInfo.capturedByWhite.length > 0
                    ? gameInfo.capturedByWhite
                        .map((p) => PIECE_UNICODE.b[p])
                        .join(" ")
                    : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">
                  Black captured:
                </span>
                <span className="text-base tracking-wide">
                  {gameInfo.capturedByBlack.length > 0
                    ? gameInfo.capturedByBlack
                        .map((p) => PIECE_UNICODE.w[p])
                        .join(" ")
                    : "—"}
                </span>
              </div>
            </div>

            {/* Move History */}
            <div className="flex min-h-[180px] flex-1 flex-col rounded-xl border border-border bg-background/60 p-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Move History ({gameInfo.sanHistory.length} ply)
              </p>
              {movePairs.length === 0 ? (
                <p className="my-auto text-center text-xs text-muted-foreground">
                  Click any White piece on the 3D board to begin.
                </p>
              ) : (
                <div className="thin-scrollbar max-h-[260px] space-y-1 overflow-y-auto pr-1.5 font-mono text-xs">
                  {movePairs.map((pair) => (
                    <div
                      key={pair.moveNumber}
                      className="grid grid-cols-12 rounded-md px-2 py-1 odd:bg-muted/40"
                    >
                      <span className="col-span-2 text-muted-foreground">
                        {pair.moveNumber}.
                      </span>
                      <span className="col-span-5 font-medium text-foreground">
                        {pair.white}
                      </span>
                      <span className="col-span-5 text-muted-foreground">
                        {pair.black ?? ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUndo}
                disabled={gameInfo.sanHistory.length === 0}
                className="gap-1.5 rounded-xl"
              >
                <Undo2 className="size-3.5" />
                <span>Undo</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="gap-1.5 rounded-xl"
              >
                <RotateCcw className="size-3.5" />
                <span>Reset</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}