"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Play, ExternalLink, Sparkles, Calendar } from "lucide-react";
import { YouTubeIcon } from "@/components/ui/BrandIcons";
import type { SiteConfig } from "@/lib/settings";

export interface VideoRecord {
  id: string;
  title: string;
  youtubeUrl: string;
  videoId: string;
  thumbnailUrl: string;
  description: string;
  category: string;
  duration: string;
  publishedDate: string | null;
  isFeatured: boolean;
}

export function YouTubeHubClient({
  channel,
  videos,
  categories,
}: {
  channel: SiteConfig["youtube"];
  videos: VideoRecord[];
  categories: string[];
}) {
  const searchParams = useSearchParams();
  const initialPlay = searchParams.get("play");
  const initialVideo =
    videos.find((v) => v.videoId === initialPlay) ||
    videos.find((v) => v.isFeatured) ||
    videos[0] ||
    null;

  const [activeVideo, setActiveVideo] = useState<VideoRecord | null>(initialVideo);
  const [selectedCategory, setSelectedCategory] = useState("all");

  const filtered = useMemo(() => {
    if (selectedCategory === "all") return videos;
    return videos.filter((v) => v.category === selectedCategory);
  }, [videos, selectedCategory]);

  const featuredVideos = useMemo(
    () => videos.filter((v) => v.isFeatured),
    [videos]
  );

  return (
    <div>
      {/* Channel Banner & Identity Card */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        <div className="relative h-44 w-full sm:h-60">
          <img
            src={channel.bannerUrl || "/images/youtube-banner.png"}
            alt={channel.channelName}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090a10] via-black/30 to-transparent" />
        </div>

        <div className="relative flex flex-col gap-5 px-6 pb-7 pt-4 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <img
              src={channel.avatarUrl || "/images/founder-portrait.png"}
              alt={channel.channelName}
              className="-mt-14 h-24 w-24 rounded-2xl border-2 border-violet-500/60 object-cover shadow-2xl"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white sm:text-3xl">
                  {channel.channelName}
                </h1>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-xs text-slate-300">
                  {channel.channelHandle}
                </span>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
                {channel.description}
              </p>
            </div>
          </div>

          <a
            href={channel.subscribeUrl || channel.channelUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/25 transition hover:bg-red-500"
          >
            <YouTubeIcon className="h-4 w-4" />
            Subscribe on YouTube
          </a>
        </div>
      </div>

      {/* Embedded Video Player */}
      {activeVideo && (
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="glass-panel overflow-hidden rounded-3xl p-2.5">
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${activeVideo.videoId}?rel=0`}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="rounded-full border border-violet-500/35 bg-violet-600/15 px-2.5 py-0.5 font-medium text-violet-200">
                    {activeVideo.category}
                  </span>
                  {activeVideo.publishedDate && (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {activeVideo.publishedDate}
                    </span>
                  )}
                  <span className="font-mono text-slate-400">
                    {activeVideo.duration}
                  </span>
                </div>
                <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white sm:text-2xl">
                  {activeVideo.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {activeVideo.description}
                </p>
                <a
                  href={activeVideo.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-white"
                >
                  Watch directly on YouTube
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Featured Up Next Sidebar */}
          <div className="lg:col-span-4">
            <div className="glass-panel rounded-3xl p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-violet-400" />
                Featured Videos
              </div>
              <div className="mt-4 space-y-3">
                {(featuredVideos.length ? featuredVideos : videos.slice(0, 4)).map(
                  (vid) => {
                    const isActive = activeVideo.id === vid.id;
                    return (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => setActiveVideo(vid)}
                        className={`flex w-full gap-3 rounded-2xl border p-2.5 text-left transition ${
                          isActive
                            ? "border-violet-500/50 bg-violet-600/15"
                            : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
                        }`}
                      >
                        <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-black">
                          <img
                            src={vid.thumbnailUrl}
                            alt={vid.title}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 font-mono text-[10px] text-white">
                            {vid.duration}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-semibold text-white">
                            {vid.title}
                          </p>
                          <p className="mt-1 text-[11px] text-violet-300">
                            {vid.category}
                          </p>
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Category Filter + Latest Videos Grid */}
      <div className="mt-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
            All Videos ({filtered.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                selectedCategory === "all"
                  ? "bg-white text-black"
                  : "border border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-500/40"
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat
                    ? "bg-white text-black"
                    : "border border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-500/40"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((vid) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => {
                setActiveVideo(vid);
                window.scrollTo({ top: 180, behavior: "smooth" });
              }}
              className="glass-panel glass-panel-hover group overflow-hidden rounded-2xl text-left"
            >
              <div className="relative aspect-video bg-black">
                <img
                  src={vid.thumbnailUrl}
                  alt={vid.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/15">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black shadow-xl transition group-hover:scale-110">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </div>
                </div>
                <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[11px] text-white">
                  {vid.duration}
                </span>
              </div>
              <div className="p-5">
                <span className="text-[11px] font-medium text-violet-300">
                  {vid.category}
                </span>
                <h3 className="mt-1.5 line-clamp-2 font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white group-hover:text-violet-300">
                  {vid.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs text-slate-400">
                  {vid.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
