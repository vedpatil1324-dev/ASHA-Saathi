/*
 * ASHA Saathi — optional Sarvam AI speech-to-text.
 *
 * Used only when SARVAM_API_KEY is set. Sends short recorded speech segments to
 * Sarvam's Saaras REST API (Hindi / Hinglish code-mixed). If the key is missing,
 * invalid, out of credits, or unreachable, the server signals `fallback: true`
 * so the browser seamlessly switches back to built-in Web Speech Recognition.
 */
"use strict";

function getEnv() {
  return {
    key: (process.env.SARVAM_API_KEY || "").trim(),
    model: (process.env.SARVAM_STT_MODEL || "saaras:v4").trim(),
    mode: (process.env.SARVAM_STT_MODE || "translit").trim(),
    url: (process.env.SARVAM_STT_URL || "https://api.sarvam.ai/speech-to-text").trim()
  };
}

function config() {
  const e = getEnv();
  return {
    stt: !!e.key,
    sttProvider: e.key ? "Sarvam " + e.model : "Web Speech API",
    sttModel: e.model,
    sttMode: e.mode
  };
}

function extForMime(mimeType) {
  const m = String(mimeType || "").toLowerCase();
  if (m.includes("wav")) return "wav";
  if (m.includes("ogg")) return "ogg";
  if (m.includes("mp4") || m.includes("m4a")) return "m4a";
  if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
  return "webm";
}

async function transcribe(opts, fetchImpl) {
  const e = getEnv();
  if (!e.key) {
    const err = new Error("Sarvam API key not set");
    err.status = 503;
    err.fallback = true;
    throw err;
  }

  const audioBuf = Buffer.isBuffer(opts.audio) ? opts.audio : Buffer.from(String(opts.audio || ""), "base64");
  if (!audioBuf.length) {
    const err = new Error("audio is required");
    err.status = 400;
    err.fallback = false;
    throw err;
  }

  const mime = String(opts.mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
  const ext = extForMime(mime);
  const form = new FormData();
  form.append("file", new Blob([audioBuf], { type: mime }), `speech.${ext}`);
  form.append("model", e.model);
  form.append("language_code", String(opts.language || "hi-IN"));
  if (e.mode) form.append("mode", e.mode);

  const doFetch = fetchImpl || fetch;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await doFetch(e.url, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "api-subscription-key": e.key },
      body: form
    });
    if (!r.ok) {
      const detail = await r.text().catch(() => "");
      const err = new Error(`Sarvam STT answered ${r.status}${detail ? ": " + detail.slice(0, 140) : ""}`);
      err.status = r.status;
      err.fallback = true;
      throw err;
    }
    const j = await r.json();
    return {
      transcript: String(j.transcript || "").trim(),
      language_code: j.language_code || opts.language || "hi-IN",
      provider: "sarvam"
    };
  } catch (err) {
    if (err.fallback === undefined) err.fallback = true;
    if (!err.status) err.status = 502;
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { config, transcribe, extForMime };
