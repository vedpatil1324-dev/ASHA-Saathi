/*
 * Tests for optional Sarvam AI speech-to-text and automatic fallback signals.
 * Run with: npm test
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");

function loadFreshStt() {
  delete require.cache[require.resolve("../server/stt.js")];
  return require("../server/stt.js");
}

test("stt.config reports disabled when SARVAM_API_KEY is unset", () => {
  const prev = process.env.SARVAM_API_KEY;
  delete process.env.SARVAM_API_KEY;
  try {
    const stt = loadFreshStt();
    const cfg = stt.config();
    assert.strictEqual(cfg.stt, false);
    assert.strictEqual(cfg.sttProvider, "Web Speech API");
  } finally {
    if (prev !== undefined) process.env.SARVAM_API_KEY = prev;
  }
});

test("stt.config reports Sarvam model when SARVAM_API_KEY is set", () => {
  const prevKey = process.env.SARVAM_API_KEY;
  const prevModel = process.env.SARVAM_STT_MODEL;
  process.env.SARVAM_API_KEY = "test-sarvam-key";
  process.env.SARVAM_STT_MODEL = "saaras:v4";
  try {
    const stt = loadFreshStt();
    const cfg = stt.config();
    assert.strictEqual(cfg.stt, true);
    assert.strictEqual(cfg.sttProvider, "Sarvam saaras:v4");
    assert.strictEqual(cfg.sttMode, "translit");
  } finally {
    if (prevKey === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = prevKey;
    if (prevModel === undefined) delete process.env.SARVAM_STT_MODEL; else process.env.SARVAM_STT_MODEL = prevModel;
  }
});

test("stt.transcribe signals fallback=true when key is missing", async () => {
  const prev = process.env.SARVAM_API_KEY;
  delete process.env.SARVAM_API_KEY;
  try {
    const stt = loadFreshStt();
    await assert.rejects(
      () => stt.transcribe({ audio: Buffer.from("abc").toString("base64"), mimeType: "audio/webm" }),
      (err) => err.fallback === true && err.status === 503
    );
  } finally {
    if (prev !== undefined) process.env.SARVAM_API_KEY = prev;
  }
});

test("stt.transcribe sends multipart form to Sarvam and returns transcript", async () => {
  const prev = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = "test-sarvam-key";
  try {
    const stt = loadFreshStt();
    let seenUrl = "";
    let seenHeaders = null;
    let seenBody = null;
    const mockFetch = async (url, init) => {
      seenUrl = url;
      seenHeaders = init.headers;
      seenBody = init.body;
      return {
        ok: true,
        status: 200,
        json: async () => ({ transcript: "Wajan 2.6 kilo hai", language_code: "hi-IN" })
      };
    };
    const res = await stt.transcribe(
      { audio: Buffer.from("fake-webm-bytes").toString("base64"), mimeType: "audio/webm;codecs=opus", language: "hi-IN" },
      mockFetch
    );
    assert.strictEqual(seenUrl, "https://api.sarvam.ai/speech-to-text");
    assert.strictEqual(seenHeaders["api-subscription-key"], "test-sarvam-key");
    assert.ok(seenBody instanceof FormData);
    assert.strictEqual(seenBody.get("model"), "saaras:v4");
    assert.strictEqual(seenBody.get("mode"), "translit");
    assert.strictEqual(seenBody.get("language_code"), "hi-IN");
    assert.strictEqual(res.transcript, "Wajan 2.6 kilo hai");
    assert.strictEqual(res.provider, "sarvam");
  } finally {
    if (prev === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = prev;
  }
});

test("stt.transcribe signals fallback=true on API auth/quota or network failure", async () => {
  const prev = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = "bad-key";
  try {
    const stt = loadFreshStt();
    await assert.rejects(
      () => stt.transcribe(
        { audio: Buffer.from("abc").toString("base64"), mimeType: "audio/webm" },
        async () => ({ ok: false, status: 401, text: async () => "invalid key" })
      ),
      (err) => err.fallback === true && err.status === 401
    );
    await assert.rejects(
      () => stt.transcribe(
        { audio: Buffer.from("abc").toString("base64"), mimeType: "audio/webm" },
        async () => { throw new Error("network down"); }
      ),
      (err) => err.fallback === true
    );
  } finally {
    if (prev === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = prev;
  }
});

test("extForMime maps common browser audio types", () => {
  const stt = loadFreshStt();
  assert.strictEqual(stt.extForMime("audio/webm;codecs=opus"), "webm");
  assert.strictEqual(stt.extForMime("audio/ogg;codecs=opus"), "ogg");
  assert.strictEqual(stt.extForMime("audio/mp4"), "m4a");
  assert.strictEqual(stt.extForMime("audio/wav"), "wav");
});
