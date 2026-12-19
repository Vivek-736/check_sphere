import { v } from "convex/values";
import { query } from "./_generated/server";

const gameSummaryValidator = v.object({
  _id: v.id("games"),
  _creationTime: v.number(),
  mode: v.union(v.literal("pvp"), v.literal("ai")),
  whiteUserId: v.optional(v.id("users")),
  blackUserId: v.optional(v.id("users")),
  aiDifficulty: v.optional(v.number()),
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
  whiteLastSeenAt: v.optional(v.number()),
  blackLastSeenAt: v.optional(v.number()),
  matchStartsAt: v.optional(v.number()),
  lastMoveAt: v.number(),
  createdAt: v.number(),
});

const leaderboardEntryValidator = v.object({
  _id: v.id("users"),
  username: v.string(),
  avatarUrl: v.optional(v.string()),
  rating: v.number(),
  wins: v.number(),
  losses: v.number(),
  draws: v.number(),
});

const queueEntryValidator = v.object({
  _id: v.id("matchmakingQueue"),
  timeControl: v.union(
    v.literal("3+0"),
    v.literal("5+0"),
    v.literal("10+0"),
    v.literal("15+10")
  ),
  createdAt: v.number(),
});

export const getDashboardSummary = query({
  args: {},
  returns: v.union(
    v.object({
      user: leaderboardEntryValidator,
      activeGames: v.array(gameSummaryValidator),
      recentGames: v.array(gameSummaryValidator),
      queueEntry: v.union(queueEntryValidator, v.null()),
      leaderboard: v.array(leaderboardEntryValidator),
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) {
      return null;
    }

    const [
      whiteActive,
      blackActive,
      whiteCompleted,
      blackCompleted,
      waitingQueue,
      topUsers,
    ] = await Promise.all([
      ctx.db
        .query("games")
        .withIndex("by_whiteUserId_status", (q) =>
          q.eq("whiteUserId", user._id).eq("status", "active")
        )
        .order("desc")
        .take(5),
      ctx.db
        .query("games")
        .withIndex("by_blackUserId_status", (q) =>
          q.eq("blackUserId", user._id).eq("status", "active")
        )
        .order("desc")
        .take(5),
      ctx.db
        .query("games")
        .withIndex("by_whiteUserId_status", (q) =>
          q.eq("whiteUserId", user._id).eq("status", "completed")
        )
        .order("desc")
        .take(5),
      ctx.db
        .query("games")
        .withIndex("by_blackUserId_status", (q) =>
          q.eq("blackUserId", user._id).eq("status", "completed")
        )
        .order("desc")
        .take(5),
      ctx.db
        .query("matchmakingQueue")
        .withIndex("by_userId_status", (q) =>
          q.eq("userId", user._id).eq("status", "waiting")
        )
        .first(),
      ctx.db.query("users").withIndex("by_rating").order("desc").take(5),
    ]);

    const activeGames = [...whiteActive, ...blackActive]
      .sort((a, b) => b.lastMoveAt - a.lastMoveAt)
      .slice(0, 6);

    const recentGames = [...whiteCompleted, ...blackCompleted]
      .sort((a, b) => b.lastMoveAt - a.lastMoveAt)
      .slice(0, 6);

    return {
      user: {
        _id: user._id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        rating: user.rating,
        wins: user.wins,
        losses: user.losses,
        draws: user.draws,
      },
      activeGames,
      recentGames,
      queueEntry: waitingQueue
        ? {
            _id: waitingQueue._id,
            timeControl: waitingQueue.timeControl,
            createdAt: waitingQueue.createdAt,
          }
        : null,
      leaderboard: topUsers.map((u) => ({
        _id: u._id,
        username: u.username,
        avatarUrl: u.avatarUrl,
        rating: u.rating,
        wins: u.wins,
        losses: u.losses,
        draws: u.draws,
      })),
    };
  },
});

export const getLeaderboard = query({
  args: {},
  returns: v.array(leaderboardEntryValidator),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    const topUsers = await ctx.db
      .query("users")
      .withIndex("by_rating")
      .order("desc")
      .take(25);

    return topUsers.map((u) => ({
      _id: u._id,
      username: u.username,
      avatarUrl: u.avatarUrl,
      rating: u.rating,
      wins: u.wins,
      losses: u.losses,
      draws: u.draws,
    }));
  },
});

const categoryStatsValidator = v.object({
  wins: v.number(),
  losses: v.number(),
  draws: v.number(),
  total: v.number(),
  winRate: v.string(),
});

function buildCategoryStats(wins: number, losses: number, draws: number) {
  const total = wins + losses + draws;
  const winRate =
    total > 0 ? `${Math.round((wins / total) * 100)}%` : "0%";
  return { wins, losses, draws, total, winRate };
}

export const getProfileStats = query({
  args: {},
  returns: v.union(
    v.object({
      user: leaderboardEntryValidator,
      combined: categoryStatsValidator,
      online: categoryStatsValidator,
      ai: categoryStatsValidator,
    }),
    v.null()
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) {
      return null;
    }

    const [whiteCompleted, blackCompleted] = await Promise.all([
      ctx.db
        .query("games")
        .withIndex("by_whiteUserId_status", (q) =>
          q.eq("whiteUserId", user._id).eq("status", "completed")
        )
        .take(200),
      ctx.db
        .query("games")
        .withIndex("by_blackUserId_status", (q) =>
          q.eq("blackUserId", user._id).eq("status", "completed")
        )
        .take(200),
    ]);

    let pvpWins = 0;
    let pvpLosses = 0;
    let pvpDraws = 0;
    let aiWins = 0;
    let aiLosses = 0;
    let aiDraws = 0;

    const tallyGame = (
      mode: "pvp" | "ai",
      result: "white" | "black" | "draw" | undefined,
      userSide: "white" | "black"
    ) => {
      if (!result) return;
      const isWin = result === userSide;
      const isDraw = result === "draw";
      if (mode === "pvp") {
        if (isWin) pvpWins += 1;
        else if (isDraw) pvpDraws += 1;
        else pvpLosses += 1;
      } else {
        if (isWin) aiWins += 1;
        else if (isDraw) aiDraws += 1;
        else aiLosses += 1;
      }
    };

    for (const g of whiteCompleted) {
      tallyGame(g.mode, g.result, "white");
    }
    for (const g of blackCompleted) {
      tallyGame(g.mode, g.result, "black");
    }

    const totalWins = pvpWins + aiWins;
    const totalLosses = pvpLosses + aiLosses;
    const totalDraws = pvpDraws + aiDraws;

    return {
      user: {
        _id: user._id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        rating: user.rating,
        wins: user.wins,
        losses: user.losses,
        draws: user.draws,
      },
      combined: buildCategoryStats(totalWins, totalLosses, totalDraws),
      online: buildCategoryStats(pvpWins, pvpLosses, pvpDraws),
      ai: buildCategoryStats(aiWins, aiLosses, aiDraws),
    };
  },
});