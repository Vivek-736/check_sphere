import { v } from "convex/values";
import { mutation } from "./_generated/server";

const LEVEL_RATINGS: Record<number, number> = {
  1: 800,
  2: 1200,
  3: 1600,
  4: 2000,
  5: 2600,
};

export const recordAiMatchResult = mutation({
  args: {
    difficulty: v.number(),
    playerColor: v.union(v.literal("w"), v.literal("b")),
    result: v.union(v.literal("win"), v.literal("loss"), v.literal("draw")),
    terminationReason: v.string(),
    fen: v.string(),
    pgn: v.string(),
    moveCount: v.number(),
  },
  returns: v.object({
    previousRating: v.number(),
    newRating: v.number(),
    delta: v.number(),
    wins: v.number(),
    losses: v.number(),
    draws: v.number(),
  }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) {
      throw new Error("User record not found");
    }

    const level = Math.min(5, Math.max(1, Math.round(args.difficulty)));
    const opponentRating = LEVEL_RATINGS[level] ?? 1600;
    const expectedScore =
      1 / (1 + Math.pow(10, (opponentRating - user.rating) / 400));

    const actualScore =
      args.result === "win" ? 1 : args.result === "draw" ? 0.5 : 0;

    // Reward faster checkmates (fewer plies) with a small efficiency bonus on wins
    const plyCount = Math.max(1, args.moveCount);
    const speedBonus =
      args.result === "win"
        ? plyCount <= 30
          ? 8
          : plyCount <= 60
            ? 4
            : 1
        : 0;

    let delta = Math.round(32 * (actualScore - expectedScore)) + speedBonus;
    if (args.result === "win" && delta < 4) {
      delta = 4;
    }

    const previousRating = user.rating;
    const newRating = Math.max(100, previousRating + delta);

    const wins = user.wins + (args.result === "win" ? 1 : 0);
    const losses = user.losses + (args.result === "loss" ? 1 : 0);
    const draws = user.draws + (args.result === "draw" ? 1 : 0);

    await ctx.db.patch(user._id, {
      rating: newRating,
      wins,
      losses,
      draws,
    });

    const gameResult: "white" | "black" | "draw" =
      args.result === "draw"
        ? "draw"
        : args.result === "win"
          ? args.playerColor === "w"
            ? "white"
            : "black"
          : args.playerColor === "w"
            ? "black"
            : "white";

    const now = Date.now();
    await ctx.db.insert("games", {
      mode: "ai",
      whiteUserId: args.playerColor === "w" ? user._id : undefined,
      blackUserId: args.playerColor === "b" ? user._id : undefined,
      aiDifficulty: level,
      timeControl: "untimed",
      fen: args.fen,
      pgn: args.pgn,
      turn: "w",
      status: "completed",
      result: gameResult,
      terminationReason: args.terminationReason,
      whiteTimeMs: 0,
      blackTimeMs: 0,
      lastMoveAt: now,
      createdAt: now,
    });

    return {
      previousRating,
      newRating,
      delta,
      wins,
      losses,
      draws,
    };
  },
});