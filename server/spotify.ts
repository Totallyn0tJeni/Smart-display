import type { Express, Request } from "express";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { NowPlaying } from "@shared/spotify";

// Shows what is playing on your Spotify account, using Spotify's Web API.
//
// Setup (also in the read-me page):
// 1. Make an app at https://developer.spotify.com/dashboard
// 2. Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in your .env file
// 3. Open http://127.0.0.1:5000/api/spotify/login on the device running the
//    display and sign in once. The sign-in is saved to data/spotify.json,
//    which is never committed to GitHub.

const SCOPES = "user-read-currently-playing user-read-playback-state";
const TOKEN_FILE = path.join(process.cwd(), "data", "spotify.json");
const NOW_PLAYING_CACHE_MS = 5000;

let accessToken: { value: string; expiresAt: number } | null = null;
let lastResult: { value: NowPlaying; at: number } | null = null;
const pendingStates = new Set<string>();

function clientId() {
  return process.env.SPOTIFY_CLIENT_ID || "";
}

function clientSecret() {
  return process.env.SPOTIFY_CLIENT_SECRET || "";
}

function isSetUp() {
  return Boolean(clientId() && clientSecret());
}

function redirectUri() {
  const port = process.env.PORT || "5000";
  return (
    process.env.SPOTIFY_REDIRECT_URI ||
    `http://127.0.0.1:${port}/api/spotify/callback`
  );
}

function readRefreshToken(): string | null {
  if (process.env.SPOTIFY_REFRESH_TOKEN) return process.env.SPOTIFY_REFRESH_TOKEN;
  try {
    const saved = JSON.parse(fs.readFileSync(TOKEN_FILE, "utf-8"));
    return typeof saved.refreshToken === "string" ? saved.refreshToken : null;
  } catch {
    return null;
  }
}

function saveRefreshToken(refreshToken: string) {
  fs.mkdirSync(path.dirname(TOKEN_FILE), { recursive: true });
  fs.writeFileSync(TOKEN_FILE, JSON.stringify({ refreshToken }, null, 2), {
    mode: 0o600,
  });
}

async function requestToken(body: Record<string, string>) {
  const basic = Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(body),
  });
  if (!res.ok) {
    throw new Error(`Spotify sign-in failed (${res.status})`);
  }
  return (await res.json()) as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
  };
}

async function getAccessToken(refreshToken: string): Promise<string> {
  if (accessToken && accessToken.expiresAt > Date.now() + 30_000) {
    return accessToken.value;
  }
  const token = await requestToken({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  // Spotify sometimes sends a new long-lasting token; keep it if so.
  if (token.refresh_token && !process.env.SPOTIFY_REFRESH_TOKEN) {
    saveRefreshToken(token.refresh_token);
  }
  accessToken = {
    value: token.access_token,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
  return accessToken.value;
}

async function fetchNowPlaying(): Promise<NowPlaying> {
  if (!isSetUp()) return { status: "not-set-up" };
  const refreshToken = readRefreshToken();
  if (!refreshToken) return { status: "not-connected" };

  const token = await getAccessToken(refreshToken);
  const res = await fetch(
    "https://api.spotify.com/v1/me/player/currently-playing?additional_types=episode",
    { headers: { Authorization: `Bearer ${token}` } },
  );

  // 204 means nothing is playing on any of your devices.
  if (res.status === 204) return { status: "nothing-playing" };
  if (res.status === 401) {
    accessToken = null;
    return { status: "not-connected" };
  }
  if (!res.ok) {
    return { status: "error", message: `Spotify answered ${res.status}` };
  }

  const data = await res.json();
  const item = data?.item;
  if (!item) return { status: "nothing-playing" };

  const isEpisode = item.type === "episode";
  const images: { url: string }[] = isEpisode
    ? item.images || item.show?.images || []
    : item.album?.images || [];

  return {
    status: data.is_playing ? "playing" : "paused",
    title: item.name,
    artist: isEpisode
      ? item.show?.name || "Podcast"
      : (item.artists || []).map((a: { name: string }) => a.name).join(", "),
    album: isEpisode ? item.show?.name || "" : item.album?.name || "",
    albumArt: images[0]?.url || null,
    progressMs: data.progress_ms || 0,
    durationMs: item.duration_ms || 0,
    link: item.external_urls?.spotify || null,
  };
}

function page(title: string, message: string) {
  const escape = (text: string) =>
    text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title>
<style>body{font-family:system-ui,sans-serif;background:#111;color:#eee;display:grid;place-items:center;height:100vh;margin:0;text-align:center}
a{color:#1DB954}</style></head><body><div><h1>${escape(title)}</h1><p>${escape(message)}</p>
<p><a href="/">Back to the display</a></p></div></body></html>`;
}

function isLocalRequest(req: Request) {
  const address = req.socket.remoteAddress || "";
  return ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address);
}

export function registerSpotifyRoutes(app: Express) {
  app.get("/api/spotify/now-playing", async (_req, res) => {
    if (lastResult && Date.now() - lastResult.at < NOW_PLAYING_CACHE_MS) {
      return res.json(lastResult.value);
    }
    let value: NowPlaying;
    try {
      value = await fetchNowPlaying();
    } catch (err) {
      value = { status: "error", message: (err as Error).message };
    }
    lastResult = { value, at: Date.now() };
    res.json(value);
  });

  // Step 1 of signing in: send you to Spotify's sign-in page.
  app.get("/api/spotify/login", (req, res) => {
    if (!isSetUp()) {
      return res
        .status(400)
        .send(
          page(
            "Spotify is not set up yet",
            "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to your .env file, restart the display, then try again.",
          ),
        );
    }
    // Only the device running the display can connect an account.
    if (!isLocalRequest(req)) {
      return res
        .status(403)
        .send(
          page(
            "Open this on the display itself",
            "Connect Spotify from a browser on the device that runs the display, at http://127.0.0.1:5000/api/spotify/login.",
          ),
        );
    }
    const state = randomBytes(16).toString("hex");
    pendingStates.add(state);
    setTimeout(() => pendingStates.delete(state), 10 * 60 * 1000);
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId(),
      scope: SCOPES,
      redirect_uri: redirectUri(),
      state,
    });
    res.redirect(`https://accounts.spotify.com/authorize?${params}`);
  });

  // Step 2: Spotify sends you back here, and the sign-in is saved.
  app.get("/api/spotify/callback", async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    if (!code || !pendingStates.has(state)) {
      return res
        .status(400)
        .send(page("Spotify was not connected", "The sign-in did not finish. Please try again."));
    }
    pendingStates.delete(state);
    try {
      const token = await requestToken({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri(),
      });
      if (!token.refresh_token) throw new Error("Spotify sent no lasting sign-in");
      saveRefreshToken(token.refresh_token);
      accessToken = {
        value: token.access_token,
        expiresAt: Date.now() + token.expires_in * 1000,
      };
      lastResult = null;
      res.send(page("Spotify is connected", "Your display will now show what you are playing."));
    } catch (err) {
      res
        .status(500)
        .send(page("Spotify was not connected", (err as Error).message));
    }
  });
}
