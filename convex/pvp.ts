import { Chess } from "chess.js";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";

const INITIAL_FEN = new Chess().fen();
const PVP_WIN_RATING_REWARD = 2000;
const DISCONNECT_TIMEOUT_MS = 18_000;

const timeControlValidator = v.union(
  v.literal("3+0"),
  v.literal("5+0"),
  v.literal("10+0"),
  v.literal("15+10")
);

function parseTimeControlMs(tc: string): number {
  const mins = Number(tc.split("+")[0]) || 5;
  return mins * 60 * 1000;
}

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

async function awardPvpResult(
  ctx: MutationCtx,
  gameId: Id<"games">,
  whiteUserId: Id<"users"> | undefined,
  blackUserId: Id<"users"> | undefined,
  result: "white" | "black" | "draw",
  terminationReason: string
) {
  await ctx.db.patch(gameId, {
    status: "completed",
    result,
    terminationReason,
    lastMoveAt: Date.now(),
  });

  if (result === "draw") {
    if (whiteUserId) {
      const w = await ctx.db.get(whiteUserId);
      if (w) await ctx.db.patch(w._id, { draws: w.draws + 1 });
    }
    if (blackUserId) {
      const b = await ctx.db.get(blackUserId);
      if (b) await ctx.db.patch(b._id, { draws: b.draws + 1 });
    }
    return;
  }

  const winnerId = result === "white" ? whiteUserId : blackUserId;
  const loserId = result === "white" ? blackUserId : whiteUserId;

  if (winnerId) {
    const winner = await ctx.db.get(winnerId);
    if (winner) {
      await ctx.db.patch(winner._id, {
        rating: winner.rating + PVP_WIN_RATING_REWARD,
        wins: winner.wins + 1,
      });
    }
  }

  if (loserId) {
    const loser = await ctx.db.get(loserId);
    if (loser) {
      await ctx.db.patch(loser._id, {
        losses: loser.losses + 1,
      });
    }
  }
}

export const getMyPvpState = query({
  args: {},
  returns: v.object({
    queueEntry: v.union(
      v.object({
        _id: v.id("matchmakingQueue"),
        timeControl: timeControlValidator,
        createdAt: v.number(),
      }),
      v.null()
    ),
    activeGameId: v.union(v.id("games"), v.null()),
  }),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return { queueEntry: null, activeGameId: null };
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) {
      return { queueEntry: null, activeGameId: null };
    }

    const [waitingEntry, whiteActive, blackActive, whiteWaiting] =
      await Promise.all([
        ctx.db
          .query("matchmakingQueue")
          .withIndex("by_userId_status", (q) =>
            q.eq("userId", user._id).eq("status", "waiting")
          )
          .first(),
        ctx.db
          .query("games")
          .withIndex("by_whiteUserId_status", (q) =>
            q.eq("whiteUserId", user._id).eq("status", "active")
          )
          .order("desc")
          .first(),
        ctx.db
          .query("games")
          .withIndex("by_blackUserId_status", (q) =>
            q.eq("blackUserId", user._id).eq("status", "active")
          )
          .order("desc")
          .first(),
        ctx.db
          .query("games")
          .withIndex("by_whiteUserId_status", (q) =>
            q.eq("whiteUserId", user._id).eq("status", "waiting")
          )
          .order("desc")
          .first(),
      ]);

    const activePvp =
      [whiteActive, blackActive, whiteWaiting]
        .filter((g): g is NonNullable<typeof g> => Boolean(g && g.mode === "pvp"))
        .sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;

    return {
      queueEntry: waitingEntry
        ? {
            _id: waitingEntry._id,
            timeControl: waitingEntry.timeControl,
            createdAt: waitingEntry.createdAt,
          }
        : null,
      activeGameId: activePvp?._id ?? null,
    };
  },
});

export const joinRandomQueue = mutation({
  args: {
    timeControl: timeControlValidator,
  },
  returns: v.object({
    status: v.union(v.literal("waiting"), v.literal("matched")),
    gameId: v.union(v.id("games"), v.null()),
  }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const existingWaiting = await ctx.db
      .query("matchmakingQueue")
      .withIndex("by_userId_status", (q) =>
        q.eq("userId", user._id).eq("status", "waiting")
      )
      .first();

    const candidates = await ctx.db
      .query("matchmakingQueue")
      .withIndex("by_status_timeControl", (q) =>
        q.eq("status", "waiting").eq("timeControl", args.timeControl)
      )
      .take(10);

    const opponentEntry = candidates.find((c) => c.userId !== user._id);
    const now = Date.now();

    if (opponentEntry) {
      const initialMs = parseTimeControlMs(args.timeControl);
      const whiteIsOpponent = Math.random() < 0.5;
      const whiteUserId = whiteIsOpponent ? opponentEntry.userId : user._id;
      const blackUserId = whiteIsOpponent ? user._id : opponentEntry.userId;
      const matchStartsAt = now + 5500;

      const gameId = await ctx.db.insert("games", {
        mode: "pvp",
        whiteUserId,
        blackUserId,
        timeControl: args.timeControl,
        fen: INITIAL_FEN,
        pgn: "",
        turn: "w",
        status: "active",
        whiteTimeMs: initialMs,
        blackTimeMs: initialMs,
        whiteLastSeenAt: now,
        blackLastSeenAt: now,
        matchStartsAt,
        lastMoveAt: matchStartsAt,
        createdAt: now,
      });

      await ctx.db.patch(opponentEntry._id, {
        status: "matched",
        matchedGameId: gameId,
      });

      if (existingWaiting) {
        await ctx.db.patch(existingWaiting._id, {
          status: "matched",
          matchedGameId: gameId,
        });
      } else {
        await ctx.db.insert("matchmakingQueue", {
          userId: user._id,
          rating: user.rating,
          timeControl: args.timeControl,
          status: "matched",
          matchedGameId: gameId,
          createdAt: now,
        });
      }

      return { status: "matched" as const, gameId };
    }

    if (!existingWaiting) {
      await ctx.db.insert("matchmakingQueue", {
        userId: user._id,
        rating: user.rating,
        timeControl: args.timeControl,
        status: "waiting",
        createdAt: now,
      });
    }

    return { status: "waiting" as const, gameId: null };
  },
});

export const leaveRandomQueue = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    const waitingEntries = await ctx.db
      .query("matchmakingQueue")
      .withIndex("by_userId_status", (q) =>
        q.eq("userId", user._id).eq("status", "waiting")
      )
      .take(10);

    for (const entry of waitingEntries) {
      await ctx.db.patch(entry._id, { status: "cancelled" });
    }
    return null;
  },
});

export const createFriendInvite = mutation({
  args: {
    timeControl: timeControlValidator,
  },
  returns: v.object({
    gameId: v.id("games"),
    inviteCode: v.string(),
  }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const now = Date.now();
    const initialMs = parseTimeControlMs(args.timeControl);
    const inviteCode = generateInviteCode();

    const gameId = await ctx.db.insert("games", {
      mode: "pvp",
      whiteUserId: user._id,
      inviteCode,
      timeControl: args.timeControl,
      fen: INITIAL_FEN,
      pgn: "",
      turn: "w",
      status: "waiting",
      whiteTimeMs: initialMs,
      blackTimeMs: initialMs,
      whiteLastSeenAt: now,
      lastMoveAt: now,
      createdAt: now,
    });

    return { gameId, inviteCode };
  },
});

export const joinFriendInvite = mutation({
  args: {
    inviteCode: v.string(),
  },
  returns: v.object({
    gameId: v.id("games"),
  }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const rawInput = args.inviteCode.trim();
    let extracted = rawInput;
    const inviteParamMatch = rawInput.match(/[?&]invite=([a-zA-Z0-9]+)/i);
    if (inviteParamMatch?.[1]) {
      extracted = inviteParamMatch[1];
    }
    const code = extracted.trim().toUpperCase();
    const game = await ctx.db
      .query("games")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", code))
      .order("desc")
      .first();

    if (!game || game.status !== "waiting") {
      throw new Error("Invite code not found or match already started");
    }
    if (game.whiteUserId === user._id) {
      return { gameId: game._id };
    }

    const now = Date.now();
    const matchStartsAt = now + 5500;
    await ctx.db.patch(game._id, {
      blackUserId: user._id,
      status: "active",
      whiteLastSeenAt: now,
      blackLastSeenAt: now,
      matchStartsAt,
      lastMoveAt: matchStartsAt,
    });

    return { gameId: game._id };
  },
});

const playerProfileValidator = v.object({
  _id: v.id("users"),
  username: v.string(),
  avatarUrl: v.optional(v.string()),
  rating: v.number(),
});

export const getPvpGame = query({
  args: {
    gameId: v.id("games"),
  },
  returns: v.union(
    v.object({
      game: v.object({
        _id: v.id("games"),
        mode: v.union(v.literal("pvp"), v.literal("ai")),
        whiteUserId: v.optional(v.id("users")),
        blackUserId: v.optional(v.id("users")),
        inviteCode: v.optional(v.string()),
        timeControl: v.string(),
        fen: v.string(),
        pgn: v.string(),
        turn: v.union(v.literal("w"), v.literal("b")),
        status: v.union(
          v.literal("waiting"),
          v.literal("active"),
          v.literal("completed"),
          v.literal("abandoned")
        ),
        result: v.optional(
          v.union(v.literal("white"), v.literal("black"), v.literal("draw"))
        ),
        terminationReason: v.optional(v.string()),
        whiteTimeMs: v.number(),
        blackTimeMs: v.number(),
        matchStartsAt: v.optional(v.number()),
        lastMoveAt: v.number(),
      }),
      myColor: v.union(v.literal("w"), v.literal("b"), v.null()),
      whitePlayer: v.union(playerProfileValidator, v.null()),
      blackPlayer: v.union(playerProfileValidator, v.null()),
      moves: v.array(
        v.object({
          _id: v.id("moves"),
          ply: v.number(),
          uci: v.string(),
          san: v.string(),
        })
      ),
      messages: v.array(
        v.object({
          _id: v.id("pvpMessages"),
          senderId: v.id("users"),
          senderName: v.string(),
          senderAvatarUrl: v.optional(v.string()),
          text: v.string(),
          createdAt: v.number(),
        })
      ),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const viewer = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!viewer) return null;

    const game = await ctx.db.get(args.gameId);
    if (!game) return null;

    const myColor =
      game.whiteUserId === viewer._id
        ? ("w" as const)
        : game.blackUserId === viewer._id
          ? ("b" as const)
          : null;

    if (!myColor && game.status !== "waiting") {
      return null;
    }

    const [whiteDoc, blackDoc, moves, messages] = await Promise.all([
      game.whiteUserId ? ctx.db.get(game.whiteUserId) : null,
      game.blackUserId ? ctx.db.get(game.blackUserId) : null,
      ctx.db
        .query("moves")
        .withIndex("by_gameId_ply", (q) => q.eq("gameId", game._id))
        .take(300),
      ctx.db
        .query("pvpMessages")
        .withIndex("by_gameId_createdAt", (q) => q.eq("gameId", game._id))
        .take(100),
    ]);

    return {
      game: {
        _id: game._id,
        mode: game.mode,
        whiteUserId: game.whiteUserId,
        blackUserId: game.blackUserId,
        inviteCode: game.inviteCode,
        timeControl: game.timeControl,
        fen: game.fen,
        pgn: game.pgn,
        turn: game.turn,
        status: game.status,
        result: game.result,
        terminationReason: game.terminationReason,
        whiteTimeMs: game.whiteTimeMs,
        blackTimeMs: game.blackTimeMs,
        matchStartsAt: game.matchStartsAt,
        lastMoveAt: game.lastMoveAt,
      },
      myColor,
      whitePlayer: whiteDoc
        ? {
            _id: whiteDoc._id,
            username: whiteDoc.username,
            avatarUrl: whiteDoc.avatarUrl,
            rating: whiteDoc.rating,
          }
        : null,
      blackPlayer: blackDoc
        ? {
            _id: blackDoc._id,
            username: blackDoc.username,
            avatarUrl: blackDoc.avatarUrl,
            rating: blackDoc.rating,
          }
        : null,
      moves: moves.map((m) => ({
        _id: m._id,
        ply: m.ply,
        uci: m.uci,
        san: m.san,
      })),
      messages: messages.map((m) => ({
        _id: m._id,
        senderId: m.senderId,
        senderName: m.senderName,
        senderAvatarUrl: m.senderAvatarUrl,
        text: m.text,
        createdAt: m.createdAt,
      })),
    };
  },
});

export const makePvpMove = mutation({
  args: {
    gameId: v.id("games"),
    from: v.string(),
    to: v.string(),
    promotion: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const game = await ctx.db.get(args.gameId);
    if (!game || game.status !== "active") {
      throw new Error("Game is not active");
    }
    if (game.matchStartsAt && Date.now() < game.matchStartsAt) {
      throw new Error("Match countdown is still in progress");
    }

    const expectedUserId =
      game.turn === "w" ? game.whiteUserId : game.blackUserId;
    if (expectedUserId !== user._id) {
      throw new Error("Not your turn");
    }

    const chess = new Chess(game.fen);
    const moved = chess.move({
      from: args.from,
      to: args.to,
      promotion: args.promotion,
    });
    if (!moved) {
      throw new Error("Illegal move");
    }

    const now = Date.now();
    const elapsed = Math.max(0, now - game.lastMoveAt);
    const whiteTimeMs =
      game.turn === "w"
        ? Math.max(0, game.whiteTimeMs - elapsed)
        : game.whiteTimeMs;
    const blackTimeMs =
      game.turn === "b"
        ? Math.max(0, game.blackTimeMs - elapsed)
        : game.blackTimeMs;

    const existingMoves = await ctx.db
      .query("moves")
      .withIndex("by_gameId_ply", (q) => q.eq("gameId", game._id))
      .take(300);

    await ctx.db.insert("moves", {
      gameId: game._id,
      ply: existingMoves.length + 1,
      uci: `${moved.from}${moved.to}${moved.promotion ?? ""}`,
      san: moved.san,
      fenAfter: chess.fen(),
      playedBy: user._id,
      createdAt: now,
    });

    await ctx.db.patch(game._id, {
      fen: chess.fen(),
      pgn: game.pgn ? `${game.pgn} ${moved.san}` : moved.san,
      turn: chess.turn(),
      whiteTimeMs,
      blackTimeMs,
      whiteLastSeenAt: game.turn === "w" ? now : game.whiteLastSeenAt,
      blackLastSeenAt: game.turn === "b" ? now : game.blackLastSeenAt,
      lastMoveAt: now,
    });

    if (chess.isCheckmate()) {
      const result = chess.turn() === "w" ? "black" : "white";
      await awardPvpResult(
        ctx,
        game._id,
        game.whiteUserId,
        game.blackUserId,
        result,
        "checkmate"
      );
    } else if (chess.isDraw() || chess.isStalemate()) {
      await awardPvpResult(
        ctx,
        game._id,
        game.whiteUserId,
        game.blackUserId,
        "draw",
        chess.isStalemate() ? "stalemate" : "draw"
      );
    }

    return null;
  },
});

export const forfeitOrExitPvpGame = mutation({
  args: {
    gameId: v.id("games"),
    reason: v.union(v.literal("forfeit"), v.literal("exit")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const game = await ctx.db.get(args.gameId);
    if (!game) return null;

    if (game.status === "waiting" && game.whiteUserId === user._id) {
      await ctx.db.patch(game._id, {
        status: "abandoned",
        terminationReason: "cancelled",
      });
      return null;
    }

    if (game.status !== "active") return null;

    if (game.whiteUserId !== user._id && game.blackUserId !== user._id) {
      throw new Error("Not a participant");
    }

    // The player who did NOT exit/forfeit automatically wins (+2000 rating)
    const winnerResult = game.whiteUserId === user._id ? "black" : "white";
    await awardPvpResult(
      ctx,
      game._id,
      game.whiteUserId,
      game.blackUserId,
      winnerResult,
      args.reason === "forfeit" ? "forfeit" : "opponent_exited"
    );

    return null;
  },
});

export const heartbeatAndCheckDisconnect = mutation({
  args: {
    gameId: v.id("games"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    const game = await ctx.db.get(args.gameId);
    if (!game || game.status !== "active") return null;

    const now = Date.now();
    const isWhite = game.whiteUserId === user._id;
    const isBlack = game.blackUserId === user._id;
    if (!isWhite && !isBlack) return null;

    await ctx.db.patch(game._id, {
      ...(isWhite ? { whiteLastSeenAt: now } : { blackLastSeenAt: now }),
    });

    const opponentLastSeen = isWhite
      ? game.blackLastSeenAt
      : game.whiteLastSeenAt;
    if (opponentLastSeen && now - opponentLastSeen > DISCONNECT_TIMEOUT_MS) {
      await awardPvpResult(
        ctx,
        game._id,
        game.whiteUserId,
        game.blackUserId,
        isWhite ? "white" : "black",
        "opponent_exited"
      );
    }

    return null;
  },
});

export const sendPvpMessage = mutation({
  args: {
    gameId: v.id("games"),
    text: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const game = await ctx.db.get(args.gameId);
    if (!game) throw new Error("Game not found");
    if (game.whiteUserId !== user._id && game.blackUserId !== user._id) {
      throw new Error("Not a participant");
    }

    const trimmed = args.text.trim();
    if (!trimmed) return null;

    await ctx.db.insert("pvpMessages", {
      gameId: game._id,
      senderId: user._id,
      senderName: user.username,
      senderAvatarUrl: user.avatarUrl,
      text: trimmed.slice(0, 400),
      createdAt: Date.now(),
    });

    return null;
  },
});