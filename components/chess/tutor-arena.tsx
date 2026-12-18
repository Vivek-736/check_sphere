"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import {
  Bot,
  Camera,
  Eraser,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
} from "lucide-react";
import { CheckmateConfetti } from "@/components/chess/checkmate-confetti";
import {
  ChessBoard3D,
  type CameraPreset,
} from "@/components/chess/chess-board-3d";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ENVIRONMENT_LIST,
  type ChessEnvironmentId,
} from "@/lib/chess/environments";
import { cn } from "@/lib/utils";

type TutorMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  moveSan?: string;
  quality?: string;
  aiMoveSan?: string | null;
  aiMoveReason?: string | null;
};

const INITIAL_FEN = new Chess().fen();

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "white", label: "White" },
  { id: "black", label: "Black" },
  { id: "isometric", label: "Iso" },
  { id: "top", label: "Top" },
];

const PROMOTION_OPTIONS: { symbol: PieceSymbol; label: string }[] = [
  { symbol: "q", label: "Queen" },
  { symbol: "r", label: "Rook" },
  { symbol: "b", label: "Bishop" },
  { symbol: "n", label: "Knight" },
];

const QUALITY_BADGE_STYLE: Record<string, string> = {
  Brilliant: "border-cyan-500/50 bg-cyan-500/15 text-cyan-500",
  Best: "border-emerald-500/50 bg-emerald-500/15 text-emerald-500",
  Good: "border-sky-500/50 bg-sky-500/15 text-sky-500",
  Inaccuracy: "border-amber-500/50 bg-amber-500/15 text-amber-500",
  Mistake: "border-orange-500/50 bg-orange-500/15 text-orange-500",
  Blunder: "border-rose-500/50 bg-rose-500/15 text-rose-500",
};

const PIECE_UNICODE: Record<"w" | "b", Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const QUICK_PROMPTS = [
  "Best next move?",
  "Any threats?",
  "Explain my last move",
];

export function TutorArena() {
  const chessRef = useRef<Chess | null>(null);
  const arenaWrapperRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);
  const nextMsgId = useCallback((prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  }, []);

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

  const [isThinking, setIsThinking] = useState(false);
  const [tutorArrow, setTutorArrow] = useState<{
    from: Square;
    to: Square;
  } | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "You play White. Make your opening move on the 3D board and I will analyze your play, reply as Black, and draw 3D hints when helpful.",
    },
  ]);

  const getChess = useCallback(() => {
    if (!chessRef.current) {
      chessRef.current = new Chess();
    }
    return chessRef.current;
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === arenaWrapperRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const toggleFullscreen = async () => {
    const el = arenaWrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const gameInfo = useMemo(() => {
    const chess = new Chess(fen);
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

    const isCheckmate = chess.isCheckmate();
    const checkmateWinner = isCheckmate
      ? chess.turn() === "w"
        ? "Black (AI)"
        : "White (You)"
      : null;

    let statusText =
      chess.turn() === "w" ? "Your Turn (White)" : "AI Thinking (Black)";
    if (isCheckmate) {
      statusText = `Checkmate — ${checkmateWinner} wins`;
    } else if (chess.isStalemate()) {
      statusText = "Stalemate — Draw";
    } else if (chess.isDraw()) {
      statusText = "Draw";
    }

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

    return {
      turn: chess.turn(),
      checkSquare,
      statusText,
      isGameOver: chess.isGameOver(),
      isCheckmate,
      checkmateWinner,
      capturedByWhite,
      capturedByBlack,
    };
  }, [fen, moveHistory]);

  const validMoves = useMemo(() => {
    if (!selectedSquare) return [];
    const chess = new Chess(fen);
    return chess
      .moves({ square: selectedSquare, verbose: true })
      .map((m) => ({ to: m.to, isCapture: m.isCapture() }));
  }, [selectedSquare, fen]);

  const requestTutorMoveAndAnalysis = useCallback(
    async (moveSan: string, currentFen: string, currentPgn: string) => {
      setIsThinking(true);
      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "move_and_analyze",
            fen: currentFen,
            pgn: currentPgn,
            lastUserMoveSan: moveSan,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          quality?: string;
          analysis?: string;
          aiMoveSan?: string | null;
          aiMoveReason?: string | null;
          suggestedArrow?: { from: Square; to: Square } | null;
        };

        if (!res.ok || data.error) {
          setMessages((prev) => [
            ...prev,
            {
              id: nextMsgId("err"),
              role: "assistant",
              content:
                data.error ??
                "Could not reach OpenRouter tutor. Check OPENROUTER_API_KEY.",
            },
          ]);
          return;
        }

        const chess = getChess();
        let playedAiSan: string | null = null;
        if (data.aiMoveSan && !chess.isGameOver() && chess.turn() === "b") {
          try {
            const aiResult = chess.move(data.aiMoveSan);
            if (aiResult) {
              playedAiSan = aiResult.san;
              setFen(chess.fen());
              setMoveHistory(chess.history({ verbose: true }));
              setLastMove({ from: aiResult.from, to: aiResult.to });
            }
          } catch {
            // Fallback to first legal move if needed
            const fallback = chess.moves({ verbose: true })[0];
            if (fallback) {
              const fbResult = chess.move(fallback);
              playedAiSan = fbResult.san;
              setFen(chess.fen());
              setMoveHistory(chess.history({ verbose: true }));
              setLastMove({ from: fbResult.from, to: fbResult.to });
            }
          }
        }

        setTutorArrow(data.suggestedArrow ?? null);

        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId("analysis"),
            role: "assistant",
            moveSan,
            quality: data.quality ?? "Good",
            content:
              data.analysis ??
              `Analyzed ${moveSan}. Focus on central control and piece coordination.`,
            aiMoveSan: playedAiSan,
            aiMoveReason: data.aiMoveReason,
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId("neterr"),
            role: "assistant",
            content: "Network error while contacting the AI Chess Tutor.",
          },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [getChess, nextMsgId]
  );

  const executeUserMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const chess = getChess();
      if (chess.turn() !== "w" || isThinking) return false;

      try {
        const result = chess.move({ from, to, promotion });
        if (!result) return false;

        const nextFen = chess.fen();
        const nextPgn = chess.pgn();
        setFen(nextFen);
        setMoveHistory(chess.history({ verbose: true }));
        setLastMove({ from, to });
        setSelectedSquare(null);
        setPendingPromotion(null);
        setTutorArrow(null);

        void requestTutorMoveAndAnalysis(result.san, nextFen, nextPgn);
        return true;
      } catch {
        return false;
      }
    },
    [getChess, isThinking, requestTutorMoveAndAnalysis]
  );

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (pendingPromotion || gameInfo.isGameOver || isThinking) return;
      const chess = getChess();
      if (chess.turn() !== "w") return;

      if (selectedSquare) {
        if (selectedSquare === square) {
          setSelectedSquare(null);
          return;
        }
        const legal = chess.moves({ square: selectedSquare, verbose: true });
        const matching = legal.find((m) => m.to === square);
        if (matching) {
          if (matching.isPromotion()) {
            setPendingPromotion({ from: selectedSquare, to: square });
            return;
          }
          executeUserMove(selectedSquare, square);
          return;
        }
      }

      const piece = chess.get(square);
      if (piece && piece.color === "w") {
        setSelectedSquare(square);
      } else {
        setSelectedSquare(null);
      }
    },
    [
      pendingPromotion,
      gameInfo.isGameOver,
      isThinking,
      getChess,
      selectedSquare,
      executeUserMove,
    ]
  );

  const sendChatMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    const userMsg: TutorMessage = {
      id: nextMsgId("user"),
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsThinking(true);

    try {
      const chess = getChess();
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "chat",
          fen: chess.fen(),
          pgn: chess.pgn(),
          userMessage: trimmed,
          chatHistory: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        reply?: string;
        suggestedArrow?: { from: Square; to: Square } | null;
      };

      if (data.suggestedArrow) {
        setTutorArrow(data.suggestedArrow);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("reply"),
          role: "assistant",
          content:
            data.reply ??
            data.error ??
            "Could not generate a response right now.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("chat-err"),
          role: "assistant",
          content: "Network error while asking the tutor.",
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendChatMessage(chatInput);
  };

  const handleReset = () => {
    if (isThinking) return;
    const chess = getChess();
    chess.reset();
    setFen(chess.fen());
    setMoveHistory([]);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setLastMove(null);
    setTutorArrow(null);
    setMessages([
      {
        id: nextMsgId("reset"),
        role: "assistant",
        content:
          "Board reset! Make your first move as White and I will analyze each move in real time.",
      },
    ]);
  };

  return (
    <div
      ref={arenaWrapperRef}
      className={cn(
        "flex flex-1 flex-col gap-4",
        isFullscreen ? "h-screen w-screen bg-background p-4" : "lg:min-h-0"
      )}
    >
      <CheckmateConfetti active={gameInfo.isCheckmate} />

      {/* Red Checkmate Banner at Top */}
      {gameInfo.isCheckmate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/60 bg-rose-500/15 px-5 py-3 text-rose-500 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-rose-500" />
            <span className="text-sm font-bold uppercase tracking-wider">
              Checkmate
            </span>
            <span className="text-sm font-medium">
              — {gameInfo.checkmateWinner} wins!
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleReset}
            className="gap-1.5 rounded-xl border-rose-500/40 bg-background/80 text-rose-500 hover:bg-rose-500/10"
          >
            <RotateCcw className="size-3.5" />
            <span>Play Again</span>
          </Button>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-xs">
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

          <Dialog>
            <DialogTrigger
              render={
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="gap-1.5 rounded-xl"
                />
              }
            >
              <Shield className="size-3.5 text-amber-500" />
              <span className="hidden sm:inline">Captured</span>
              <Badge variant="secondary" className="px-1.5 py-0 font-mono text-[10px]">
                {gameInfo.capturedByWhite.length +
                  gameInfo.capturedByBlack.length}
              </Badge>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Captured Pieces</DialogTitle>
                <DialogDescription>
                  Material captured in this tutor session
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 pt-1">
                <div className="rounded-xl border border-border bg-background/70 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Captured by White (You)
                  </p>
                  <p className="mt-2 min-h-7 text-2xl tracking-wide">
                    {gameInfo.capturedByWhite.length > 0
                      ? gameInfo.capturedByWhite
                          .map((p) => PIECE_UNICODE.b[p])
                          .join(" ")
                      : "None yet"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/70 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Captured by Black (AI)
                  </p>
                  <p className="mt-2 min-h-7 text-2xl tracking-wide">
                    {gameInfo.capturedByBlack.length > 0
                      ? gameInfo.capturedByBlack
                          .map((p) => PIECE_UNICODE.w[p])
                          .join(" ")
                      : "None yet"}
                  </p>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleReset}
            disabled={isThinking}
            className="gap-1.5 rounded-xl"
          >
            <RotateCcw className="size-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={toggleFullscreen}
            className="gap-1.5 rounded-xl"
          >
            {isFullscreen ? (
              <Minimize2 className="size-3.5" />
            ) : (
              <Maximize2 className="size-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Promotion Bar */}
      {pendingPromotion && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/45 bg-amber-500/10 px-4 py-3">
          <span className="text-sm font-medium">
            Promote pawn on{" "}
            <code className="font-mono">{pendingPromotion.to}</code>:
          </span>
          <div className="flex items-center gap-2">
            {PROMOTION_OPTIONS.map((opt) => (
              <Button
                key={opt.symbol}
                size="sm"
                variant="outline"
                onClick={() =>
                  executeUserMove(
                    pendingPromotion.from,
                    pendingPromotion.to,
                    opt.symbol
                  )
                }
                className="rounded-xl"
              >
                {opt.label}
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

      {/* Split Grid: 3D Board (8 cols) + Right-Side AI Tutor Chat (4 cols) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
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
            tutorOverlay={{ arrow: tutorArrow }}
            onSquareClick={handleSquareClick}
          />
        </div>

        {/* Right-Side AI Chess Tutor Chat & Analysis */}
        <Card className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-border bg-card shadow-xs lg:col-span-4 lg:h-full">
          <CardHeader className="shrink-0 border-b border-border pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
                  <Bot className="size-4" />
                </div>
                <div>
                  <CardTitle className="text-sm">AI Chess Tutor</CardTitle>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    CheckSphere AI • {gameInfo.statusText}
                  </p>
                </div>
              </div>

              {tutorArrow && (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setTutorArrow(null)}
                  className="gap-1 rounded-lg text-[11px]"
                >
                  <Eraser className="size-3" />
                  <span>Clear 3D Hint</span>
                </Button>
              )}
            </div>
          </CardHeader>

          {/* Chat & Move Analysis Stream */}
          <div className="thin-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "rounded-xl border p-3 text-xs leading-relaxed",
                  msg.role === "user"
                    ? "ml-6 border-amber-500/35 bg-amber-500/10 text-foreground"
                    : "border-border bg-background/70 text-foreground"
                )}
              >
                {msg.moveSan && (
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2">
                    <span className="font-mono font-semibold text-foreground">
                      Your move: {msg.moveSan}
                    </span>
                    {msg.quality && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          QUALITY_BADGE_STYLE[msg.quality] ?? ""
                        )}
                      >
                        {msg.quality}
                      </Badge>
                    )}
                  </div>
                )}

                <p className="text-muted-foreground">{msg.content}</p>

                {msg.aiMoveSan && (
                  <div className="mt-2.5 rounded-lg border border-border bg-card/80 p-2">
                    <p className="font-mono text-[11px] font-semibold text-amber-500">
                      AI Reply (Black): {msg.aiMoveSan}
                    </p>
                    {msg.aiMoveReason && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {msg.aiMoveReason}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isThinking && (
              <div className="flex items-center gap-2 rounded-xl border border-border bg-background/70 p-3 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin text-amber-500" />
                <span>CheckSphere AI is analyzing...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompts + Chat Input */}
          <div className="shrink-0 space-y-2.5 border-t border-border bg-card p-3">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isThinking}
                  onClick={() => void sendChatMessage(prompt)}
                  className="cursor-pointer rounded-lg border border-border bg-background/70 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleChatSubmit} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask the tutor about this position..."
                disabled={isThinking}
                className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40 disabled:opacity-50"
              />
              <Button
                type="submit"
                size="sm"
                disabled={isThinking || !chatInput.trim()}
                className="h-9 rounded-xl px-3"
              >
                <Send className="size-3.5" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}