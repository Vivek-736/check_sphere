"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createAvatar } from "@dicebear/core";
import {
  adventurer,
  botttsNeutral,
  lorelei,
  pixelArt,
} from "@dicebear/collection";
import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  Bot,
  Camera,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Play,
  RotateCcw,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { CheckmateConfetti } from "@/components/chess/checkmate-confetti";
import {
  ChessBoard3D,
  type CameraPreset,
} from "@/components/chess/chess-board-3d";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import {
  ENVIRONMENT_LIST,
  type ChessEnvironmentId,
} from "@/lib/chess/environments";
import { cn } from "@/lib/utils";

type AiLevelConfig = {
  level: 1 | 2 | 3 | 4 | 5;
  name: string;
  title: string;
  elo: string;
  desc: string;
  avatarUri: string;
};

const AI_LEVELS: AiLevelConfig[] = [
  {
    level: 1,
    name: "Pip",
    title: "Beginner",
    elo: "~800 ELO",
    desc: "Friendly starter bot that plays simple moves and leaves room for tactics.",
    avatarUri: createAvatar(botttsNeutral, {
      seed: "CheckSphere-AI-Level-1-Pip",
      size: 128,
    }).toDataUri(),
  },
  {
    level: 2,
    name: "Luna",
    title: "Casual",
    elo: "~1200 ELO",
    desc: "Club casual opponent who develops pieces cleanly and spots basic forks.",
    avatarUri: createAvatar(adventurer, {
      seed: "CheckSphere-AI-Level-2-Luna",
      size: 128,
    }).toDataUri(),
  },
  {
    level: 3,
    name: "Vex",
    title: "Intermediate",
    elo: "~1600 ELO",
    desc: "Sharp tactical rival that contests the center and punishes loose pieces.",
    avatarUri: createAvatar(lorelei, {
      seed: "CheckSphere-AI-Level-3-Vex",
      size: 128,
    }).toDataUri(),
  },
  {
    level: 4,
    name: "Kael",
    title: "Advanced",
    elo: "~2000 ELO",
    desc: "Disciplined master-level opponent with strong positional pressure.",
    avatarUri: createAvatar(pixelArt, {
      seed: "CheckSphere-AI-Level-4-Kael",
      size: 128,
    }).toDataUri(),
  },
  {
    level: 5,
    name: "Ares",
    title: "Grandmaster",
    elo: "2600+ ELO",
    desc: "Ruthless grandmaster persona calculating the strongest forcing lines.",
    avatarUri: createAvatar(botttsNeutral, {
      seed: "CheckSphere-AI-Level-5-Ares",
      size: 128,
    }).toDataUri(),
  },
];

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  moveSan?: string;
};

const INITIAL_FEN = new Chess().fen();

const DEFAULT_PLAYER_AVATAR = createAvatar(botttsNeutral, {
  seed: "CheckSphere-Player",
  size: 64,
}).toDataUri();

const PIECE_UNICODE: Record<"w" | "b", Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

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

export function AiArena() {
  const chessRef = useRef<Chess | null>(null);
  const arenaWrapperRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);
  const recordedGameRef = useRef(false);
  const nextMsgId = useCallback((prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  }, []);

  const { isAuthenticated } = useConvexAuth();
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip"
  );
  const recordAiMatchResult = useMutation(api.aiGames.recordAiMatchResult);

  const [ratingUpdate, setRatingUpdate] = useState<{
    previousRating: number;
    newRating: number;
    delta: number;
  } | null>(null);

  // Pre-game setup state
  const [selectedLevel, setSelectedLevel] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [sideChoice, setSideChoice] = useState<"w" | "b" | "random">("w");
  const [playerColor, setPlayerColor] = useState<Color>("w");
  const [gameStarted, setGameStarted] = useState(false);

  // Board & UI state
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

  // AI & Chat state
  const [isThinking, setIsThinking] = useState(false);
  const [activeTab, setActiveTab] = useState<"moves" | "chat">("moves");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const activeOpponent = AI_LEVELS[selectedLevel - 1];
  const aiColor: Color = playerColor === "w" ? "b" : "w";
  const playerAvatarUri = currentUser?.avatarUrl?.startsWith(
    "data:image/svg+xml"
  )
    ? currentUser.avatarUrl
    : DEFAULT_PLAYER_AVATAR;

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
    if (activeTab === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isThinking, activeTab]);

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
    const inCheck = chess.inCheck();
    let checkSquare: Square | null = null;

    if (inCheck) {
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
      ? chess.turn() === playerColor
        ? `${activeOpponent.name} (${activeOpponent.title})`
        : "You"
      : null;

    let statusText =
      chess.turn() === playerColor
        ? "Your Turn"
        : `${activeOpponent.name} Thinking...`;
    if (isCheckmate) {
      statusText = `Checkmate — ${checkmateWinner} win`;
    } else if (chess.isStalemate()) {
      statusText = "Stalemate — Draw";
    } else if (chess.isDraw()) {
      statusText = "Draw";
    } else if (inCheck) {
      statusText = `${chess.turn() === "w" ? "White" : "Black"} is in Check!`;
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
      inCheck,
      checkSquare,
      statusText,
      isGameOver: chess.isGameOver(),
      isCheckmate,
      checkmateWinner,
      capturedByWhite,
      capturedByBlack,
    };
  }, [fen, moveHistory, playerColor, activeOpponent]);

  const validMoves = useMemo(() => {
    if (!selectedSquare) return [];
    const chess = new Chess(fen);
    return chess
      .moves({ square: selectedSquare, verbose: true })
      .map((m) => ({ to: m.to, isCapture: m.isCapture() }));
  }, [selectedSquare, fen]);

  const movePairs = useMemo(() => {
    const pairs: { moveNumber: number; white: string; black?: string }[] = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      pairs.push({
        moveNumber: i / 2 + 1,
        white: moveHistory[i].san,
        black: moveHistory[i + 1]?.san,
      });
    }
    return pairs;
  }, [moveHistory]);

  const requestAiMove = useCallback(
    async (
      currentFen: string,
      currentPgn: string,
      difficulty: number,
      targetAiColor: Color,
      lastUserMoveSan?: string
    ) => {
      setIsThinking(true);
      try {
        const res = await fetch("/api/ai-opponent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "make_move",
            fen: currentFen,
            pgn: currentPgn,
            difficulty,
            aiColor: targetAiColor,
            lastUserMoveSan,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          aiMoveSan?: string | null;
          commentary?: string;
        };

        if (!res.ok || data.error) {
          setMessages((prev) => [
            ...prev,
            {
              id: nextMsgId("err"),
              role: "assistant",
              content: data.error ?? "CheckSphere AI encountered an error.",
            },
          ]);
          return;
        }

        const chess = getChess();
        let playedSan: string | undefined;
        if (
          data.aiMoveSan &&
          !chess.isGameOver() &&
          chess.turn() === targetAiColor
        ) {
          try {
            const moved = chess.move(data.aiMoveSan);
            if (moved) {
              playedSan = moved.san;
              setFen(chess.fen());
              setMoveHistory(chess.history({ verbose: true }));
              setLastMove({ from: moved.from, to: moved.to });
            }
          } catch {
            const fallback = chess.moves({ verbose: true })[0];
            if (fallback) {
              const moved = chess.move(fallback);
              playedSan = moved.san;
              setFen(chess.fen());
              setMoveHistory(chess.history({ verbose: true }));
              setLastMove({ from: moved.from, to: moved.to });
            }
          }
        }

        if (data.commentary) {
          setMessages((prev) => [
            ...prev,
            {
              id: nextMsgId("ai"),
              role: "assistant",
              moveSan: playedSan,
              content: data.commentary!,
            },
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId("neterr"),
            role: "assistant",
            content: "Network error while waiting for AI move.",
          },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [getChess, nextMsgId]
  );

  const handleStartMatch = () => {
    const resolvedColor: Color =
      sideChoice === "random"
        ? Math.random() < 0.5
          ? "w"
          : "b"
        : sideChoice;

    const chess = getChess();
    chess.reset();
    const startFen = chess.fen();
    setPlayerColor(resolvedColor);
    setFen(startFen);
    setMoveHistory([]);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setLastMove(null);
    setRatingUpdate(null);
    recordedGameRef.current = false;
    setActiveTab("moves");
    setCameraPreset((prev) => ({
      id: resolvedColor === "w" ? "white" : "black",
      seq: prev.seq + 1,
    }));
    setMessages([
      {
        id: nextMsgId("intro"),
        role: "assistant",
        content: `Match started! I'm ${activeOpponent.name} (${activeOpponent.elo}). You're playing ${resolvedColor === "w" ? "White" : "Black"} — good luck!`,
      },
    ]);
    setGameStarted(true);

    if (resolvedColor === "b") {
      void requestAiMove(startFen, "", selectedLevel, "w");
    }
  };

  const executeUserMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const chess = getChess();
      if (chess.turn() !== playerColor || isThinking) return false;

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

        if (!chess.isGameOver()) {
          void requestAiMove(
            nextFen,
            nextPgn,
            selectedLevel,
            aiColor,
            result.san
          );
        }
        return true;
      } catch {
        return false;
      }
    },
    [
      getChess,
      playerColor,
      isThinking,
      requestAiMove,
      selectedLevel,
      aiColor,
    ]
  );

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (!gameStarted || pendingPromotion || gameInfo.isGameOver || isThinking)
        return;
      const chess = getChess();
      if (chess.turn() !== playerColor) return;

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
      if (piece && piece.color === playerColor) {
        setSelectedSquare(square);
      } else {
        setSelectedSquare(null);
      }
    },
    [
      gameStarted,
      pendingPromotion,
      gameInfo.isGameOver,
      isThinking,
      getChess,
      playerColor,
      selectedSquare,
      executeUserMove,
    ]
  );

  const handleChatSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isThinking) return;

    const userMsg: ChatMessage = {
      id: nextMsgId("user"),
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsThinking(true);

    try {
      const chess = getChess();
      const res = await fetch("/api/ai-opponent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "chat",
          fen: chess.fen(),
          pgn: chess.pgn(),
          difficulty: selectedLevel,
          userMessage: trimmed,
          chatHistory: messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = (await res.json()) as { error?: string; reply?: string };
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("reply"),
          role: "assistant",
          content: data.reply ?? data.error ?? "Good move—keep playing!",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("chaterr"),
          role: "assistant",
          content: "Network error while sending message.",
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  // Record completed AI match result & update player ELO in Convex
  useEffect(() => {
    if (
      !gameStarted ||
      !gameInfo.isGameOver ||
      !isAuthenticated ||
      recordedGameRef.current
    ) {
      return;
    }

    recordedGameRef.current = true;
    const chess = getChess();
    const result: "win" | "loss" | "draw" = gameInfo.isCheckmate
      ? chess.turn() === playerColor
        ? "loss"
        : "win"
      : "draw";
    const terminationReason = gameInfo.isCheckmate
      ? "checkmate"
      : chess.isStalemate()
        ? "stalemate"
        : "draw";

    void recordAiMatchResult({
      difficulty: selectedLevel,
      playerColor,
      result,
      terminationReason,
      fen,
      pgn: chess.pgn(),
      moveCount: moveHistory.length,
    })
      .then((res) => {
        setRatingUpdate({
          previousRating: res.previousRating,
          newRating: res.newRating,
          delta: res.delta,
        });
      })
      .catch(() => {
        recordedGameRef.current = false;
      });
  }, [
    gameStarted,
    gameInfo.isGameOver,
    gameInfo.isCheckmate,
    isAuthenticated,
    getChess,
    playerColor,
    selectedLevel,
    fen,
    moveHistory.length,
    recordAiMatchResult,
  ]);

  // Pre-Game Paginated Level Setup Lobby
  if (!gameStarted) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-full max-w-4xl rounded-2xl border-border bg-card shadow-sm">
          <CardHeader className="border-b border-border pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-xl sm:text-2xl">
                  Play vs CheckSphere AI
                </CardTitle>
                <CardDescription className="mt-1">
                  Paginate through 5 AI opponents, pick your side &amp; 3D
                  environment, and enter the arena.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {currentUser && (
                  <Badge variant="outline" className="font-mono text-xs">
                    Your Rating: {currentUser.rating}
                  </Badge>
                )}
                <Badge
                  variant="outline"
                  className="border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-500"
                >
                  Level {selectedLevel} of 5
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 p-6">
            {/* Paginated AI Opponent Card */}
            <div className="rounded-2xl border border-border bg-background/60 p-5">
              <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
                <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                  <div className="size-24 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-card shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeOpponent.avatarUri}
                      alt={`${activeOpponent.name} avatar`}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                        Level {activeOpponent.level} • {activeOpponent.title}
                      </span>
                      <Badge variant="outline" className="font-mono text-xs">
                        {activeOpponent.elo}
                      </Badge>
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight">
                      {activeOpponent.name}
                    </h2>
                    <p className="max-w-md text-sm text-muted-foreground">
                      {activeOpponent.desc}
                    </p>
                  </div>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={selectedLevel === 1}
                    onClick={() =>
                      setSelectedLevel(
                        (prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4 | 5
                      )
                    }
                    aria-label="Previous level"
                    className="rounded-xl"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={selectedLevel === 5}
                    onClick={() =>
                      setSelectedLevel(
                        (prev) => Math.min(5, prev + 1) as 1 | 2 | 3 | 4 | 5
                      )
                    }
                    aria-label="Next level"
                    className="rounded-xl"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Numbered Level Pagination Pills */}
              <div className="mt-5 grid grid-cols-5 gap-2 border-t border-border pt-4">
                {AI_LEVELS.map((lvl) => (
                  <button
                    key={lvl.level}
                    type="button"
                    onClick={() => setSelectedLevel(lvl.level)}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2 px-2 text-xs font-medium transition-colors",
                      selectedLevel === lvl.level
                        ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                        : "border-border bg-card/70 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={lvl.avatarUri}
                      alt={lvl.name}
                      className="size-5 rounded-md"
                    />
                    <span className="hidden sm:inline">Lvl {lvl.level}</span>
                    <span className="sm:hidden">{lvl.level}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Side & Environment Selectors */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-2xl border border-border bg-background/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Play As
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "w", label: "White" },
                      { id: "b", label: "Black" },
                      { id: "random", label: "Random" },
                    ] as const
                  ).map((side) => (
                    <button
                      key={side.id}
                      type="button"
                      onClick={() => setSideChoice(side.id)}
                      className={cn(
                        "cursor-pointer rounded-xl border py-2 text-xs font-semibold transition-colors",
                        sideChoice === side.id
                          ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {side.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-border bg-background/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  3D Environment
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ENVIRONMENT_LIST.map((env) => (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => setEnvironment(env.id)}
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                        environment === env.id
                          ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {env.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              type="button"
              size="lg"
              onClick={handleStartMatch}
              className="h-12 w-full gap-2 rounded-xl text-base font-semibold"
            >
              <Play className="size-4" />
              <span>
                Start Match vs {activeOpponent.name} ({activeOpponent.elo})
              </span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Active 3D Arena View
  return (
    <div
      ref={arenaWrapperRef}
      className={cn(
        "flex flex-1 flex-col gap-4",
        isFullscreen ? "h-screen w-screen bg-background p-4" : "lg:min-h-0"
      )}
    >
      <CheckmateConfetti active={gameInfo.isCheckmate} />

      {/* Red Checkmate Banner */}
      {gameInfo.isCheckmate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/60 bg-rose-500/15 px-5 py-3 text-rose-500 shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-rose-500" />
            <span className="text-sm font-bold uppercase tracking-wider">
              Checkmate
            </span>
            <span className="text-sm font-medium">
              — {gameInfo.checkmateWinner} wins!
            </span>
            {ratingUpdate && (
              <Badge
                variant="outline"
                className="border-amber-500/50 bg-background/80 font-mono text-xs text-amber-500"
              >
                {ratingUpdate.delta >= 0
                  ? `+${ratingUpdate.delta}`
                  : ratingUpdate.delta}{" "}
                ELO → {ratingUpdate.newRating}
              </Badge>
            )}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleStartMatch}
            className="gap-1.5 rounded-xl border-rose-500/40 bg-background/80 text-rose-500 hover:bg-rose-500/10"
          >
            <RotateCcw className="size-3.5" />
            <span>Rematch</span>
          </Button>
        </div>
      )}

      {/* Red Check Alert (when in check but not checkmate) */}
      {gameInfo.inCheck && !gameInfo.isCheckmate && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/45 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-500">
          <AlertTriangle className="size-4" />
          <span>{gameInfo.statusText}</span>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-background/70 px-2.5 py-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeOpponent.avatarUri}
              alt={activeOpponent.name}
              className="size-5 rounded-md"
            />
            <span className="text-xs font-semibold">
              {activeOpponent.name}
            </span>
            <Badge variant="outline" className="font-mono text-[10px]">
              Lvl {selectedLevel}
            </Badge>
            {currentUser && (
              <span className="font-mono text-[10px] text-amber-500">
                • {currentUser.rating} ELO
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-background/70 p-1">
            <Sparkles className="mx-1 size-3 text-amber-500" />
            {ENVIRONMENT_LIST.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEnvironment(env.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium transition-colors",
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
            <Camera className="mx-1 size-3.5 text-muted-foreground" />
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
                className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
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
              <Badge
                variant="secondary"
                className="px-1.5 py-0 font-mono text-[10px]"
              >
                {gameInfo.capturedByWhite.length +
                  gameInfo.capturedByBlack.length}
              </Badge>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Captured Pieces</DialogTitle>
                <DialogDescription>
                  Material captured in this match
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 pt-1">
                <div className="rounded-xl border border-border bg-background/70 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Captured by White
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
                    Captured by Black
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
            disabled={isThinking}
            onClick={() => setGameStarted(false)}
            className="gap-1.5 rounded-xl"
          >
            <SlidersHorizontal className="size-3.5" />
            <span className="hidden sm:inline">Levels</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={toggleFullscreen}
            className="rounded-xl"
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

      {/* Split Grid: 3D Board (8 cols) + Right 2-Tab Panel (4 cols) */}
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
            onSquareClick={handleSquareClick}
          />
        </div>

        {/* Right Two-Tab Card: Moves & AI Chat */}
        <Card className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-border bg-card shadow-xs lg:col-span-4 lg:h-full">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "moves" | "chat")}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <div className="shrink-0 border-b border-border p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  {gameInfo.statusText}
                </span>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {moveHistory.length} ply
                </Badge>
              </div>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="moves" className="gap-1.5 text-xs">
                  <Bot className="size-3.5" />
                  <span>Moves</span>
                </TabsTrigger>
                <TabsTrigger value="chat" className="gap-1.5 text-xs">
                  <MessageSquare className="size-3.5" />
                  <span>AI Chat</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab 1: Moves */}
            <TabsContent
              value="moves"
              className="thin-scrollbar mt-0 flex-1 overflow-y-auto p-3"
            >
              {movePairs.length === 0 ? (
                <p className="py-12 text-center text-xs text-muted-foreground">
                  No moves played yet.
                </p>
              ) : (
                <div className="space-y-1 font-mono text-xs">
                  {movePairs.map((pair) => (
                    <div
                      key={pair.moveNumber}
                      className="grid grid-cols-12 rounded-md px-2.5 py-1.5 odd:bg-muted/40"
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
            </TabsContent>

            {/* Tab 2: AI Opponent Chat */}
            <TabsContent
              value="chat"
              className="mt-0 flex min-h-0 flex-1 flex-col"
            >
              <div className="thin-scrollbar flex-1 space-y-3 overflow-y-auto p-3">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex items-start gap-2.5",
                      msg.role === "user" && "flex-row-reverse"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        msg.role === "user"
                          ? playerAvatarUri
                          : activeOpponent.avatarUri
                      }
                      alt={
                        msg.role === "user"
                          ? currentUser?.username ?? "You"
                          : activeOpponent.name
                      }
                      className="mt-0.5 size-7 shrink-0 rounded-lg border border-border bg-background object-cover"
                    />
                    <div
                      className={cn(
                        "min-w-0 flex-1 rounded-xl border p-3 text-xs leading-relaxed",
                        msg.role === "user"
                          ? "border-amber-500/35 bg-amber-500/10 text-foreground"
                          : "border-border bg-background/70 text-muted-foreground"
                      )}
                    >
                      {msg.moveSan && (
                        <p className="mb-1 font-mono text-[11px] font-semibold text-amber-500">
                          {activeOpponent.name} played {msg.moveSan}
                        </p>
                      )}
                      <p>{msg.content}</p>
                    </div>
                  </div>
                ))}

                {isThinking && (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-background/70 p-3 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin text-amber-500" />
                    <span>CheckSphere AI is thinking...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={handleChatSubmit}
                className="flex shrink-0 gap-2 border-t border-border p-3"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Chat with ${activeOpponent.name}...`}
                  disabled={isThinking}
                  className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40 disabled:opacity-50"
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
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}