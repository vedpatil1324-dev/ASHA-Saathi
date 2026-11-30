/*
 * ASHA Saathi — microphone layer.
 *
 * Speech-to-text priority:
 *   1. Sarvam AI (/api/transcribe) when SARVAM_API_KEY is configured on the server.
 *   2. Automatic fallback to the browser's built-in Web Speech API (hi-IN, Chrome/Edge)
 *      if no Sarvam key is set, credits/auth fail, or the Sarvam API is unreachable.
 *
 * Also reads the microphone loudness to drive the live waveform and measures each
 * speaker's voice (pitch and brightness) to separate the ASHA from the family.
 *
 * window.SaathiVoice.create({ lang, onFinal(text, confidence, voice), onInterim, onUnclear, onState, onLevel })
 *   returns { start(), stop(), supported }
 */
(function (root) {
  "use strict";

  var Rec = root.SpeechRecognition || root.webkitSpeechRecognition;
  var hasRecorder = !!(root.MediaRecorder && root.navigator && root.navigator.mediaDevices && root.navigator.mediaDevices.getUserMedia);

  // Shared server config & session-level fallback flag so a missing/failing key
  // falls back immediately without failing repeatedly on every sentence.
  var sttCfgPromise = null;
  var sarvamDisabled = false;

  function getSttConfig() {
    if (!sttCfgPromise) {
      if (typeof root.fetch !== "function" || root.location && root.location.protocol === "file:") {
        sttCfgPromise = Promise.resolve({ stt: false });
      } else {
        sttCfgPromise = root.fetch("api/config")
          .then(function (r) { return r.ok ? r.json() : { stt: false }; })
          .then(function (c) {
            if (c && c.stt && hasRecorder && root.SaathiVoice) root.SaathiVoice.supported = true;
            return c || { stt: false };
          })
          .catch(function () { return { stt: false }; });
      }
    }
    return sttCfgPromise;
  }

  // Prime config early so start() knows immediately whether Sarvam is available.
  if (typeof root.fetch === "function") getSttConfig();

  function pickMime() {
    if (!root.MediaRecorder || !root.MediaRecorder.isTypeSupported) return "";
    var types = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    for (var i = 0; i < types.length; i++) {
      if (root.MediaRecorder.isTypeSupported(types[i])) return types[i];
    }
    return "";
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || "");
        var comma = s.indexOf(",");
        resolve(comma >= 0 ? s.slice(comma + 1) : s);
      };
      fr.onerror = function () { reject(new Error("failed to read audio")); };
      fr.readAsDataURL(blob);
    });
  }

  function rmsOf(buf) {
    var sum = 0;
    for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    return Math.sqrt(sum / buf.length);
  }

  function create(opts) {
    var o = opts || {};
    var rec = null;
    var wanted = false;          // the ASHA wants the mic on
    var usingSarvam = false;
    var silentTimer = null;
    var audio = null;            // { ctx, stream, analyser, raf, last }
    var frames = [];             // voice measurements since the last finished sentence

    // Sarvam utterance-recording state
    var mediaRec = null;
    var chunks = [];
    var recStartedAt = 0;
    var lastSpeechAt = 0;
    var heardSpeech = false;
    var rotating = false;
    var uploadChain = Promise.resolve();

    // Pitch by autocorrelation: the lag where the wave best matches itself.
    function pitchOf(buf, rate, rms) {
      if (rms < 0.015) return null;                 // silence
      var n = buf.length, i;
      var minLag = Math.floor(rate / 400), maxLag = Math.floor(rate / 70);
      var best = 0, bestLag = -1;
      for (var lag = minLag; lag <= maxLag; lag += 2) {
        var sum = 0;
        for (i = 0; i < n - lag; i += 2) sum += buf[i] * buf[i + lag];
        if (sum > best) { best = sum; bestLag = lag; }
      }
      return bestLag > 0 ? { f0: rate / bestLag, rms: rms } : null;
    }
    // Spectral centroid: how bright the voice sounds.
    function centroidOf(freq, rate, size) {
      var num = 0, den = 0;
      for (var i = 2; i < freq.length; i++) { var m = freq[i]; num += m * i * rate / size; den += m; }
      return den ? num / den : null;
    }
    function median(a) { if (!a.length) return null; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length / 2)]; }
    function voiceSummary(keep) {
      var f = frames.filter(function (x) { return x.f0 > 70 && x.f0 < 400; });
      if (!keep) frames = [];
      if (f.length < 3) return null;
      return { pitch: median(f.map(function (x) { return x.f0; })), bright: median(f.map(function (x) { return x.c; })), frames: f.length };
    }

    function setState(s, detail) { if (o.onState) o.onState(s, detail || ""); }

    // If nothing usable is heard for a while, tell the ASHA.
    function armSilence() {
      clearTimeout(silentTimer);
      silentTimer = setTimeout(function () { if (wanted && o.onUnclear) o.onUnclear("silence"); }, 12000);
    }

    // ---- loudness meter + optional Sarvam utterance VAD ----
    function startMeter(onStream, onPermError) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (onPermError) onPermError("Microphone access is not available in this browser.");
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!wanted) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) {
          if (onStream) onStream(stream);
          return;
        }
        var ctx = new AC();
        var src = ctx.createMediaStreamSource(stream);
        var an = ctx.createAnalyser();
        an.fftSize = 2048;
        src.connect(an);
        var data = new Uint8Array(an.frequencyBinCount);
        var wave = new Float32Array(an.fftSize);
        audio = { ctx: ctx, stream: stream, analyser: an, raf: 0, last: 0 };
        if (onStream) onStream(stream);
        var loop = function (ts) {
          if (!audio) return;
          audio.raf = requestAnimationFrame(loop);
          if (ts - audio.last < 110) return;   // ~9 updates a second is plenty
          audio.last = ts;
          an.getByteFrequencyData(data);
          an.getFloatTimeDomainData(wave);
          var rms = rmsOf(wave);
          var p = pitchOf(wave, ctx.sampleRate, rms);
          if (p) frames.push({ f0: p.f0, c: centroidOf(data, ctx.sampleRate, an.fftSize) });
          if (frames.length > 400) frames.shift();
          var bars = [];
          for (var i = 0; i < 24; i++) bars.push(data[4 + i * 6] / 255);   // speech band
          if (o.onLevel) o.onLevel(bars);
          if (usingSarvam) checkSarvamVad(rms);
        };
        audio.raf = requestAnimationFrame(loop);
      }).catch(function () {
        if (onPermError) onPermError("Microphone permission was blocked. Allow the mic in the address bar and try again.");
        /* in Web Speech mode the meter is decoration; recognition handles errors */
      });
    }

    function stopMeter() {
      if (!audio) return;
      cancelAnimationFrame(audio.raf);
      audio.stream.getTracks().forEach(function (t) { t.stop(); });
      try { audio.ctx.close(); } catch (e) { /* ignore */ }
      audio = null;
      if (o.onLevel) o.onLevel(null);
    }

    // ---- Sarvam STT (MediaRecorder chunks -> /api/transcribe) ----
    function stopMediaRec() {
      if (mediaRec && mediaRec.state !== "inactive") {
        try { mediaRec.stop(); } catch (e) { /* ignore */ }
      }
      mediaRec = null;
    }

    function fallbackToWebSpeech(reason) {
      if (!usingSarvam) return;
      usingSarvam = false;
      sarvamDisabled = true;
      rotating = false;
      heardSpeech = false;
      chunks = [];
      stopMediaRec();
      if (o.onInterim) o.onInterim("", null);
      if (typeof console !== "undefined" && console.warn) {
        console.warn("[saathi-voice] Sarvam unavailable (" + reason + "), falling back to Web Speech API");
      }
      if (!wanted) return;
      if (!Rec) {
        wanted = false;
        stopMeter();
        setState("error", "Sarvam speech service is unavailable and this browser does not support Web Speech fallback (use Chrome or Edge).");
        return;
      }
      if (!rec) rec = buildWebSpeech();
      try { rec.start(); } catch (e) { /* already starting */ }
    }

    function uploadUtterance(blob, mimeType, voiceSnap) {
      uploadChain = uploadChain.then(function () {
        if (!wanted || !usingSarvam) return;
        return blobToBase64(blob).then(function (b64) {
          return root.fetch("api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: b64, mimeType: mimeType, language: o.lang || "hi-IN" })
          });
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (!r.ok || j.fallback) {
              throw new Error(j.error || ("HTTP " + r.status));
            }
            if (!wanted || !usingSarvam) return;
            var txt = String(j.transcript || "").trim();
            if (txt) {
              armSilence();
              if (o.onInterim) o.onInterim("", null);
              if (o.onFinal) o.onFinal(txt, 0.92, voiceSnap);
            } else {
              if (o.onInterim) o.onInterim("", null);
            }
          });
        }).catch(function (err) {
          fallbackToWebSpeech(err && err.message ? err.message : "request failed");
        });
      });
    }

    function startUtteranceRec(stream) {
      if (!wanted || !usingSarvam || !stream) return;
      var mime = pickMime();
      var mr = mime ? new root.MediaRecorder(stream, { mimeType: mime }) : new root.MediaRecorder(stream);
      var localChunks = [];
      chunks = localChunks;
      heardSpeech = false;
      rotating = false;
      recStartedAt = Date.now();
      lastSpeechAt = 0;
      mr.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) localChunks.push(ev.data);
      };
      mr.onstop = function () {
        var shouldSend = rotating && heardSpeech && wanted && usingSarvam;
        var voiceSnap = shouldSend ? voiceSummary() : null;
        if (!shouldSend) frames = [];
        var type = mr.mimeType || mime || "audio/webm";
        var blob = shouldSend && localChunks.length ? new Blob(localChunks, { type: type }) : null;
        if (wanted && usingSarvam && audio && audio.stream) {
          startUtteranceRec(audio.stream);
        }
        if (blob && blob.size > 800) {
          uploadUtterance(blob, type, voiceSnap);
        } else if (o.onInterim && usingSarvam) {
          o.onInterim("", null);
        }
      };
      mediaRec = mr;
      mr.start(250);
    }

    function checkSarvamVad(rms) {
      if (!mediaRec || mediaRec.state !== "recording") return;
      var now = Date.now();
      if (rms >= 0.02) {
        heardSpeech = true;
        lastSpeechAt = now;
        if (o.onInterim) o.onInterim("Listening", voiceSummary(true));
      }
      if (heardSpeech && (now - lastSpeechAt >= 850 || now - recStartedAt >= 12000)) {
        rotating = true;
        stopMediaRec();
      } else if (!heardSpeech && now - recStartedAt >= 4500) {
        rotating = false;
        stopMediaRec();
      }
    }

    function startSarvam() {
      usingSarvam = true;
      frames = [];
      startMeter(
        function (stream) {
          if (!wanted || !usingSarvam) return;
          setState("listening");
          armSilence();
          startUtteranceRec(stream);
        },
        function (errMsg) {
          usingSarvam = false;
          wanted = false;
          setState("error", errMsg);
        }
      );
    }

    // ---- Built-in Web Speech Recognition (fallback / default without key) ----
    function buildWebSpeech() {
      var r = new Rec();
      r.lang = o.lang || "hi-IN";
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 1;
      r.onstart = function () { setState("listening"); armSilence(); };
      r.onresult = function (ev) {
        var interim = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var res = ev.results[i];
          var alt = res[0];
          if (res.isFinal) {
            armSilence();
            if (o.onFinal) o.onFinal(alt.transcript, alt.confidence, voiceSummary());
          } else {
            interim += alt.transcript;
          }
        }
        // While someone is still talking, guess who it is from the voice so far.
        if (o.onInterim) o.onInterim(interim, interim ? voiceSummary(true) : null);
      };
      r.onerror = function (ev) {
        if (ev.error === "no-speech") { if (o.onUnclear) o.onUnclear("no-speech"); return; }
        if (ev.error === "aborted") return;
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          wanted = false;
          setState("error", "Microphone permission was blocked. Allow the mic in the address bar and try again.");
          return;
        }
        if (ev.error === "network") {
          setState("error", "Speech service is unreachable. Check the internet, or use the demo conversation.");
          return;
        }
        setState("error", "Microphone error: " + ev.error);
      };
      // Chrome stops after a pause; restart quietly while the ASHA still wants it.
      r.onend = function () {
        if (wanted && !usingSarvam) { try { r.start(); } catch (e) { /* already starting */ } }
        else if (!wanted) setState("idle");
      };
      return r;
    }

    function startWebSpeech() {
      usingSarvam = false;
      if (!Rec) {
        wanted = false;
        setState("error", "Live listening needs Chrome or Edge. The demo conversation still works.");
        return;
      }
      if (!rec) rec = buildWebSpeech();
      try { rec.start(); } catch (e) { /* already running */ }
      startMeter();
    }

    return {
      supported: !!(Rec || hasRecorder),
      start: function () {
        wanted = true;
        getSttConfig().then(function (cfg) {
          if (!wanted) return;
          if (!sarvamDisabled && cfg && cfg.stt && hasRecorder) {
            startSarvam();
          } else {
            startWebSpeech();
          }
        });
      },
      stop: function () {
        wanted = false;
        usingSarvam = false;
        rotating = false;
        heardSpeech = false;
        clearTimeout(silentTimer);
        stopMediaRec();
        if (rec) { try { rec.stop(); } catch (e) { /* ignore */ } }
        stopMeter();
        setState("idle");
      }
    };
  }

  root.SaathiVoice = { create: create, supported: !!Rec };
})(window);
