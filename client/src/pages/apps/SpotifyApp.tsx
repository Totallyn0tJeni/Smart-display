import { GlassCard } from "@/components/GlassCard";
import { Music, ExternalLink, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNowPlaying, formatTime } from "@/hooks/use-spotify";

interface SpotifyAppProps {
  onClose: () => void;
}

export function SpotifyApp({ onClose }: SpotifyAppProps) {
  const { data } = useNowPlaying();
  const track =
    data && (data.status === "playing" || data.status === "paused") ? data : null;
  const needsSetUp = data?.status === "not-set-up";
  const needsConnect = data?.status === "not-connected";

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-8 gap-8 text-center overflow-y-auto">
      {track ? (
        <GlassCard className="p-6 bg-black/40 border-white/10 rounded-3xl w-full max-w-2xl flex items-center gap-6 text-left">
          <div className="w-32 h-32 shrink-0 rounded-2xl overflow-hidden border border-white/10 bg-white/5 flex items-center justify-center">
            {track.albumArt ? (
              <img src={track.albumArt} alt="" className="w-full h-full object-cover" />
            ) : (
              <Music className="w-12 h-12 text-white/40" />
            )}
          </div>
          <div className="flex flex-col gap-1 min-w-0 flex-1">
            <span className="text-xs uppercase tracking-widest font-bold text-[#1DB954]">
              {track.status === "playing" ? "Now playing" : "Paused"}
            </span>
            <span className="text-2xl font-bold text-white truncate">{track.title}</span>
            <span className="text-white/60 truncate">{track.artist}</span>
            {track.album && track.album !== track.artist && (
              <span className="text-white/40 text-sm truncate">{track.album}</span>
            )}
            <span className="text-white/40 text-xs mt-2">
              {formatTime(track.progressMs)} / {formatTime(track.durationMs)}
            </span>
          </div>
        </GlassCard>
      ) : (
        <>
          <div className="w-24 h-24 rounded-full flex items-center justify-center bg-gradient-to-br from-green-500 to-emerald-600 shadow-2xl border border-white/20">
            <Music className="w-12 h-12 text-white" />
          </div>

          <div className="space-y-4 max-w-md">
            <h2 className="text-4xl font-bold text-white">Spotify</h2>
            <p className="text-white/60 leading-relaxed">
              {needsSetUp
                ? "Add your Spotify app's client identifier and secret to the .env file, then restart the display. The read-me page has the steps."
                : needsConnect
                  ? "Connect your Spotify account once, from a browser on this device, to see what's playing."
                  : data?.status === "nothing-playing"
                    ? "Nothing is playing on your Spotify account right now. Start a song on any device and it shows up here."
                    : "Open Spotify to play music on this display."}
            </p>
          </div>
        </>
      )}

      <div className="flex flex-col gap-4 w-full max-w-xs">
        {needsConnect && (
          <Button
            size="lg"
            className="bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold rounded-2xl h-14 w-full"
            onClick={() => (window.location.href = "/api/spotify/login")}
          >
            <Link2 className="w-5 h-5 mr-2" /> Connect Spotify
          </Button>
        )}
        <Button
          size="lg"
          variant={needsConnect ? "outline" : "default"}
          className={
            needsConnect
              ? "border-white/20 bg-white/5 text-white hover:bg-white/10 font-bold rounded-2xl h-14 w-full"
              : "bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold rounded-2xl h-14 w-full"
          }
          onClick={() => window.open(track?.link || "https://open.spotify.com", "_blank")}
        >
          <ExternalLink className="w-5 h-5 mr-2" /> Open Spotify Player
        </Button>
      </div>

      <GlassCard className="p-6 bg-black/40 border-white/10 rounded-3xl w-full max-w-2xl overflow-hidden">
        <p className="text-xs text-white/40 uppercase tracking-widest font-bold mb-4">Playlist Preview</p>
        <iframe
          src="https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator&theme=0"
          width="100%"
          height="352"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="rounded-xl opacity-90 hover:opacity-100 transition-opacity"
        />
        <p className="text-[10px] text-white/30 mt-4 text-center">
          Note: For full playback control and your personal library, please use the button above.
        </p>
      </GlassCard>
    </div>
  );
}
