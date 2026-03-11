import { YouTubeMetadataCache } from "convex-youtube-cache";
import { components } from "./_generated/api.js";
import { action, mutation, query } from "./_generated/server.js";
import { v } from "convex/values";

const ytCache = new YouTubeMetadataCache(components.youtubeMetadata, {
  apiKey: process.env.YOUTUBE_API_KEY!,
  defaultTtlMs: 3_600_000, // 1 hour
  quotaLimit: 10_000, // YouTube default daily quota
});

/** Look up a single video by ID */
export const getVideo = action({
  args: { videoId: v.string() },
  handler: async (ctx, args) => {
    const video = await ytCache.getVideo(ctx, { videoId: args.videoId });
    return video;
  },
});

/** Batch lookup for multiple video IDs */
export const getVideos = action({
  args: { videoIds: v.array(v.string()) },
  handler: async (ctx, args) => {
    const videos = await ytCache.getVideos(ctx, { videoIds: args.videoIds });
    return videos;
  },
});

/** Get cache statistics */
export const stats = query({
  args: {},
  handler: async (ctx) => {
    return await ytCache.getCacheStats(ctx);
  },
});

/** Clear the cache */
export const clearCache = mutation({
  args: {},
  handler: async (ctx) => {
    return await ytCache.clearCache(ctx);
  },
});

/** Reset rate limiter quota */
export const resetQuota = mutation({
  args: {},
  handler: async (ctx) => {
    await ytCache.resetQuota(ctx);
  },
});
