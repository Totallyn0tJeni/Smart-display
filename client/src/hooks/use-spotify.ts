import { useQuery } from "@tanstack/react-query";
import type { NowPlaying } from "@shared/spotify";

export type { NowPlaying };

// Asks the server what is playing on Spotify every 10 seconds.
export function useNowPlaying() {
  return useQuery<NowPlaying>({
    queryKey: ["/api/spotify/now-playing"],
    queryFn: async () => {
      const res = await fetch("/api/spotify/now-playing");
      if (!res.ok) throw new Error("Could not reach the display's server");
      return res.json();
    },
    refetchInterval: 10_000,
    staleTime: 5_000,
  });
}

export function formatTime(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}
