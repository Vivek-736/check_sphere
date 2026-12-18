import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const userDocValidator = v.object({
  _id: v.id("users"),
  _creationTime: v.number(),
  clerkId: v.string(),
  username: v.string(),
  avatarUrl: v.optional(v.string()),
  rating: v.number(),
  wins: v.number(),
  losses: v.number(),
  draws: v.number(),
  createdAt: v.number(),
});

export const ensureCurrentUser = mutation({
  args: {
    username: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  returns: userDocValidator,
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const cleanedArgName = args.username?.trim();
    const preferredName =
      identity.preferredUsername ??
      identity.nickname ??
      identity.name ??
      identity.givenName ??
      identity.email?.split("@")[0] ??
      (cleanedArgName && cleanedArgName.length > 0 ? cleanedArgName : undefined) ??
      "Player";

    const preferredAvatar = identity.pictureUrl ?? args.avatarUrl;

    if (existing) {
      const updates: { username?: string; avatarUrl?: string } = {};
      if (preferredName && existing.username !== preferredName) {
        updates.username = preferredName;
      }
      if (preferredAvatar && existing.avatarUrl !== preferredAvatar) {
        updates.avatarUrl = preferredAvatar;
      }
      if (Object.keys(updates).length > 0) {
        await ctx.db.patch(existing._id, updates);
        const refreshed = await ctx.db.get(existing._id);
        if (refreshed) return refreshed;
      }
      return existing;
    }

    const newId = await ctx.db.insert("users", {
      clerkId: identity.subject,
      username: preferredName,
      avatarUrl: preferredAvatar,
      rating: 1200,
      wins: 0,
      losses: 0,
      draws: 0,
      createdAt: Date.now(),
    });

    const created = await ctx.db.get(newId);
    if (!created) {
      throw new Error("Failed to create user record");
    }
    return created;
  },
});

export const getCurrentUser = query({
  args: {},
  returns: v.union(userDocValidator, v.null()),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});

export const updateUserAvatar = mutation({
  args: {
    avatarUrl: v.string(),
  },
  returns: userDocValidator,
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthorized");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!existing) {
      throw new Error("User record not found");
    }

    await ctx.db.patch(existing._id, { avatarUrl: args.avatarUrl });
    const updated = await ctx.db.get(existing._id);
    if (!updated) {
      throw new Error("Failed to load updated user");
    }
    return updated;
  },
});