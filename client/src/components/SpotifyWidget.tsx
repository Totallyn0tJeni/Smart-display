import { useEffect, useState } from "react";
import { Music, Pause } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { useNowPlaying } from "@/hooks/use-spotify";

interface SpotifyWidgetProps {
  onOpen: () => void;
}

// The small Spotify card on the home screen. It shows the song that is
// playing right now, or a short message saying what to do next.
export function SpotifyWidget({ onOpen }: SpotifyWidgetProps) {
  const { data, isError, dataUpdatedAt } = useNowPlaying();
  const [now, setNow] = useState(Date.now());

  const track =
    data && (data.status === "playing" || data.status === "paused") ? data : null;
  const isPlaying = track?.status === "playing";

  // Move the progress bar along between the 10-second checks.
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  let title = "Nothing playing";
  let subtitle = "Tap to pick some music";
  if (isError) {
    title = "Spotify";
    subtitle = "Can't reach the display's server";
  } else if (!data) {
    title = "Spotify";
    subtitle = "Checking...";
  } else if (data.status === "not-set-up" || data.status === "not-connected") {
    title = "Connect Spotify";
    subtitle = "Tap to see how";
  } else if (data.status === "error") {
    title = "Spotify";
    subtitle = "Couldn't load what's playing";
  } else if (track) {
    title = track.title;
    subtitle = track.artist;
  }

  let progress = 0;
  if (track && track.durationMs > 0) {
    const elapsed = isPlaying ? now - dataUpdatedAt : 0;
    progress = Math.min(1, (track.progressMs + Math.max(0, elapsed)) / track.durationMs);
  }

  return (
    <GlassCard
      className="p-3 pr-6 flex items-center gap-4 bg-black/40 border-white/10 rounded-2xl shadow-xl hover-elevate cursor-pointer transition-all duration-300"
      onClick={onOpen}
      data-testid="widget-spotify"
    >
      <div className="relative w-12 h-12 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center">
        {track?.albumArt ? (
          <img src={track.albumArt} alt="" className="w-full h-full object-cover" />
        ) : (
          <Music className={`w-6 h-6 ${track ? "text-[#1DB954]" : "text-white/30"}`} />
        )}
        {track?.status === "paused" && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Pause className="w-5 h-5 text-white" />
          </div>
        )}
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <span
          className={`text-sm font-bold truncate max-w-[180px] ${track ? "text-white" : "text-white/60"}`}
        >
          {title}
        </span>
        <span className="text-white/40 text-xs truncate max-w-[180px]">{subtitle}</span>
        {track && (
          <div className="mt-2 h-1 w-full max-w-[180px] rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1DB954] transition-[width] duration-1000 ease-linear"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        )}
      </div>
    </GlassCard>
  );
}
