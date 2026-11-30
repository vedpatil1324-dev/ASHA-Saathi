/*
 * ASHA Saathi — web server.
 *
 * Serves the app from /public and small API routes:
 *   GET  /api/health     → { ok: true }
 *   GET  /api/config     → { ai, provider, stt, sttProvider, ... }
 *   POST /api/extract    → AI understanding of one spoken sentence (needs OPENAI_API_KEY)
 *   POST /api/transcribe → Sarvam STT transcription of a spoken clip (needs SARVAM_API_KEY)
 *
 * No npm packages: only Node's standard library, so `docker compose up` cannot
 * fail on a dependency install. With no keys, /api/extract and /api/transcribe
 * fall back cleanly to built-in rules and browser Web Speech Recognition.
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

// Load local .env file when running directly with Node (Docker Compose injects env itself).
(function loadDotEnv() {
  try {
    const envFile = path.join(__dirname, "..", ".env");
    if (!fs.existsSync(envFile)) return;
    const lines = fs.readFileSync(envFile, "utf8").split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!(k in process.env)) process.env[k] = v;
    }
  } catch (e) { /* ignore unreadable .env */ }
})();

const ai = require("./ai");
const stt = require("./stt");

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, "..", "public");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon"
};

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type || "application/json; charset=utf-8",
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(new Error("too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const file = path.normalize(path.join(PUBLIC, urlPath));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: "forbidden" });
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, { error: "not found" });
    send(res, 200, data, TYPES[path.extname(file).toLowerCase()] || "application/octet-stream");
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/api/health") return send(res, 200, { ok: true });
    if (req.method === "GET" && req.url === "/api/config") return send(res, 200, Object.assign({}, ai.config(), stt.config()));
    if (req.method === "POST" && req.url === "/api/extract") {
      if (!ai.config().ai) return send(res, 503, { error: "key not set", found: [] });
      const body = JSON.parse(await readBody(req, 20000) || "{}");
      if (!body.text || !Array.isArray(body.items)) return send(res, 400, { error: "text and items are required" });
      const found = await ai.extract(body);
      return send(res, 200, { found });
    }
    if (req.method === "POST" && req.url === "/api/transcribe") {
      if (!stt.config().stt) return send(res, 503, { error: "sarvam key not set", fallback: true, transcript: "" });
      const body = JSON.parse(await readBody(req, 5 * 1024 * 1024) || "{}");
      if (!body.audio) return send(res, 400, { error: "audio is required", fallback: false, transcript: "" });
      try {
        const out = await stt.transcribe(body);
        return send(res, 200, out);
      } catch (e) {
        console.error("[saathi-stt]", e.message);
        return send(res, e.status || 502, { error: e.message, fallback: !!e.fallback, transcript: "" });
      }
    }
    if (req.method === "GET") return serveStatic(req, res);
    send(res, 405, { error: "method not allowed" });
  } catch (e) {
    console.error("[saathi]", e.message);
    send(res, 500, { error: "server error", found: [] });
  }
});

server.listen(PORT, () => {
  const c = ai.config();
  const s = stt.config();
  console.log(`ASHA Saathi is running on http://localhost:${PORT}`);
  console.log(c.ai ? `AI understanding: on (${c.provider})` : "AI understanding: key not set, using built-in rules (this is fine)");
  console.log(s.stt ? `Speech recognition: ${s.sttProvider} (${s.sttMode}, fallback: Web Speech API)` : "Speech recognition: Sarvam key not set, using browser Web Speech API");
});
