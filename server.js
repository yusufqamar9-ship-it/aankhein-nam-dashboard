require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const path = require("path");

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const channel = {
  name: "Aankhein Nam Kahaniyan",
  timezone: "Asia/Dubai",
  schedule: ["07:00", "13:00", "19:00"],
  links: {
    youtube: "https://youtube.com/@aankheinnamkahaniyan",
    tiktok: "https://www.tiktok.com/@aankheinnamkahaniyan",
    facebook: "https://www.facebook.com/profile.php?id=61597297814739",
    instagram: "https://www.instagram.com/aankheinnamkahaniyan/"
  }
};

// Values remain null until a platform API is properly connected.
// Never display missing data as zero or fabricate live statistics.
app.get("/api/dashboard", (_req, res) => {
  res.json({
    channel,
    updatedAt: new Date().toISOString(),
    connected: {
      youtube: Boolean(process.env.YOUTUBE_API_KEY),
      tiktok: Boolean(process.env.TIKTOK_CLIENT_KEY),
      facebook: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET),
      instagram: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET)
    },
    metrics: {
      subscribers: null, followers: null, views: null, likes: null,
      viewerComments: null, bestVideo: null, videos: []
    },
    note: "Live metrics require official API access and account authorization."
  });
});

app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => console.log(`Dashboard listening on ${port}`));