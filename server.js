require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const path = require("path");
const { google } = require("googleapis");

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const channel = {
  name: "Aankhein Nam Kahaniyan",
  youtubeChannelId: "UCyUgRDPnZuJUm-we1to3Eqw",
  timezone: "Asia/Dubai",
  schedule: ["07:00", "13:00", "19:00"],
  links: {
    youtube: "https://youtube.com/@aankheinnamkahaniyan",
    tiktok: "https://www.tiktok.com/@aankheinnamkahaniyan",
    facebook: "https://www.facebook.com/profile.php?id=61597297814739",
    instagram: "https://www.instagram.com/aankheinnamkahaniyan/"
  }
};

function googleOAuth() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) return null;
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI);
}

app.get("/auth/google", (req, res) => {
  const oauth = googleOAuth();
  if (!oauth) return res.status(503).send("Google OAuth is not configured on the server yet.");
  const url = oauth.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/yt-analytics.readonly"
    ]
  });
  res.redirect(url);
});

// The refresh token is shown only in the owner's browser once, then added to Render
// as YOUTUBE_REFRESH_TOKEN. It is never logged or committed to source control.
app.get("/auth/google/callback", async (req, res) => {
  const oauth = googleOAuth();
  if (!oauth) return res.status(503).send("Google OAuth is not configured on the server yet.");
  if (req.query.error) return res.status(400).send("Google authorization was cancelled or denied.");
  try {
    const { tokens } = await oauth.getToken(String(req.query.code || ""));
    if (!tokens.refresh_token) {
      return res.status(400).send("Google did not return a refresh token. Remove this app's access from your Google Account and try Connect YouTube again.");
    }
    const safeToken = String(tokens.refresh_token).replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    res.type("html").send(`<!doctype html><meta name="viewport" content="width=device-width"><title>YouTube connected</title><h2>Google authorization successful</h2><p>Copy this refresh token into the Render environment variable named <b>YOUTUBE_REFRESH_TOKEN</b>. Do not share it.</p><textarea id="t" style="width:100%;height:110px">${safeToken}</textarea><p><button onclick="navigator.clipboard.writeText(document.getElementById('t').value)">Copy token</button></p><p>After adding it in Render, redeploy the service.</p>`);
  } catch (err) {
    console.error("Google OAuth callback failed:", err.message);
    res.status(400).send("Google authorization failed. Check the OAuth client settings and redirect URI.");
  }
});

app.get("/api/dashboard", async (_req, res) => {
  const oauth = googleOAuth();
  let youtubeConnected = false;
  let youtubeStats = null;
  if (oauth && process.env.YOUTUBE_REFRESH_TOKEN) {
    try {
      oauth.setCredentials({ refresh_token: process.env.YOUTUBE_REFRESH_TOKEN });
      const yt = google.youtube({ version: "v3", auth: oauth });
      const response = await yt.channels.list({
        part: ["snippet", "statistics"],
        id: [channel.youtubeChannelId]
      });
      const item = response.data.items && response.data.items[0];
      if (item) {
        youtubeConnected = true;
        youtubeStats = {
          title: item.snippet.title,
          subscribers: item.statistics.hiddenSubscriberCount ? null : Number(item.statistics.subscriberCount || 0),
          views: Number(item.statistics.viewCount || 0),
          videos: Number(item.statistics.videoCount || 0)
        };
      }
    } catch (err) {
      console.error("YouTube stats request failed:", err.message);
    }
  }
  res.json({
    channel,
    updatedAt: new Date().toISOString(),
    connected: {
      youtube: youtubeConnected,
      tiktok: false,
      facebook: false,
      instagram: false
    },
    metrics: {
      subscribers: youtubeStats?.subscribers ?? null,
      views: youtubeStats?.views ?? null,
      likes: null,
      viewerComments: null,
      bestVideo: null,
      videos: []
    },
    youtube: youtubeStats,
    note: youtubeConnected
      ? "YouTube channel statistics are connected. Video-level analytics are being added separately."
      : "Connect YouTube using the dashboard's Google authorization link. Other platforms are not connected yet."
  });
});

app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => console.log(`Dashboard listening on ${port}`));
