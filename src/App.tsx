import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

// Parse YouTube URL/ID into a clean video ID
function extractVideoId(input: string): string | null {
  const trimmed = input.trim();

  // Already a plain ID (11 chars, alphanumeric + dash/underscore)
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  // Full URL patterns
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes("youtube.com")) {
      return url.searchParams.get("v");
    }
    if (url.hostname === "youtu.be") {
      return url.pathname.slice(1).split("/")[0] || null;
    }
  } catch {
    // not a URL
  }

  return null;
}

// Format ISO 8601 duration (PT4M13S) into readable string
function formatDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return iso;
  const h = match[1] ? `${match[1]}:` : "";
  const m = match[2] ?? "0";
  const s = (match[3] ?? "0").padStart(2, "0");
  if (h) return `${h}${m.padStart(2, "0")}:${s}`;
  return `${m}:${s}`;
}

// Format large numbers with commas
function formatCount(n: string): string {
  return Number(n).toLocaleString();
}

// Format time ago
function timeAgo(ms: number): string {
  const seconds = Math.floor((Date.now() - ms) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

interface VideoMetadata {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  duration: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: string;
  likeCount: string;
  cachedAt: number;
  ttl: number;
  fresh: boolean;
}

export default function App() {
  return (
    <div className="min-h-screen bg-[#0f0f17] text-white">
      <header className="border-b border-slate-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">
            <span className="text-red-500">convex-youtube-cache</span> demo
          </h1>
          <a
            href="https://github.com/TimpiaAI/convex-youtube-metadata"
            className="text-sm text-slate-400 hover:text-white transition"
            target="_blank"
          >
            GitHub
          </a>
        </div>
      </header>
      <main className="max-w-4xl mx-auto p-6 flex flex-col gap-8">
        <p className="text-slate-400">
          YouTube video metadata caching component for Convex -- cache video
          info with built-in rate limiting, TTL management, and batch lookups.
        </p>
        <SingleLookup />
        <BatchLookup />
        <CacheStats />
      </main>
    </div>
  );
}

function SingleLookup() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<VideoMetadata | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const getVideo = useAction(api.youtube.getVideo);

  const handleLookup = async () => {
    const videoId = extractVideoId(input);
    if (!videoId) {
      setError("Invalid YouTube URL or video ID");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const video = await getVideo({ videoId });
      if (!video) {
        setError("Video not found");
        setResult(null);
      } else {
        setResult(video);
      }
    } catch (e: any) {
      setError(e.message ?? "Failed to fetch video");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-slate-900 rounded-lg p-6 border border-slate-800">
      <h2 className="text-lg font-semibold mb-4">Video Lookup</h2>
      <div className="flex gap-3 mb-4">
        <input
          type="text"
          placeholder="Paste a YouTube URL or video ID (e.g. dQw4w9WgXcQ)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLookup()}
          className="flex-1 bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-red-500 placeholder-slate-500"
        />
        <button
          onClick={handleLookup}
          disabled={loading || !input.trim()}
          className="bg-red-600 hover:bg-red-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-5 py-2 rounded text-sm font-medium transition"
        >
          {loading ? "Loading..." : "Lookup"}
        </button>
      </div>

      {error && (
        <div className="bg-red-950 border border-red-800 rounded p-4 mb-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {result && <VideoCard video={result} />}
    </section>
  );
}

function VideoCard({ video }: { video: VideoMetadata }) {
  return (
    <div className="bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
      <div className="flex flex-col sm:flex-row">
        <div className="sm:w-80 flex-shrink-0 relative">
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-mono">
            {formatDuration(video.duration)}
          </span>
        </div>
        <div className="p-4 flex flex-col gap-2 flex-1 min-w-0">
          <h3 className="text-base font-semibold leading-snug line-clamp-2">
            {video.title}
          </h3>
          <p className="text-sm text-slate-400">{video.channelTitle}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>{formatCount(video.viewCount)} views</span>
            <span>{formatCount(video.likeCount)} likes</span>
            <span>
              Published {new Date(video.publishedAt).toLocaleDateString()}
            </span>
          </div>
          <div className="mt-auto pt-2 flex flex-wrap gap-2">
            <span
              className={`text-xs px-2 py-0.5 rounded ${
                video.fresh
                  ? "bg-emerald-900 text-emerald-300"
                  : "bg-amber-900 text-amber-300"
              }`}
            >
              {video.fresh ? "cache hit" : "stale (refetched)"}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-300">
              cached {timeAgo(video.cachedAt)}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-700 text-slate-300">
              TTL {Math.round(video.ttl / 60000)}m
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BatchLookup() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<(VideoMetadata | null)[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const getVideos = useAction(api.youtube.getVideos);

  const handleBatch = async () => {
    const lines = input
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const videoIds = lines
      .map(extractVideoId)
      .filter((id): id is string => id !== null);

    if (videoIds.length === 0) {
      setError("No valid video IDs found. Paste URLs or IDs, one per line.");
      setResults([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const videos = await getVideos({ videoIds });
      setResults(videos);
    } catch (e: any) {
      setError(e.message ?? "Batch lookup failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-slate-900 rounded-lg p-6 border border-slate-800">
      <h2 className="text-lg font-semibold mb-2">Batch Lookup</h2>
      <p className="text-xs text-slate-500 mb-3">
        Paste multiple YouTube URLs or video IDs (one per line or
        comma-separated). Uses a single API call for efficient quota usage.
      </p>
      <textarea
        placeholder={`https://youtube.com/watch?v=dQw4w9WgXcQ\njNQXAC9IVRw\nhttps://youtu.be/9bZkp7q19f0`}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={4}
        className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm font-mono focus:outline-none focus:border-red-500 placeholder-slate-500 resize-none mb-3"
      />
      <button
        onClick={handleBatch}
        disabled={loading || !input.trim()}
        className="bg-red-600 hover:bg-red-500 disabled:bg-slate-700 disabled:text-slate-500 text-white px-5 py-2 rounded text-sm font-medium transition"
      >
        {loading ? "Fetching..." : "Fetch All"}
      </button>

      {error && (
        <div className="bg-red-950 border border-red-800 rounded p-4 mt-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="flex flex-col gap-3 mt-4">
          {results.map((video, i) =>
            video ? (
              <VideoCard key={video.videoId} video={video} />
            ) : (
              <div
                key={i}
                className="bg-slate-800 rounded p-4 border border-slate-700 text-sm text-slate-500"
              >
                Video not found (index {i})
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}

function CacheStats() {
  const stats = useQuery(api.youtube.stats);
  const clearCache = useMutation(api.youtube.clearCache);
  const resetQuota = useMutation(api.youtube.resetQuota);

  if (stats === undefined) {
    return (
      <section className="bg-slate-900 rounded-lg p-6 border border-slate-800">
        <h2 className="text-lg font-semibold mb-4">Cache Statistics</h2>
        <p className="text-slate-500 text-sm">Loading...</p>
      </section>
    );
  }

  const hitRate = (stats.hitRate * 100).toFixed(1);
  const quotaPct =
    stats.quotaLimit > 0
      ? ((stats.quotaUsed / stats.quotaLimit) * 100).toFixed(1)
      : "0.0";

  return (
    <section className="bg-slate-900 rounded-lg p-6 border border-slate-800">
      <h2 className="text-lg font-semibold mb-4">Cache Statistics</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard label="Hit Rate" value={`${hitRate}%`} />
        <StatCard
          label="Requests"
          value={stats.totalRequests.toLocaleString()}
        />
        <StatCard
          label="Quota Used"
          value={`${stats.quotaUsed} / ${stats.quotaLimit.toLocaleString()}`}
          sub={`${quotaPct}%`}
        />
        <StatCard
          label="Reservations"
          value={stats.activeReservations.toString()}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-800 rounded p-3 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Cache Hits</p>
          <p className="text-lg font-bold text-emerald-400">
            {stats.hits.toLocaleString()}
          </p>
        </div>
        <div className="bg-slate-800 rounded p-3 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Cache Misses</p>
          <p className="text-lg font-bold text-amber-400">
            {stats.misses.toLocaleString()}
          </p>
        </div>
        <div className="bg-slate-800 rounded p-3 border border-slate-700">
          <p className="text-xs text-slate-500 mb-1">Quota Window Start</p>
          <p className="text-sm font-medium text-slate-300">
            {new Date(stats.quotaWindowStart).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Quota usage bar */}
      <div className="mb-6">
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>Quota Usage</span>
          <span>
            {stats.quotaUsed} / {stats.quotaLimit.toLocaleString()} units
          </span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-red-500 rounded-full transition-all"
            style={{ width: `${Math.min(Number(quotaPct), 100)}%` }}
          />
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => clearCache()}
          className="text-xs text-red-400 hover:text-red-300 border border-red-800 hover:border-red-600 px-3 py-1.5 rounded transition"
        >
          Clear Cache
        </button>
        <button
          onClick={() => resetQuota()}
          className="text-xs text-amber-400 hover:text-amber-300 border border-amber-800 hover:border-amber-600 px-3 py-1.5 rounded transition"
        >
          Reset Quota
        </button>
      </div>
    </section>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="bg-slate-800 rounded p-3 border border-slate-700">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="text-xl font-bold">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}
