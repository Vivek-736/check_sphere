"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { createAvatar } from "@dicebear/core";
import { botttsNeutral } from "@dicebear/collection";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  Copy,
  Flag,
  Link2,
  Loader2,
  LogOut,
  Maximize2,
  MessageSquare,
  Minimize2,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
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
import type { Id } from "@/convex/_generated/dataModel";
import {
  ENVIRONMENT_LIST,
  type ChessEnvironmentId,
} from "@/lib/chess/environments";
import { cn } from "@/lib/utils";

const TIME_CONTROLS = ["3+0", "5+0", "10+0", "15+10"] as const;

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

function getDiceBearAvatar(seed: string, savedUrl?: string): string {
  if (savedUrl && savedUrl.startsWith("data:image/svg+xml")) {
    return savedUrl;
  }
  return createAvatar(botttsNeutral, { seed, size: 128 }).toDataUri();
}

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PvpArena() {
  const searchParams = useSearchParams();
  const { user: clerkUser } = useUser();
  const { isAuthenticated } = useConvexAuth();

  const ensureUser = useMutation(api.users.ensureCurrentUser);
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip"
  );
  const pvpState = useQuery(
    api.pvp.getMyPvpState,
    isAuthenticated ? {} : "skip"
  );

  const joinRandomQueue = useMutation(api.pvp.joinRandomQueue);
  const leaveRandomQueue = useMutation(api.pvp.leaveRandomQueue);
  const createFriendInvite = useMutation(api.pvp.createFriendInvite);
  const joinFriendInvite = useMutation(api.pvp.joinFriendInvite);
  const makePvpMove = useMutation(api.pvp.makePvpMove);
  const forfeitOrExit = useMutation(api.pvp.forfeitOrExitPvpGame);
  const heartbeat = useMutation(api.pvp.heartbeatAndCheckDisconnect);
  const sendPvpMessage = useMutation(api.pvp.sendPvpMessage);

  const [selectedTimeControl, setSelectedTimeControl] =
    useState<(typeof TIME_CONTROLS)[number]>("5+0");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [activeGameId, setActiveGameId] = useState<Id<"games"> | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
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
  const [activeTab, setActiveTab] = useState<"moves" | "chat">("moves");
  const [chatInput, setChatInput] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pendingLeaveAction, setPendingLeaveAction] = useState<
    "forfeit" | "exit" | null
  >(null);

  const arenaWrapperRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const syncedRef = useRef(false);
  const autoJoinedInviteRef = useRef(false);

  const clerkDisplayName =
    clerkUser?.username ??
    clerkUser?.fullName ??
    clerkUser?.firstName ??
    clerkUser?.primaryEmailAddress?.emailAddress?.split("@")[0];

  // Ensure Convex user exists
  useEffect(() => {
    if (!isAuthenticated || syncedRef.current || currentUser === undefined)
      return;
    if (currentUser === null) {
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
    currentUser,
    clerkDisplayName,
    clerkUser?.imageUrl,
    ensureUser,
  ]);

  // Latch activeGameId so completed matches stay visible for both winner & loser
  useEffect(() => {
    if (pvpState?.activeGameId && !activeGameId) {
      setActiveGameId(pvpState.activeGameId);
    }
  }, [pvpState?.activeGameId, activeGameId]);

  const resolvedGameId = activeGameId ?? pvpState?.activeGameId ?? null;

  const gameBundle = useQuery(
    api.pvp.getPvpGame,
    isAuthenticated && resolvedGameId ? { gameId: resolvedGameId } : "skip"
  );

  // Auto-join if ?invite=CODE is present
  useEffect(() => {
    const code = searchParams.get("invite");
    if (
      !code ||
      !isAuthenticated ||
      !currentUser ||
      autoJoinedInviteRef.current ||
      resolvedGameId
    ) {
      return;
    }
    autoJoinedInviteRef.current = true;
    void joinFriendInvite({ inviteCode: code })
      .then((res) => setActiveGameId(res.gameId))
      .catch((err) => {
        setInviteError(
          err instanceof Error ? err.message : "Could not join invite"
        );
      });
  }, [
    searchParams,
    isAuthenticated,
    currentUser,
    resolvedGameId,
    joinFriendInvite,
  ]);

  // Live 250ms ticker (smooth 5->1 countdown & clocks) + 4s presence heartbeat
  useEffect(() => {
    if (!gameBundle || gameBundle.game.status !== "active") return;
    const clockInterval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    const hbInterval = window.setInterval(() => {
      void heartbeat({ gameId: gameBundle.game._id }).catch(() => {});
    }, 4000);
    return () => {
      window.clearInterval(clockInterval);
      window.clearInterval(hbInterval);
    };
  }, [gameBundle, heartbeat]);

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
  }, [gameBundle?.messages, activeTab]);

  // Set initial camera orientation when joining a game
  const prevColorRef = useRef<"w" | "b" | null>(null);
  useEffect(() => {
    if (gameBundle?.myColor && prevColorRef.current !== gameBundle.myColor) {
      prevColorRef.current = gameBundle.myColor;
      setCameraPreset((prev) => ({
        id: gameBundle.myColor === "b" ? "black" : "white",
        seq: prev.seq + 1,
      }));
    }
  }, [gameBundle?.myColor]);

  const toggleFullscreen = async () => {
    const el = arenaWrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const myName =
    currentUser?.username && currentUser.username !== "Player"
      ? currentUser.username
      : (clerkDisplayName ?? "Player");
  const myAvatarUri = getDiceBearAvatar(
    `CheckSphere-${myName}`,
    currentUser?.avatarUrl
  );

  // Derived chess state from Convex game FEN & moves
  const boardDerived = useMemo(() => {
    if (!gameBundle) return null;
    const chess = new Chess(gameBundle.game.fen);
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

    const lastMoveRecord = gameBundle.moves[gameBundle.moves.length - 1];
    const lastMove = lastMoveRecord
      ? {
          from: lastMoveRecord.uci.slice(0, 2) as Square,
          to: lastMoveRecord.uci.slice(2, 4) as Square,
        }
      : null;

    const replay = new Chess();
    const capturedByWhite: PieceSymbol[] = [];
    const capturedByBlack: PieceSymbol[] = [];
    for (const m of gameBundle.moves) {
      try {
        const res = replay.move(m.san);
        if (res.captured) {
          if (res.color === "w") capturedByWhite.push(res.captured);
          else capturedByBlack.push(res.captured);
        }
      } catch {
        // ignore
      }
    }

    const movePairs: { moveNumber: number; white: string; black?: string }[] =
      [];
    for (let i = 0; i < gameBundle.moves.length; i += 2) {
      movePairs.push({
        moveNumber: i / 2 + 1,
        white: gameBundle.moves[i].san,
        black: gameBundle.moves[i + 1]?.san,
      });
    }

    return {
      inCheck,
      checkSquare,
      lastMove,
      capturedByWhite,
      capturedByBlack,
      movePairs,
    };
  }, [gameBundle]);

  const validMoves = useMemo(() => {
    if (!selectedSquare || !gameBundle) return [];
    const chess = new Chess(gameBundle.game.fen);
    return chess
      .moves({ square: selectedSquare, verbose: true })
      .map((m) => ({ to: m.to, isCapture: m.isCapture() }));
  }, [selectedSquare, gameBundle]);

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (
        !gameBundle ||
        gameBundle.game.status !== "active" ||
        !gameBundle.myColor ||
        gameBundle.game.turn !== gameBundle.myColor ||
        pendingPromotion
      ) {
        return;
      }

      const chess = new Chess(gameBundle.game.fen);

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
          setSelectedSquare(null);
          void makePvpMove({
            gameId: gameBundle.game._id,
            from: selectedSquare,
            to: square,
          });
          return;
        }
      }

      const piece = chess.get(square);
      if (piece && piece.color === gameBundle.myColor) {
        setSelectedSquare(square);
      } else {
        setSelectedSquare(null);
      }
    },
    [gameBundle, pendingPromotion, selectedSquare, makePvpMove]
  );

  const handleJoinOnline = async () => {
    setInviteError(null);
    const res = await joinRandomQueue({ timeControl: selectedTimeControl });
    if (res.status === "matched" && res.gameId) {
      setActiveGameId(res.gameId);
    }
  };

  const handleCreateInvite = async () => {
    setInviteError(null);
    const res = await createFriendInvite({ timeControl: selectedTimeControl });
    setActiveGameId(res.gameId);
  };

  const handleJoinInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setInviteError(null);
    const raw = joinCodeInput.trim();
    const match = raw.match(/[?&]invite=([a-zA-Z0-9]+)/i);
    const normalizedCode = (match?.[1] ?? raw).trim().toUpperCase();
    try {
      const res = await joinFriendInvite({ inviteCode: normalizedCode });
      setActiveGameId(res.gameId);
      setJoinCodeInput("");
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : "Could not find invite code"
      );
    }
  };

  const handleCopyInvite = (code: string) => {
    const url = `${window.location.origin}/dashboard/pvp?invite=${code}`;
    void navigator.clipboard.writeText(url);
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleSendChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!gameBundle || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput("");
    await sendPvpMessage({ gameId: gameBundle.game._id, text });
  };

  // 1. WAITING SCREEN (Random Queue OR Friend Invite Waiting)
  const isWaitingQueue = Boolean(pvpState?.queueEntry && !resolvedGameId);
  const isWaitingFriend = gameBundle?.game.status === "waiting";

  if (isWaitingQueue || isWaitingFriend) {
    const inviteCode = gameBundle?.game.inviteCode;
    return (
      <div className="flex flex-1 flex-col gap-5">
        {/* Top Bar with Exit / Cancel */}
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Swords className="size-4 text-amber-500" />
            <span className="text-sm font-semibold">
              {isWaitingFriend
                ? "Friend Match Lobby"
                : `Searching Online (${pvpState?.queueEntry?.timeControl ?? selectedTimeControl})`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (isWaitingFriend && gameBundle) {
                  void forfeitOrExit({
                    gameId: gameBundle.game._id,
                    reason: "exit",
                  });
                  setActiveGameId(null);
                } else {
                  void leaveRandomQueue();
                }
              }}
              className="gap-1.5 rounded-xl text-rose-500 hover:text-rose-500"
            >
              <LogOut className="size-3.5" />
              <span>Exit Queue</span>
            </Button>
          </div>
        </div>

        {/* Left Player Card -- VS (Encircling Spinner) -- Right Loading Opponent Card */}
        <div className="flex flex-1 items-center justify-center">
          <div className="grid w-full max-w-4xl grid-cols-1 items-center gap-6 md:grid-cols-11">
            {/* Left Rounded Player Card */}
            <Card className="rounded-2xl border-border bg-card p-6 shadow-sm md:col-span-4">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="size-24 overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-background shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={myAvatarUri}
                    alt={myName}
                    className="size-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold tracking-tight">{myName}</h2>
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-500"
                  >
                    {currentUser?.rating ?? 1200} ELO
                  </Badge>
                </div>
              </div>
            </Card>

            {/* Center VS with Encircling Loading Ring */}
            <div className="flex flex-col items-center justify-center gap-3 md:col-span-3">
              <div className="relative flex size-24 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 animate-spin rounded-full border-[3px] border-border border-t-amber-500 border-r-amber-500/50"
                />
                <div className="flex size-16 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                  <span className="text-lg font-black tracking-widest text-amber-500">
                    VS
                  </span>
                </div>
              </div>
              <p className="text-center text-xs font-medium text-muted-foreground">
                {isWaitingFriend
                  ? "Waiting for friend..."
                  : "Matching opponent..."}
              </p>
            </div>

            {/* Right Loading Opponent Card */}
            <Card className="rounded-2xl border-dashed border-border bg-card/70 p-6 shadow-sm md:col-span-4">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="flex size-24 animate-pulse items-center justify-center rounded-2xl border border-border bg-muted/60">
                  <Loader2 className="size-7 animate-spin text-muted-foreground" />
                </div>
                <div className="space-y-2">
                  <div className="mx-auto h-5 w-32 animate-pulse rounded-md bg-muted" />
                  <p className="text-xs text-muted-foreground">
                    Waiting for player to join
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Invite Code Banner if Friend Mode */}
        {inviteCode && (
          <Card className="mx-auto w-full max-w-xl rounded-2xl border-amber-500/40 bg-card p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Share this invite code or link with your friend
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold tracking-widest text-amber-500">
                  {inviteCode}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleCopyInvite(inviteCode)}
                className="gap-1.5 rounded-xl"
              >
                {copiedInvite ? (
                  <>
                    <Check className="size-3.5 text-emerald-500" />
                    <span>Copied Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </Button>
            </div>
          </Card>
        )}
      </div>
    );
  }

  // 2. PVP LOBBY (2 Options: Play Online OR Invite Friend)
  if (!gameBundle) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-6 py-4 shadow-xs">
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                Online PvP Arena
              </h1>
              <p className="text-xs text-muted-foreground">
                Win rated PvP matches to earn +2000 ELO rating points.
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-500"
            >
              Your Rating: {currentUser?.rating ?? 1200}
            </Badge>
          </div>

          {inviteError && (
            <div className="rounded-2xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-500">
              {inviteError}
            </div>
          )}

          {/* Time Control Picker */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-6 py-3.5 shadow-xs">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Clock className="size-4 text-amber-500" />
              <span>Time Control</span>
            </span>
            <div className="grid grid-cols-4 gap-2">
              {TIME_CONTROLS.map((tc) => (
                <button
                  key={tc}
                  type="button"
                  onClick={() => setSelectedTimeControl(tc)}
                  className={cn(
                    "cursor-pointer rounded-xl border px-4 py-1.5 font-mono text-xs font-semibold transition-colors",
                    selectedTimeControl === tc
                      ? "border-amber-500/60 bg-amber-500/15 text-amber-500"
                      : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tc}
                </button>
              ))}
            </div>
          </div>

          {/* 2 Options: Play Online & Invite Friend */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Option 1: Play Online */}
            <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
              <CardHeader>
                <div className="flex size-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
                  <Swords className="size-5" />
                </div>
                <CardTitle className="pt-3 text-lg">Play Online</CardTitle>
                <CardDescription>
                  Join the live matchmaking queue to pair against another real
                  player on CheckSphere.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  size="lg"
                  onClick={handleJoinOnline}
                  className="w-full gap-2 rounded-xl"
                >
                  <Swords className="size-4" />
                  <span>Find Online Match ({selectedTimeControl})</span>
                </Button>
              </CardContent>
            </Card>

            {/* Option 2: Invite Friend */}
            <Card className="flex flex-col justify-between rounded-2xl border-border bg-card shadow-xs">
              <CardHeader>
                <div className="flex size-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                  <UserPlus className="size-5" />
                </div>
                <CardTitle className="pt-3 text-lg">Invite Friend</CardTitle>
                <CardDescription>
                  Create a private match room with a shareable code, or enter a
                  friend&apos;s code to join.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={handleCreateInvite}
                  className="w-full gap-2 rounded-xl"
                >
                  <Link2 className="size-4 text-amber-500" />
                  <span>Create Friend Invite</span>
                </Button>

                <form onSubmit={handleJoinInvite} className="flex gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="Paste invite link or 6-char code..."
                    className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!joinCodeInput.trim()}
                    className="h-9 rounded-xl px-4"
                  >
                    Join
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // 3. ACTIVE OR COMPLETED PVP MATCH ARENA
  const { game, myColor, whitePlayer, blackPlayer, messages } = gameBundle;
  const isCompleted = game.status === "completed";
  const isDraw = game.result === "draw";
  const didIWin =
    isCompleted &&
    !isDraw &&
    ((game.result === "white" && myColor === "w") ||
      (game.result === "black" && myColor === "b"));

  const elapsedSinceLastMove =
    game.status === "active" ? Math.max(0, nowMs - game.lastMoveAt) : 0;
  const liveWhiteMs =
    game.turn === "w"
      ? Math.max(0, game.whiteTimeMs - elapsedSinceLastMove)
      : game.whiteTimeMs;
  const liveBlackMs =
    game.turn === "b"
      ? Math.max(0, game.blackTimeMs - elapsedSinceLastMove)
      : game.blackTimeMs;

  const whiteAvatar = getDiceBearAvatar(
    `CheckSphere-${whitePlayer?.username ?? "White"}`,
    whitePlayer?.avatarUrl
  );
  const blackAvatar = getDiceBearAvatar(
    `CheckSphere-${blackPlayer?.username ?? "Black"}`,
    blackPlayer?.avatarUrl
  );

  const countdownRemaining =
    game.status === "active" &&
    game.matchStartsAt &&
    nowMs < game.matchStartsAt
      ? Math.max(1, Math.ceil((game.matchStartsAt - nowMs) / 1000))
      : 0;

  const confirmLeaveMatch = async () => {
    const action = pendingLeaveAction;
    if (!action) return;
    setPendingLeaveAction(null);
    await forfeitOrExit({ gameId: game._id, reason: action });
    if (action === "exit") {
      setActiveGameId(null);
    }
  };

  // Shared Exit/Forfeit Warning Dialog
  const leaveWarningDialog = (
    <Dialog
      open={pendingLeaveAction !== null}
      onOpenChange={(open) => {
        if (!open) setPendingLeaveAction(null);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-rose-500">
            <AlertTriangle className="size-5" />
            <span>
              {pendingLeaveAction === "forfeit"
                ? "Forfeit Match?"
                : "Exit Active Match?"}
            </span>
          </DialogTitle>
          <DialogDescription>
            If you {pendingLeaveAction === "forfeit" ? "forfeit" : "exit"} now,
            you will automatically lose this match and your opponent will be
            awarded the win (+2000 ELO).
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setPendingLeaveAction(null)}
            className="rounded-xl"
          >
            Stay in Match
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void confirmLeaveMatch()}
            className="rounded-xl"
          >
            Confirm &amp; Lose Match
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  // 2.5 MATCH FOUND — 5 TO 1 COUNTDOWN SCREEN (BOTH PLAYERS SHOWN)
  if (countdownRemaining > 0) {
    return (
      <div className="flex flex-1 flex-col gap-5">
        {leaveWarningDialog}
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Swords className="size-4 text-amber-500" />
            <span className="text-sm font-semibold">
              Match Found ({game.timeControl}) — Starting in{" "}
              {countdownRemaining}...
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setPendingLeaveAction("exit")}
            className="gap-1.5 rounded-xl text-rose-500 hover:text-rose-500"
          >
            <LogOut className="size-3.5" />
            <span>Exit</span>
          </Button>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="grid w-full max-w-4xl grid-cols-1 items-center gap-6 md:grid-cols-11">
            {/* White Player Card */}
            <Card className="rounded-2xl border-border bg-card p-6 shadow-sm md:col-span-4">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="size-24 overflow-hidden rounded-2xl border-2 border-amber-500/50 bg-background shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={whiteAvatar}
                    alt={whitePlayer?.username ?? "White"}
                    className="size-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    White {myColor === "w" ? "(You)" : ""}
                  </p>
                  <h2 className="text-lg font-bold tracking-tight">
                    {whitePlayer?.username ?? "White"}
                  </h2>
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-500"
                  >
                    {whitePlayer?.rating ?? 1200} ELO
                  </Badge>
                </div>
              </div>
            </Card>

            {/* Center VS + 5..1 Countdown Ring */}
            <div className="flex flex-col items-center justify-center gap-3 md:col-span-3">
              <div className="relative flex size-24 items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 animate-spin rounded-full border-[3px] border-border border-t-amber-500 border-r-amber-500/50"
                />
                <div className="flex size-16 flex-col items-center justify-center rounded-full border border-border bg-card shadow-sm">
                  <span className="text-[10px] font-bold tracking-widest text-muted-foreground">
                    VS
                  </span>
                  <span className="font-mono text-xl font-black leading-none text-amber-500">
                    {countdownRemaining}
                  </span>
                </div>
              </div>
              <p className="text-center text-xs font-medium text-muted-foreground">
                Game starts in {countdownRemaining}s
              </p>
            </div>

            {/* Black Player Card */}
            <Card className="rounded-2xl border-border bg-card p-6 shadow-sm md:col-span-4">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="size-24 overflow-hidden rounded-2xl border-2 border-sky-500/50 bg-background shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={blackAvatar}
                    alt={blackPlayer?.username ?? "Black"}
                    className="size-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Black {myColor === "b" ? "(You)" : ""}
                  </p>
                  <h2 className="text-lg font-bold tracking-tight">
                    {blackPlayer?.username ?? "Black"}
                  </h2>
                  <Badge
                    variant="outline"
                    className="border-sky-500/40 bg-sky-500/10 font-mono text-xs text-sky-500"
                  >
                    {blackPlayer?.rating ?? 1200} ELO
                  </Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const statusLabel = isCompleted
    ? game.result === "draw"
      ? "Draw"
      : `${game.result === "white" ? (whitePlayer?.username ?? "White") : (blackPlayer?.username ?? "Black")} won (${game.terminationReason?.replace("_", " ") ?? "completed"})`
    : game.turn === myColor
      ? "Your Turn"
      : "Opponent's Turn";

  return (
    <div
      ref={arenaWrapperRef}
      className={cn(
        "flex flex-1 flex-col gap-4",
        isFullscreen ? "h-screen w-screen bg-background p-4" : "lg:min-h-0"
      )}
    >
      <CheckmateConfetti active={didIWin} />
      {leaveWarningDialog}

      {/* Game Completed / Congratulations / You Lost Banner */}
      {isCompleted && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 shadow-sm",
            didIWin
              ? "border-amber-500/60 bg-amber-500/15 text-foreground"
              : !isDraw
                ? "border-rose-500/60 bg-rose-500/15 text-rose-500"
                : "border-border bg-card text-foreground"
          )}
        >
          <div className="flex flex-wrap items-center gap-3">
            {didIWin ? (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500">
                <Trophy className="size-4.5" />
              </div>
            ) : (
              <span
                className={cn(
                  "size-2.5 rounded-full",
                  !isDraw ? "bg-rose-500" : "bg-muted-foreground"
                )}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "text-sm font-bold tracking-wide",
                  didIWin ? "text-amber-500" : !isDraw ? "text-rose-500" : ""
                )}
              >
                {didIWin
                  ? game.terminationReason === "checkmate"
                    ? "Checkmate — Congratulations, You Won!"
                    : "Congratulations, You Won!"
                  : isDraw
                    ? "Draw"
                    : game.terminationReason === "checkmate"
                      ? "Checkmate — You Lost"
                      : game.terminationReason === "forfeit"
                        ? "Forfeit — You Lost"
                        : "Match Ended — You Lost"}
              </span>
              <span className="text-xs text-muted-foreground">
                ({statusLabel})
              </span>
              {didIWin && (
                <Badge
                  variant="outline"
                  className="gap-1 border-amber-500/50 bg-background/85 font-mono text-xs text-amber-500"
                >
                  <Sparkles className="size-3" />
                  <span>+2000 ELO</span>
                </Badge>
              )}
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant={didIWin ? "default" : "outline"}
            onClick={() => setActiveGameId(null)}
            className="gap-1.5 rounded-xl"
          >
            <RotateCcw className="size-3.5" />
            <span>Go to PvP Lobby</span>
          </Button>
        </div>
      )}

      {/* Check Alert */}
      {boardDerived?.inCheck && !isCompleted && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/45 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-500">
          <AlertTriangle className="size-4" />
          <span>{game.turn === "w" ? "White" : "Black"} King is in Check!</span>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-xs">
        {/* Players + Clocks */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={cn(
              "flex items-center gap-2 rounded-xl border px-2.5 py-1 text-xs",
              game.turn === "w" && !isCompleted
                ? "border-amber-500/50 bg-amber-500/10"
                : "border-border bg-background/70"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={whiteAvatar}
              alt={whitePlayer?.username ?? "White"}
              className="size-5 rounded-md"
            />
            <span className="font-semibold">
              {whitePlayer?.username ?? "White"}
            </span>
            <span className="font-mono text-[11px] text-amber-500">
              {formatClock(liveWhiteMs)}
            </span>
          </div>

          <span className="text-[11px] font-bold text-muted-foreground">
            VS
          </span>

          <div
            className={cn(
              "flex items-center gap-2 rounded-xl border px-2.5 py-1 text-xs",
              game.turn === "b" && !isCompleted
                ? "border-amber-500/50 bg-amber-500/10"
                : "border-border bg-background/70"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={blackAvatar}
              alt={blackPlayer?.username ?? "Black"}
              className="size-5 rounded-md"
            />
            <span className="font-semibold">
              {blackPlayer?.username ?? "Black"}
            </span>
            <span className="font-mono text-[11px] text-amber-500">
              {formatClock(liveBlackMs)}
            </span>
          </div>
        </div>

        {/* Controls: Environment, Camera, Captured, Forfeit, Exit, Fullscreen */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden flex-wrap items-center gap-1 rounded-xl border border-border bg-background/70 p-1 xl:flex">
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
              <Badge
                variant="secondary"
                className="px-1.5 py-0 font-mono text-[10px]"
              >
                {(boardDerived?.capturedByWhite.length ?? 0) +
                  (boardDerived?.capturedByBlack.length ?? 0)}
              </Badge>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Captured Pieces</DialogTitle>
                <DialogDescription>
                  Material captured in this PvP match
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 pt-1">
                <div className="rounded-xl border border-border bg-background/70 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Captured by {whitePlayer?.username ?? "White"}
                  </p>
                  <p className="mt-2 min-h-7 text-2xl tracking-wide">
                    {boardDerived && boardDerived.capturedByWhite.length > 0
                      ? boardDerived.capturedByWhite
                          .map((p) => PIECE_UNICODE.b[p])
                          .join(" ")
                      : "None yet"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-background/70 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Captured by {blackPlayer?.username ?? "Black"}
                  </p>
                  <p className="mt-2 min-h-7 text-2xl tracking-wide">
                    {boardDerived && boardDerived.capturedByBlack.length > 0
                      ? boardDerived.capturedByBlack
                          .map((p) => PIECE_UNICODE.w[p])
                          .join(" ")
                      : "None yet"}
                  </p>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {!isCompleted && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPendingLeaveAction("forfeit")}
                className="gap-1.5 rounded-xl text-rose-500 hover:text-rose-500"
              >
                <Flag className="size-3.5" />
                <span className="hidden sm:inline">Forfeit</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPendingLeaveAction("exit")}
                className="gap-1.5 rounded-xl"
              >
                <LogOut className="size-3.5" />
                <span className="hidden sm:inline">Exit</span>
              </Button>
            </>
          )}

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
                onClick={() => {
                  const promo = pendingPromotion;
                  setPendingPromotion(null);
                  setSelectedSquare(null);
                  void makePvpMove({
                    gameId: game._id,
                    from: promo.from,
                    to: promo.to,
                    promotion: opt.symbol,
                  });
                }}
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
            fen={game.fen}
            environment={environment}
            selectedSquare={selectedSquare}
            validMoves={validMoves}
            lastMove={boardDerived?.lastMove ?? null}
            checkSquare={boardDerived?.checkSquare ?? null}
            cameraPreset={cameraPreset}
            onSquareClick={handleSquareClick}
          />
        </div>

        {/* Right 2-Tab Card: Moves & PvP Chat */}
        <Card className="flex min-h-0 flex-col overflow-hidden rounded-2xl border-border bg-card shadow-xs lg:col-span-4 lg:h-full">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as "moves" | "chat")}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <div className="shrink-0 border-b border-border p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  {statusLabel}
                </span>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {gameBundle.moves.length} ply
                </Badge>
              </div>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="moves" className="gap-1.5 text-xs">
                  <Swords className="size-3.5" />
                  <span>Moves</span>
                </TabsTrigger>
                <TabsTrigger value="chat" className="gap-1.5 text-xs">
                  <MessageSquare className="size-3.5" />
                  <span>Chat</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Moves Tab */}
            <TabsContent
              value="moves"
              className="thin-scrollbar mt-0 flex-1 overflow-y-auto p-3"
            >
              {!boardDerived || boardDerived.movePairs.length === 0 ? (
                <p className="py-12 text-center text-xs text-muted-foreground">
                  No moves played yet.
                </p>
              ) : (
                <div className="space-y-1 font-mono text-xs">
                  {boardDerived.movePairs.map((pair) => (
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

            {/* PvP Chat Tab */}
            <TabsContent
              value="chat"
              className="mt-0 flex min-h-0 flex-1 flex-col"
            >
              <div className="thin-scrollbar flex-1 space-y-3 overflow-y-auto p-3">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-muted-foreground">
                    Say hello to your opponent!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === currentUser?._id;
                    const avatar = getDiceBearAvatar(
                      `CheckSphere-${msg.senderName}`,
                      msg.senderAvatarUrl
                    );
                    return (
                      <div
                        key={msg._id}
                        className={cn(
                          "flex items-start gap-2.5",
                          isMe && "flex-row-reverse"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={avatar}
                          alt={msg.senderName}
                          className="mt-0.5 size-7 shrink-0 rounded-lg border border-border bg-background object-cover"
                        />
                        <div
                          className={cn(
                            "min-w-0 flex-1 rounded-xl border p-2.5 text-xs leading-relaxed",
                            isMe
                              ? "border-amber-500/35 bg-amber-500/10 text-foreground"
                              : "border-border bg-background/70 text-muted-foreground"
                          )}
                        >
                          <p className="mb-0.5 text-[10px] font-semibold text-foreground">
                            {msg.senderName}
                          </p>
                          <p>{msg.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form
                onSubmit={handleSendChat}
                className="flex shrink-0 gap-2 border-t border-border p-3"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Message opponent..."
                  className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!chatInput.trim()}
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