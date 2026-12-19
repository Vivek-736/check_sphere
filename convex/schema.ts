import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    username: v.string(),
    avatarUrl: v.optional(v.string()),
    rating: v.number(),
    wins: v.number(),
    losses: v.number(),
    draws: v.number(),
    createdAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_rating", ["rating"]),

  matchmakingQueue: defineTable({
    userId: v.id("users"),
    rating: v.number(),
    timeControl: v.union(
      v.literal("3+0"),
      v.literal("5+0"),
      v.literal("10+0"),
      v.literal("15+10")
    ),
    status: v.union(
      v.literal("waiting"),
      v.literal("matched"),
      v.literal("cancelled")
    ),
    matchedGameId: v.optional(v.id("games")),
    createdAt: v.number(),
  })
    .index("by_userId_status", ["userId", "status"])
    .index("by_status_timeControl", ["status", "timeControl"]),

  games: defineTable({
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
  })
    .index("by_whiteUserId_status", ["whiteUserId", "status"])
    .index("by_blackUserId_status", ["blackUserId", "status"])
    .index("by_inviteCode", ["inviteCode"])
    .index("by_status", ["status"]),

  moves: defineTable({
    gameId: v.id("games"),
    ply: v.number(),
    uci: v.string(),
    san: v.string(),
    fenAfter: v.string(),
    playedBy: v.union(v.id("users"), v.literal("ai")),
    createdAt: v.number(),
  }).index("by_gameId_ply", ["gameId", "ply"]),

  pvpMessages: defineTable({
    gameId: v.id("games"),
    senderId: v.id("users"),
    senderName: v.string(),
    senderAvatarUrl: v.optional(v.string()),
    text: v.string(),
    createdAt: v.number(),
  }).index("by_gameId_createdAt", ["gameId", "createdAt"]),
});