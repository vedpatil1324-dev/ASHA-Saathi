/*
 * ASHA Saathi — microphone layer.
 *
 * Uses the browser's built-in speech recognition (Chrome / Edge, no API key),
 * set to Hindi (India) so Hindi, Hinglish and English all come through.
 * Also reads the microphone loudness to drive the live waveform.
 *
 * It also measures each speaker's voice (pitch and brightness) while they talk,
 * so the app can tell the ASHA's voice from the family's and draw a two-sided
 * conversation. Browsers do not tell speakers apart on their own.
 *
 * window.SaathiVoice.create({ lang, onFinal(text, confidence, voice), onInterim, onUnclear, onState, onLevel })
 *   returns { start(), stop(), supported }
 */
(function (root) {
  "use strict";

  var Rec = root.SpeechRecognition || root.webkitSpeechRecognition;

  function create(opts) {
    var o = opts || {};
    var rec = null;
    var wanted = false;          // the ASHA wants the mic on
    var silentTimer = null;
    var audio = null;            // { ctx, stream, analyser, raf }
    var frames = [];             // voice measurements since the last finished sentence

    // Pitch by autocorrelation: the lag where the wave best matches itself.
    function pitchOf(buf, rate) {
      var n = buf.length, rms = 0, i;
      for (i = 0; i < n; i++) rms += buf[i] * buf[i];
      rms = Math.sqrt(rms / n);
      if (rms < 0.015) return null;                 // silence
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

    // ---- loudness meter for the waveform ----
    function startMeter() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        var ctx = new AC();
        var src = ctx.createMediaStreamSource(stream);
        var an = ctx.createAnalyser();
        an.fftSize = 2048;
        src.connect(an);
        var data = new Uint8Array(an.frequencyBinCount);
        var wave = new Float32Array(an.fftSize);
        audio = { ctx: ctx, stream: stream, analyser: an, raf: 0, last: 0 };
        var loop = function (ts) {
          if (!audio) return;
          audio.raf = requestAnimationFrame(loop);
          if (ts - audio.last < 110) return;   // ~9 updates a second is plenty
          audio.last = ts;
          an.getByteFrequencyData(data);
          an.getFloatTimeDomainData(wave);
          var p = pitchOf(wave, ctx.sampleRate);
          if (p) frames.push({ f0: p.f0, c: centroidOf(data, ctx.sampleRate, an.fftSize) });
          if (frames.length > 400) frames.shift();
          var bars = [];
          for (var i = 0; i < 24; i++) bars.push(data[4 + i * 6] / 255);   // speech band
          if (o.onLevel) o.onLevel(bars);
        };
        audio.raf = requestAnimationFrame(loop);
      }).catch(function () { /* the meter is decoration; recognition still works */ });
    }
    function stopMeter() {
      if (!audio) return;
      cancelAnimationFrame(audio.raf);
      audio.stream.getTracks().forEach(function (t) { t.stop(); });
      try { audio.ctx.close(); } catch (e) { /* ignore */ }
      audio = null;
      if (o.onLevel) o.onLevel(null);
    }

    // If nothing usable is heard for a while, tell the ASHA.
    function armSilence() {
      clearTimeout(silentTimer);
      silentTimer = setTimeout(function () { if (wanted && o.onUnclear) o.onUnclear("silence"); }, 12000);
    }

    function build() {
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
        if (wanted) { try { r.start(); } catch (e) { /* already starting */ } }
        else setState("idle");
      };
      return r;
    }

    return {
      supported: !!Rec,
      start: function () {
        if (!Rec) { setState("error", "Live listening needs Chrome or Edge. The demo conversation still works."); return; }
        wanted = true;
        if (!rec) rec = build();
        try { rec.start(); } catch (e) { /* already running */ }
        startMeter();
      },
      stop: function () {
        wanted = false;
        clearTimeout(silentTimer);
        if (rec) { try { rec.stop(); } catch (e) { /* ignore */ } }
        stopMeter();
        setState("idle");
      }
    };
  }

  root.SaathiVoice = { create: create, supported: !!Rec };
})(window);
