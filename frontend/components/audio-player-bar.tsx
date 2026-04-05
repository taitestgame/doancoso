"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

type AudioPlayerBarProps = {
  className?: string;
  src?: string | null;
  initialPlaying?: boolean;
  speedLabel?: string;
};

const formatTime = (totalSeconds: number) => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

export function AudioPlayerBar({
  className,
  src,
  initialPlaying = false,
  speedLabel = "1x",
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(initialPlaying);
  const [isMuted, setIsMuted] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [currentTimeSeconds, setCurrentTimeSeconds] = useState(0);

  const progress = useMemo(() => {
    if (!durationSeconds) return 0;
    return Math.min(100, Math.max(0, (currentTimeSeconds / durationSeconds) * 100));
  }, [currentTimeSeconds, durationSeconds]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;

    const onLoaded = () => {
      setDurationSeconds(Number.isFinite(audio.duration) ? audio.duration : 0);
    };

    const onTimeUpdate = () => {
      setCurrentTimeSeconds(audio.currentTime || 0);
    };

    const onEnded = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!src) {
      setIsPlaying(false);
      return;
    }

    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [isPlaying, src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    setCurrentTimeSeconds(0);
    setDurationSeconds(0);
    setIsPlaying(false);
  }, [src]);

  const handleSeek = (value: number) => {
    const audio = audioRef.current;
    if (!audio || !durationSeconds) return;

    const nextTime = (value / 100) * durationSeconds;
    audio.currentTime = nextTime;
    setCurrentTimeSeconds(nextTime);
  };

  return (
    <div
      className={cn(
        "flex w-full flex-wrap items-center gap-3 rounded-[32px] border border-[#e5eaf4] bg-[#f5f9ff] px-4 py-3 shadow-[0_10px_28px_rgba(37,99,235,0.08)]",
        className
      )}
    >
      <audio ref={audioRef} src={src ?? undefined} preload="metadata" />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!src}
        onClick={() => setIsPlaying((prev) => !prev)}
        className="size-11 shrink-0 rounded-full border border-[#e8eefc] bg-white text-[#2563eb] shadow-[0_4px_12px_rgba(37,99,235,0.18)] hover:bg-white hover:text-[#1d4ed8] disabled:opacity-50"
      >
        {isPlaying ? (
          <Pause className="size-5 fill-current" />
        ) : (
          <Play className="size-5 fill-current" />
        )}
      </Button>

      <span className="min-w-fit text-sm font-medium tracking-tight text-[#1e3a8a]">
        {formatTime(currentTimeSeconds)} / {formatTime(durationSeconds)}
      </span>

      <div className="min-w-[180px] flex-1 px-1">
        <Slider
          value={[progress]}
          max={100}
          step={1}
          onValueChange={([value]) => handleSeek(value)}
          className="[&_[data-slot=slider-track]]:h-2 [&_[data-slot=slider-track]]:bg-[#d9e2f2] [&_[data-slot=slider-range]]:bg-[#93c5fd]/70 [&_[data-slot=slider-thumb]]:size-5 [&_[data-slot=slider-thumb]]:border-[5px] [&_[data-slot=slider-thumb]]:border-[#2563eb] [&_[data-slot=slider-thumb]]:bg-[#2563eb] [&_[data-slot=slider-thumb]]:shadow-none [&_[data-slot=slider-thumb]]:hover:ring-0 [&_[data-slot=slider-thumb]]:focus-visible:ring-0"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="inline-flex h-8 items-center rounded-full bg-white px-3 text-xs font-semibold text-[#2563eb] shadow-[0_2px_8px_rgba(37,99,235,0.10)]">
          {speedLabel}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!src}
          onClick={() => setIsMuted((prev) => !prev)}
          className="size-8 shrink-0 rounded-full text-[#2563eb] hover:bg-white/90 hover:text-[#1d4ed8] disabled:opacity-50"
        >
          {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </Button>
      </div>
    </div>
  );
}