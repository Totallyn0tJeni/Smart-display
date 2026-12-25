// What the server tells the display about Spotify.
export type NowPlaying =
  | { status: "not-set-up" }
  | { status: "not-connected" }
  | { status: "nothing-playing" }
  | { status: "error"; message: string }
  | {
      status: "playing" | "paused";
      title: string;
      artist: string;
      album: string;
      albumArt: string | null;
      progressMs: number;
      durationMs: number;
      link: string | null;
    };
