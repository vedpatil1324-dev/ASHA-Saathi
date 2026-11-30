/*
 * ASHA Saathi — app logic (final design, "Final-Final-Version" in Figma).
 *
 * One App object holds all state. renderVals() turns state into the values the
 * template shows. Every conversation screen has a Live / Demo switch:
 *   - Demo: a scripted Hinglish conversation plays line by line (always works).
 *   - Live: the phone really listens (browser speech recognition, hi-IN). The
 *           rules in extract.js fill the visit checklist and household.js builds
 *           the family profile. With an AI key on the server its answers are
 *           merged in too; without a key nothing breaks.
 */
(function () {
  "use strict";

  var X = window.SaathiExtract;
  var V = window.SaathiVoice;
  var HH = window.SaathiHousehold;

  function freshMic() {
    return { lines: [], cap: {}, seq: [], asked: {}, interim: "", interimMe: false, status: "idle", err: "", unclear: false, t0: 0, voices: { asha: null, fam: null } };
  }
  function freshNH() {
    return { lines: [], interim: "", interimMe: false, status: "idle", err: "", t0: 0, voices: { asha: null, fam: null } };
  }

  function App() {
    this.state = Object.assign({}, INIT, {
      screen: "splash", mode: "demo",
      checked: {}, done: [], chat: INIT.chat.slice(),
      today: TODAY.slice(), doneHH: [], hhExtra: [], cur: "meena", here: "",
      day: 1, q: "", hq: "", sort: "recent",
      msel: {}, mforms: {}, formSheet: -1,
      nhStep: 0, nhMic: freshNH(), created: null, verified: null,
      mic: freshMic(), level: null,
      ai: { available: false, provider: "" },
      edits: {}, editing: "", kb: null, pedits: {}, navTo: "", navN: 0, dirOpen: false, dirN: 0, askListening: false, catOpen: "", earnTab: "today", speaking: -1
    });
    this.onChange = function () {};
    this.voice = null; this.nhVoice = null; this.askVoice = null;
    // A laptop keyboard types into the on-screen keyboard too.
    var self = this;
    if (typeof document !== "undefined") document.addEventListener("keydown", function (ev) {
      if (!self.state.kb || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === "Enter") { ev.preventDefault(); self.kbDone(); }
      else if (ev.key === "Escape") { ev.preventDefault(); self.setState({ kb: null, editing: "" }); }
      else if (ev.key === "Backspace") { ev.preventDefault(); self.kbType("⌫"); }
      else if (ev.key.length === 1) { ev.preventDefault(); var kb = self.state.kb; self.state.kb = Object.assign({}, kb, { caps: false }); self.kbType(ev.key); }
    });
  }

  /* ---------------- who is speaking? ----------------
   * Browsers give text but not speakers, so Saathi keeps a small voice profile
   * (median pitch and brightness) for the ASHA and for the family. The first
   * sentence teaches the ASHA's voice; after that each sentence goes to the
   * closer profile, and questions lean towards the ASHA. One tap fixes a wrong guess.
   */
  var QUESTION = /\?|\b(kya|kaise|kitna|kitni|kitne|kab|kaun|kyun|kahan|kahaan|batao|bataiye|dikhaiye|dikhao|hai na|ho na)\b|क्या|कैसे|कितना|कितनी|कितने|कब|कौन|क्यों|कहाँ|बताइए|बताओ|दिखाइए/i;
  function isQuestion(t) { return QUESTION.test(String(t || "")); }
  function voiceDist(a, b) {
    var d = Math.abs(Math.log(a.pitch / b.pitch)) / 0.18;
    if (a.bright && b.bright) d += Math.abs(a.bright - b.bright) / (0.35 * b.bright);
    return d;
  }
  function blend(prof, v) {
    if (!prof) return { pitch: v.pitch, bright: v.bright, n: 1 };
    var w = Math.min(prof.n, 6);
    return { pitch: (prof.pitch * w + v.pitch) / (w + 1), bright: prof.bright && v.bright ? (prof.bright * w + v.bright) / (w + 1) : (prof.bright || v.bright), n: prof.n + 1 };
  }
  function whoSpoke(voices, v, text) {
    var q = isQuestion(text);
    if (!v) return q;
    if (!voices.asha) return true;
    var dA = voiceDist(v, voices.asha) - (q ? 0.4 : 0);
    if (!voices.fam) return dA < 1.0;
    var dF = voiceDist(v, voices.fam) + (q ? 0.4 : 0);
    return dA <= dF;
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function clock(secs) { return pad(Math.floor(secs / 60)) + ":" + pad(secs % 60); }
  function initialsOf(name) { var p = name.replace(/ ji$/, "").split(" "); return (p[0].charAt(0) + (p[1] ? p[1].charAt(0) : p[0].charAt(1))).toUpperCase(); }

  App.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state, typeof patch === "function" ? patch(this.state) : patch);
    this.onChange();
  };

  App.prototype.start = function () {
    var self = this;
    this._timer = setInterval(function () { self.tick(); }, 260);
    // 3-second splash, then Home.
    setTimeout(function () { if (self.state.screen === "splash") self.setState({ screen: "home" }); }, 3000);
    fetch("api/config").then(function (r) { return r.json(); }).then(function (c) {
      self.setState({ ai: { available: !!c.ai, provider: c.provider || "" } });
    }).catch(function () { /* opened without the server: rules only */ });
  };

  /* Shortest walk between two map points along the village lanes (Dijkstra on MAP_EDGES). */
  function mapPath(from, to) {
    var nodes = MAP_NODES, adj = {};
    Object.keys(nodes).forEach(function (k) { adj[k] = []; });
    var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    MAP_EDGES.forEach(function (e) { var a = e[0], b = e[1], w = dist(nodes[a], nodes[b]); adj[a].push([b, w]); adj[b].push([a, w]); });
    var d = {}, prev = {}, done = {};
    Object.keys(nodes).forEach(function (k) { d[k] = Infinity; });
    d[from.node] = 0;
    for (;;) {
      var u = null; Object.keys(d).forEach(function (k) { if (!done[k] && (u === null || d[k] < d[u])) u = k; });
      if (u === null || d[u] === Infinity || u === to.node) break;
      done[u] = true;
      adj[u].forEach(function (nb) { if (d[u] + nb[1] < d[nb[0]]) { d[nb[0]] = d[u] + nb[1]; prev[nb[0]] = u; } });
    }
    var chain = [to.node]; while (chain[0] !== from.node && prev[chain[0]]) chain.unshift(prev[chain[0]]);
    var pts = [[from.x, from.y]].concat(chain.map(function (k) { return nodes[k]; })).concat([[to.x, to.y]]);
    pts = pts.filter(function (p, i) { return i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]; });
    var len = 0; for (var i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
    return { len: len, d: "M" + pts.map(function (p) { return p[0] + " " + p[1]; }).join(" L") };
  }

  function reduceMotion() { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

  /* ---------- on-screen phone keyboard (edit buttons) ---------- */
  var KB_ROWS = { abc: ["qwertyuiop", "asdfghjkl", "⇧zxcvbnm⌫"], num: ["1234567890", "-/:;()₹&@\"", "=.,?!'°%⌫"] };
  App.prototype.openKb = function (o) {
    this.setState({ editing: o.key, kb: { kind: o.kind, key: o.key, label: o.label, text: o.text || "", orig: o.text || "", caps: false, nums: false } });
    setTimeout(function () { var el = document.querySelector("[data-typing]"); if (el && el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 80);
  };
  App.prototype.kbType = function (ch) {
    var kb = this.state.kb; if (!kb) return;
    var n = Object.assign({}, kb);
    if (ch === "⌫") n.text = kb.text.slice(0, -1);
    else if (ch === "⇧") n.caps = !kb.caps;
    else { n.text = kb.text + (kb.caps ? ch.toUpperCase() : ch); n.caps = false; }
    this.setState({ kb: n });
  };
  App.prototype.kbDone = function () {
    var kb = this.state.kb; if (!kb) return;
    var t = kb.text.trim(), patch = { kb: null, editing: "" };
    if (t && t !== kb.orig) {
      if (kb.kind === "prof") { var p = Object.assign({}, this.state.pedits); p[kb.key] = t; patch.pedits = p; }
      else { var e = Object.assign({}, this.state.edits); e[kb.key] = t; patch.edits = e; }
    }
    this.setState(patch);
  };
  App.prototype.kbView = function () {
    var self = this, kb = this.state.kb;
    if (!kb) return { open: false };
    var rows = KB_ROWS[kb.nums ? "num" : "abc"].map(function (r, ri) {
      return { pad: ri === 1 && !kb.nums ? "0 18px" : "0", keys: r.split("").map(function (c) {
        var special = c === "⇧" || c === "⌫";
        return { t: c === "⇧" ? "" : (c === "⌫" ? "" : (kb.caps ? c.toUpperCase() : c)), shift: c === "⇧", back: c === "⌫", plain: !special,
          w: special ? "48px" : "auto", grow: special ? "0" : "1", bg: special ? (c === "⇧" && kb.caps ? "#C9D3EE" : "#D5D9E3") : "#FFFFFF",
          press: function () { self.kbType(c); } };
      }) };
    });
    return { open: true, label: kb.label, rows: rows, modeT: kb.nums ? "ABC" : "?123",
      mode: function () { self.setState({ kb: Object.assign({}, kb, { nums: !kb.nums }) }); },
      comma: function () { self.kbType(","); }, space: function () { self.kbType(" "); }, dot: function () { self.kbType("."); },
      done: function () { self.kbDone(); }, cancel: function () { self.setState({ kb: null, editing: "" }); },
      restore: function () { self.setState({ kb: Object.assign({}, kb, { text: kb.orig }) }); }, orig: kb.orig, hasOrig: !!kb.orig };
  };

  App.prototype.hh = function (id) {
    var all = HOUSEHOLDS.concat(this.state.hhExtra);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return HOUSEHOLDS[0];
  };

  /* ---------------- demo conversations ---------------- */

  App.prototype.script = function (vi) {
    var v = VISITS[vi];
    if (v.demo) return v.demo;
    var out = v.lines.map(function (l) { return Object.assign({}, l, { who: l.me ? "Sunita" : "Family" }); });
    var order = [];
    v.sections.forEach(function (sec) { sec[1].forEach(function (id) { order.push(id); }); });
    order.forEach(function (id) {
      var it = v.items[id];
      if (it.s === "missing" && it.fq) {
        out.push({ who: "Sunita", me: true, text: it.fq, caps: [], asks: [id] });
        out.push({ who: "Family", text: it.fa, caps: [id] });
      }
    });
    return out;
  };

  App.prototype.tick = function () {
    var s = this.state;
    if (s.screen === "newhouse") {
      if (s.mode === "demo") {
        this._nhT = (this._nhT || 0) + 1;
        if (this._nhT >= 8 && s.nhStep < NH_DEMO.length) { this._nhT = 0; this.setState({ nhStep: s.nhStep + 1 }); }
        else if (s.nhStep < NH_DEMO.length) this.onChange();
      } else if (s.nhMic.status === "listening") this.onChange();
      return;
    }
    if (s.screen === "ask" && s.askListening) { this.onChange(); return; }
    if (s.screen === "live" && s.mode === "mic") { if (s.mic.status === "listening") this.onChange(); return; }
    if (s.screen !== "live" || !s.playing) return;
    var sc = this.script(s.vi);
    if (s.li >= sc.length) return;
    var words = sc[s.li].text.split(" ");
    if (s.w < words.length) this.setState({ w: Math.min(words.length, s.w + 2) });
    else if (s.gap < 2) this.setState({ gap: s.gap + 1 });
    else this.setState({ li: s.li + 1, w: 0, gap: 0 });
  };

  /* ---------------- Live microphone: visit ---------------- */

  App.prototype.micStart = function () {
    var self = this;
    if (!this.voice) {
      this.voice = V.create({
        lang: "hi-IN",
        onState: function (st, detail) { self.setState(function (s) { return { mic: Object.assign({}, s.mic, { status: st, err: detail }) }; }); },
        onInterim: function (t, voice) { self.setState(function (s) { return { mic: Object.assign({}, s.mic, { interim: t, interimMe: t ? whoSpoke(s.mic.voices, voice, t) : false, unclear: t ? false : s.mic.unclear }) }; }); },
        onUnclear: function () { self.heardUnclear(); },
        onFinal: function (text, conf, voice) { self.heardLine(text, conf, voice); },
        onLevel: function (bars) { self.state.level = bars; }
      });
    }
    var m = Object.assign({}, this.state.mic, { status: "starting", err: "" });
    if (!m.t0) m.t0 = Date.now();
    this.setState({ mic: m });
    this.voice.start();
  };
  App.prototype.micStop = function () { if (this.voice) this.voice.stop(); this.state.level = null; };

  App.prototype.heardUnclear = function () {
    this.setState(function (s) {
      var lines = s.mic.lines.concat([{ who: "Unclear", text: "… [shor / too quiet] …", caps: [], noisy: true }]);
      return { mic: Object.assign({}, s.mic, { lines: lines, unclear: true, interim: "" }) };
    });
  };

  App.prototype.heardLine = function (text, conf, voice) {
    var self = this;
    var v = VISITS[this.state.vi];
    var res = X.extract(v.id, text, conf);
    if (res.unclear) { this.heardUnclear(); return; }
    var me = whoSpoke(this.state.mic.voices, voice, text);
    var found, topics = itemTopics(v.id, text), asked = [];
    if (me) {
      asked = topics;
      found = !isQuestion(text) && /\d/.test(text) ? res.found : [];
      this._lastAsk = { text: text, topics: topics };
    } else {
      found = res.found;
      var la = this._lastAsk;
      if (la && la.topics.length) {
        var inCtx = X.extract(v.id, la.text + " " + text, conf).found.filter(function (f) { return la.topics.indexOf(f.id) >= 0; })
          .map(function (f) { return Object.assign({}, f, { quote: text }); });
        var ctxIds = inCtx.map(function (f) { return f.id; });
        found = inCtx.concat(found.filter(function (f) { return ctxIds.indexOf(f.id) < 0 && !(f.id === "temp" && ctxIds.indexOf("mtemp") >= 0); }));
        var cap = this.state.mic.cap;
        if (!found.length && text.trim().length > 2) {
          var open = la.topics.filter(function (id) { return !cap[id]; });
          if (open.length) found = [{ id: open[0], value: text.trim().slice(0, 48), quote: text, check: true, tone: "ok" }];
        }
      }
    }
    this.mergeFound(text, found, false, { me: me, voice: voice, asked: asked });
    if (me || !this.state.ai.available) return;
    var items = [];
    v.sections.forEach(function (sec) { sec[1].forEach(function (id) { items.push({ id: id, label: v.items[id].k, ask: v.items[id].ask }); }); });
    fetch("api/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visit: v.typeLabel, text: text, items: items }) })
      .then(function (r) { return r.ok ? r.json() : { found: [] }; })
      .then(function (j) { if (j.found && j.found.length) self.mergeFound(text, j.found, true); })
      .catch(function () { /* rules already filled what they could */ });
  };

  App.prototype.mergeFound = function (text, found, fromAI, sp) {
    this.setState(function (s) {
      var voices = s.mic.voices;
      if (sp && sp.voice) voices = sp.me ? { asha: blend(voices.asha, sp.voice), fam: voices.fam } : { asha: voices.asha, fam: blend(voices.fam, sp.voice) };
      var cap = Object.assign({}, s.mic.cap), seq = s.mic.seq.slice(), askedMap = Object.assign({}, s.mic.asked);
      (sp && sp.asked || []).forEach(function (id) { if (!askedMap[id]) askedMap[id] = Date.now(); });
      var lines = s.mic.lines.slice(), caps = [];
      found.forEach(function (f) {
        if (!f || !f.id) return;
        cap[f.id] = { v: f.value, q: f.quote || text, check: !!f.check, tone: f.tone || "ok" };
        if (seq.indexOf(f.id) < 0) seq.push(f.id);
        caps.push(f.id);
      });
      if (fromAI) {
        for (var i = lines.length - 1; i >= 0; i--) if (lines[i].text === text) { lines[i] = Object.assign({}, lines[i], { caps: uniq(lines[i].caps.concat(caps)) }); break; }
      } else {
        lines.push({ who: sp && sp.me ? "Sunita" : "Family", me: !!(sp && sp.me), text: text, caps: caps, asks: (sp && sp.asked) || [], voice: sp && sp.voice });
      }
      return { mic: Object.assign({}, s.mic, { lines: lines, cap: cap, seq: seq, asked: askedMap, interim: "", interimMe: false, unclear: false, voices: voices }) };
    });
  };

  App.prototype.flipSpeaker = function (i) {
    this.setState(function (s) {
      var lines = s.mic.lines.slice(); var l = lines[i]; if (!l || l.noisy) return {};
      lines[i] = Object.assign({}, l, { me: !l.me, who: l.me ? "Family" : "Sunita" });
      var voices = { asha: null, fam: null };
      lines.forEach(function (x) { if (x.voice) { if (x.me) voices.asha = blend(voices.asha, x.voice); else voices.fam = blend(voices.fam, x.voice); } });
      return { mic: Object.assign({}, s.mic, { lines: lines, voices: voices }) };
    });
  };

  /* ---------------- Live microphone: new household ---------------- */

  App.prototype.nhStart = function () {
    var self = this;
    if (!this.nhVoice) {
      this.nhVoice = V.create({
        lang: "hi-IN",
        onState: function (st, detail) { self.setState(function (s) { return { nhMic: Object.assign({}, s.nhMic, { status: st, err: detail }) }; }); },
        onInterim: function (t, voice) { self.setState(function (s) { return { nhMic: Object.assign({}, s.nhMic, { interim: t, interimMe: t ? whoSpoke(s.nhMic.voices, voice, t) : false }) }; }); },
        onUnclear: function () { /* silence is fine while the family thinks */ },
        onFinal: function (text, conf, voice) {
          self.setState(function (s) {
            var m = s.nhMic; var me = whoSpoke(m.voices, voice, text);
            var voices = voice ? (me ? { asha: blend(m.voices.asha, voice), fam: m.voices.fam } : { asha: m.voices.asha, fam: blend(m.voices.fam, voice) }) : m.voices;
            return { nhMic: Object.assign({}, m, { lines: m.lines.concat([{ me: me, text: text, voice: voice }]), interim: "", interimMe: false, voices: voices }) };
          });
        },
        onLevel: function (bars) { self.state.level = bars; }
      });
    }
    var m = Object.assign({}, this.state.nhMic, { status: "starting", err: "" });
    if (!m.t0) m.t0 = Date.now();
    this.setState({ nhMic: m });
    this.nhVoice.start();
  };
  App.prototype.nhStop = function () { if (this.nhVoice) this.nhVoice.stop(); this.state.level = null; };
  App.prototype.nhFlip = function (i) {
    this.setState(function (s) {
      var lines = s.nhMic.lines.slice(); var l = lines[i]; if (!l) return {};
      lines[i] = Object.assign({}, l, { me: !l.me });
      return { nhMic: Object.assign({}, s.nhMic, { lines: lines }) };
    });
  };

  /* ---------------- Ask Saathi ---------------- */

  function answerFor(text) {
    var qi = X.matchQuestion(text);
    if (qi >= 0) return { a: CHAT_QA[qi][1], src: "From: " + CHAT_QA[qi][2] };
    return { a: "I could not find this in the government guidelines, so I have sent your question to ANM Kavita. She usually replies the same day.", src: "Forwarded to ANM Kavita" };
  }
  App.prototype.askText = function (text) {
    this.setState({ chat: this.state.chat.concat([{ q: text, ans: answerFor(text) }]) });
  };
  App.prototype.askByMic = function () {
    var self = this;
    if (this.askVoice) { this.askVoice.stop(); this.askVoice = null; this.setState({ askListening: false }); return; }
    if (!V.supported) { this.setState({ askNote: "Voice needs Chrome or Edge. Type your question instead." }); return; }
    this.askVoice = V.create({
      lang: "hi-IN",
      onFinal: function (text) { if (self.askVoice) { self.askVoice.stop(); self.askVoice = null; } self.setState({ askListening: false }); self.askText(text); },
      onUnclear: function () { if (self.askVoice) { self.askVoice.stop(); self.askVoice = null; } self.setState({ askListening: false, askNote: "Didn't catch that, please try again" }); },
      onState: function (st, d) { if (st === "error") self.setState({ askListening: false, askNote: d }); },
      onLevel: function (bars) { self.state.level = bars; }
    });
    this.setState({ askListening: true, askNote: "" });
    this.askVoice.start();
  };
  App.prototype.speak = function (i, text) {
    var syn = window.speechSynthesis;
    if (!syn) return;
    var self = this;
    syn.cancel();
    if (this.state.speaking === i) { this.setState({ speaking: -1 }); return; }
    var u = new SpeechSynthesisUtterance(text);
    u.lang = /[ऀ-ॿ]/.test(text) ? "hi-IN" : "en-IN";
    u.onend = function () { self.setState({ speaking: -1 }); };
    this.setState({ speaking: i });
    syn.speak(u);
  };

  /* ---------------- view values ---------------- */

  App.prototype.renderVals = function () {
    var self = this;
    var s = this.state;
    var v = VISITS[s.vi];
    var mic = s.mode === "mic";
    var noop = function () {};
    var stopAll = function () { self.micStop(); self.nhStop(); if (self.askVoice) { self.askVoice.stop(); self.askVoice = null; } };
    var go = function (id, extra) { stopAll(); self.setState(Object.assign({ screen: id, askListening: false, prev: s.screen === id ? s.prev : s.screen }, extra || {})); };
    var goBack = function (fallback) { return function () { var p = s.prev && s.prev !== s.screen && s.prev !== "splash" ? s.prev : fallback; go(p); }; };
    var openHH = function (id) {
      var h = self.hh(id);
      var vt = VISITS[h.vi];
      go("brief", { cur: id, vi: h.vi, li: 0, w: 0, gap: 0, playing: true, checked: {}, mic: freshMic(), msel: {}, mforms: {}, formSheet: -1, edits: {}, editing: "", kb: null, dirOpen: false });
    };
    var setMode = function (m) {
      if (m === s.mode) return;
      stopAll();
      self._nhT = 0;
      self.setState({ mode: m, mic: freshMic(), nhMic: freshNH(), nhStep: 0, li: 0, w: 0, gap: 0, playing: true });
      if (m === "mic" && s.screen === "newhouse") setTimeout(function () { self.nhStart(); }, 0);
    };
    var modeSw = { live: mic, demo: !mic, toLive: function () { setMode("mic"); }, toDemo: function () { setMode("demo"); },
      liveBg: mic ? "#3B6BE0" : "transparent", liveFg: mic ? "#FFFFFF" : "#1B1F3B", demoBg: mic ? "transparent" : "#3B6BE0", demoFg: mic ? "#1B1F3B" : "#FFFFFF" };
    var lvl = s.level;
    var waveOf = function (active, seed) {
      return WAVE.map(function (h, k) {
        var hh;
        if (!active) hh = 4;
        else if (lvl) hh = Math.max(4, Math.round(4 + (lvl[k] || 0) * 22));
        else hh = Math.max(4, Math.round(h * (0.35 + 0.65 * (((k * 7 + seed * 5) % 10) / 10))));
        return { h: hh, c: k % 4 === 0 ? "#FFD1CE" : "#9DB5F5" };
      });
    };

    /* ---------- households and today's list ---------- */
    var allHH = HOUSEHOLDS.concat(s.hhExtra);
    var isDoneHH = function (id) { return s.doneHH.indexOf(id) >= 0; };
    var pendingToday = s.today.filter(function (id) { return !isDoneHH(id); });
    var rowOf = function (id) { var h = self.hh(id); return { name: h.name, sub: h.sub, open: function () { openHH(id); } }; };
    var doneToday = s.doneHH.map(function (id, j) { var h = self.hh(id); return { name: h.name, what: VISITS[h.vi].typeLabel, time: ["11:02 AM", "12:15 PM", "1:30 PM", "2:40 PM", "3:55 PM"][j] || "Today" }; });

    /* ---------- Home ---------- */
    var doneT = s.doneHH.filter(function (id) { return s.today.indexOf(id) >= 0; }).length;
    var doneN = 3 + doneT; // this week: three were done yesterday
    var wk = s.homeTab === "week";
    var round = {
      label: wk ? "This week" : "Today's round",
      big: wk ? (10 + doneN) + " of 20" : doneT + " of " + s.today.length,
      fill: Math.round(Math.min(1, wk ? (10 + doneN) / 20 : doneT / Math.max(1, s.today.length)) * 96),
      todayBg: wk ? "transparent" : "#3B6BE0", todayFg: wk ? "#1B1F3B" : "#FFFFFF", weekBg: wk ? "#3B6BE0" : "transparent", weekFg: wk ? "#FFFFFF" : "#1B1F3B",
      toToday: function () { self.setState({ homeTab: "today" }); }, toWeek: function () { self.setState({ homeTab: "week" }); }
    };
    /* ---------- the village map: where Sunita is, what is done, what is next ---------- */
    var shortOf = function (n) { return / ji$/.test(n) ? n : n.split(" ")[0]; };
    var hereHH = s.here ? self.hh(s.here) : null;
    // At a house during the visit; once it is saved she steps back onto the lane beside its tick.
    var you = hereHH ? (isDoneHH(s.here) ? { x: hereHH.x + 15, y: hereHH.y + 10, node: hereHH.node } : { x: hereHH.x, y: hereHH.y, node: hereHH.node }) : MAP_START;
    var leg = function (from, to) { return mapPath(from, to); };
    var stops = [], at = you, left = pendingToday.slice();
    while (left.length) {
      var best = 0, bestD = Infinity;
      left.forEach(function (id, k) { var d = leg(at, self.hh(id)).len; if (d < bestD) { bestD = d; best = k; } });
      var nid = left.splice(best, 1)[0]; stops.push(nid); at = self.hh(nid);
    }
    pendingToday = stops;
    var totalPx = 0, legs = [], prevPt = you;
    stops.forEach(function (id, k) { var h = self.hh(id); var p = leg(prevPt, h); totalPx += p.len; legs.push({ d: p.d, next: k === 0, later: k > 0 }); prevPt = h; });
    var pins = stops.map(function (id, k) {
      var h = self.hh(id); var atHouse = s.here === id;
      return { n: k + 1, name: shortOf(h.name), x: h.x, y: h.y, px: h.x - 12, py: h.y - 31, lx: h.x, ly: h.y - 54, atHouse: atHouse,
        labelBg: k === 0 ? "#1B3FA8" : "#FFFFFF", labelFg: k === 0 ? "#FFFFFF" : "#1B1F3B", open: function () { openHH(id); } };
    });
    var ticks = s.doneHH.filter(function (id) { return s.today.indexOf(id) >= 0; }).map(function (id) {
      var h = self.hh(id); return { name: shortOf(h.name), x: h.x - 11, y: h.y - 11, lx: h.x, ly: h.y - 32 };
    });
    var firstName = stops.length ? shortOf(self.hh(stops[0]).name) : null;
    var nextM = stops.length ? Math.round(leg(you, self.hh(stops[0])).len * MAP_M_PER_PX / 10) * 10 : 0;
    var km = totalPx * MAP_M_PER_PX / 1000, mins = Math.max(1, Math.round(totalPx * MAP_M_PER_PX / MAP_WALK_M_PER_MIN));
    var atPending = hereHH && stops[0] === s.here;
    var route = {
      summary: stops.length ? (km < 1 ? Math.round(km * 1000 / 10) * 10 + " m" : km.toFixed(1) + " km") + " · " + mins + " min" : "Round complete",
      sub: !stops.length ? "Every home on today's list is visited" : (atPending ? "You are at " + firstName + "’s house" : (s.here ? "Next: " + firstName + "’s house · " + nextM + " m" : "Starting with " + firstName + "’s house")),
      pins: pins, ticks: ticks, legs: legs, hasRoute: stops.length > 0, youX: you.x - 7, youY: you.y - 7, pulseX: you.x - 24, pulseY: you.y - 24,
      navLabel: s.navTo ? "Walking…" : (atPending ? "Open visit" : "Start Navigation"),
      navigating: !!s.navTo, notNavigating: !s.navTo, navKey: "nav" + s.navN, navD: legs.length ? legs[0].d : "",
      nav: function () {
        if (!stops.length || s.navTo) return;
        if (atPending) { openHH(stops[0]); return; }
        // Walk there on the map itself: the first leg darkens as Sunita's dot moves along it.
        var navTarget = stops[0];
        self.setState({ navTo: navTarget, navN: s.navN + 1 });
        clearTimeout(self._navT);
        self._navT = setTimeout(function () { self.setState({ navTo: "", here: navTarget }); }, reduceMotion() ? 50 : 3400);
      }
    };
    var nextVisits = pendingToday.slice(0, 3).map(rowOf);

    /* ---------- Visits (date strip) ---------- */
    var q = (s.q || "").toLowerCase();
    var match = function (name) { return !q || name.toLowerCase().indexOf(q) >= 0; };
    var days = DAYS.map(function (d, k) {
      var on = k === s.day;
      return { d: d.d, n: d.n, on: on, dFg: on ? "#3B6BE0" : (k === 0 ? "#0F1B38" : "#000000"), dW: on ? "700" : "400", cBg: on ? "#3B6BE0" : "#FFFFFF", cFg: on ? "#FFFFFF" : (k === 0 ? "#0F1B38" : "#000000"), cW: on ? "600" : "400",
        pick: function () { self.setState({ day: k }); } };
    });
    var dayObj = DAYS[s.day];
    var dayRows = dayObj.today ? s.today.filter(function (id) { return match(self.hh(id).name); }).map(function (id) {
      var r = rowOf(id); r.done = false; return r;   // the day's list stays the same; progress shows on Home
    }) : dayObj.list.filter(function (x) { return match(x[0]); }).map(function (x) { return { name: x[0], sub: x[1], done: false, open: noop }; });
    var visitsTitle = dayObj.today ? "Today’s visits" : (s.day === 0 ? "Visits done" : "Planned visits");

    /* ---------- Select household ---------- */
    var hq = (s.hq || "").toLowerCase();
    var PRI = { nb: 0, pg: 1, tb: 2, ncd: 3 };
    var hhList = allHH.filter(function (h) { return !hq || h.name.toLowerCase().indexOf(hq) >= 0; }).slice();
    if (s.sort === "alpha") hhList.sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (s.sort === "priority") hhList.sort(function (a, b) { return PRI[VISITS[a.vi].id] - PRI[VISITS[b.vi].id]; });
    var hhRows = hhList.map(function (h) {
      var inToday = s.today.indexOf(h.id) >= 0;
      return { name: h.name, sub: inToday ? (isDoneHH(h.id) ? "Visited today ✓" : "In today’s visits") : h.seen, added: inToday,
        open: function () {
          if (inToday) { openHH(h.id); return; }
          self.setState({ today: s.today.concat([h.id]), screen: "visits", day: 1, hq: "", toast: h.name + " added to today’s visits" });
          setTimeout(function () { self.setState({ toast: "" }); }, 2600);
        } };
    });
    var sorts = [["recent", "Recent"], ["alpha", "Alphabetical"], ["priority", "Priority"]].map(function (t) {
      var on = s.sort === t[0];
      return { label: t[1], bg: on ? "#3B6BE0" : "#FFFFFF", fg: on ? "#FFFFFF" : "#1B1F3B", pick: function () { self.setState({ sort: t[0] }); } };
    });

    /* ---------- New household (profile by voice) ---------- */
    var nhLines, nhInterim = null, nhSecs;
    if (!mic) {
      nhLines = NH_DEMO.slice(0, s.nhStep).map(function (l) { return { me: l.me, text: l.text }; });
      nhSecs = 156 + s.nhStep * 7;
    } else {
      nhLines = s.nhMic.lines.slice();
      if (s.nhMic.interim) nhInterim = { me: s.nhMic.interimMe, text: s.nhMic.interim + " …", align: s.nhMic.interimMe ? "flex-end" : "flex-start", bg: s.nhMic.interimMe ? "#3B6BE0" : "#FFFFFF", fg: s.nhMic.interimMe ? "#FFFFFF" : "#1B1F3B" };
      nhSecs = s.nhMic.t0 ? Math.round((Date.now() - s.nhMic.t0) / 1000) : 0;
    }
    var parsed = HH.parse(nhLines.filter(function (l) { return !l.me; }).map(function (l) { return l.text.replace(/\n/g, " "); }));
    var cbacShown = false;
    var flagged = parsed.members.filter(function (m) { if (!m.tags.length) return false; if (m.tags[0].k === "cbac") { if (cbacShown) return false; cbacShown = true; } return true; });
    var nh = {
      head: parsed.head || "Listening…", headFg: parsed.head ? "#1B1F3B" : "#7A8099",
      addr: parsed.address || "Listening…", addrFg: parsed.address ? "#1B1F3B" : "#7A8099",
      abha: parsed.members.length ? (parsed.abha ? "Done" : "None yet · consent needed") : "Listening…", abhaFg: parsed.members.length ? "#1B1F3B" : "#7A8099",
      count: parsed.members.length + (parsed.members.length === 1 ? " member so far" : " members so far"),
      members: flagged.map(function (m) { return { ini: m.ini, name: m.name, meta: m.meta, tag: m.tags[0].t }; }),
      hasMembers: flagged.length > 0, hasAsk: !!parsed.ask, ask: parsed.ask,
      lines: nhLines.map(function (l, i, arr) { var last = i === arr.length - 1; return { me: l.me, who: l.me ? "Sunita" : (last ? "Family · speaking" : "Family"), text: l.text, align: l.me ? "flex-end" : "flex-start", bg: l.me ? "#3B6BE0" : "#FFFFFF", fg: l.me ? "#FFFFFF" : "#1B1F3B", flip: mic ? function () { self.nhFlip(i); } : noop }; }),
      interim: nhInterim, hasInterim: !!nhInterim, interimWho: nhInterim ? (nhInterim.me ? "Sunita · speaking" : "Family · speaking") : "",
      timer: clock(nhSecs),
      wave: waveOf(mic ? s.nhMic.status === "listening" : s.nhStep < NH_DEMO.length, s.nhStep * 3 + Math.floor(Date.now() / 300)),
      status: mic ? (s.nhMic.status === "error" ? s.nhMic.err : (s.nhMic.status === "listening" ? (V.supported ? "" : "") : (s.nhMic.status === "starting" ? "Starting the microphone…" : "Microphone paused · tap the waveform to listen"))) : "",
      empty: nhLines.length === 0 && !nhInterim,
      emptyText: mic ? (V.supported ? "Saathi is listening. Ask about the family: names, ages, who is pregnant, vaccines due." : "Live listening needs Chrome or Edge. Switch to Demo on this browser.") : "Starting the demo conversation…",
      toggleMic: function () { if (!mic) return; if (s.nhMic.status === "listening") self.nhStop(); else self.nhStart(); }
    };
    var createProfile = function () {
      stopAll();
      var p = parsed.members.length ? parsed : HH.parse(NH_DEMO.filter(function (l) { return !l.me; }).map(function (l) { return l.text.replace(/\n/g, " "); }));
      self.setState({ screen: "profile", created: p, verified: null });
    };

    /* ---------- Profile created ---------- */
    var cr = s.created || parsed;
    var fam = cr.surname || (cr.head ? cr.head.split(" ").pop() : "New");
    var NEXT = { preg: function (m) { return "Next visit should be on 3-Dec-2026"; }, vacc: function () { return "Next visit for MR dose 2 on 3-Dec-2026"; }, cbac: function () { return "CBAC screening this week 2nd Dec"; } };
    var prof = {
      title: fam + " family added",
      sub: "HH-0187 · " + (cr.address || "Address to confirm") + " · " + cr.members.length + " members",
      list: cr.members.filter(function (m) { return m.tags.length; }).sort(function (a, b) { var o = { preg: 0, vacc: 1, cbac: 2 }; return o[a.tags[0].k] - o[b.tags[0].k]; }).map(function (m) {
        var k = m.tags[0].k;
        var title = k === "preg" ? m.name + " · " + m.age + " · pregnant, " + m.preg + (m.preg === 1 ? " month" : " months") : (k === "vacc" ? m.name + " · " + m.age + (m.age === 1 ? " year" : " years") : m.name + " · " + m.age);
        var pk = "p_" + m.ini + "_" + m.age, ed = s.editing === pk && s.kb;
        var shown = s.pedits[pk] || title;
        return { ini: m.ini, title: shown, line: NEXT[k](m), editing: !!ed, notEditing: !ed, typed: ed ? s.kb.text : "",
          edit: function () { if (ed) { self.kbDone(); return; } self.openKb({ kind: "prof", key: pk, label: "Member details", text: shown }); } };
      }),
      okBg: s.verified === true ? "#3B6BE0" : "#DCE6FF", okFg: s.verified === true ? "#FFFFFF" : "#1B3FA8",
      noBg: s.verified === false ? "#D93F55" : "#DCE6FF", noFg: s.verified === false ? "#FFFFFF" : "#1B3FA8",
      isYes: s.verified === true, isNo: s.verified === false,
      yes: function () { self.setState({ verified: true }); }, no: function () { self.setState({ verified: false }); },
      registered: REGISTERED_IN.map(function (t) { return { t: t }; })
    };
    var startNewHH = function () {
      var id = "hh_" + fam.toLowerCase();
      var nv = visitForNewFamily(cr);
      var vi = -1; VISITS.forEach(function (x, k) { if (x.hhId === id) vi = k; });
      nv.hhId = id; if (vi < 0) { VISITS.push(nv); vi = VISITS.length - 1; } else VISITS[vi] = nv;
      var extra = s.hhExtra.filter(function (h) { return h.id !== id; }).concat([{ id: id, vi: vi, name: nv.person, sub: nv.typeLabel, seen: "Registered today", x: 40, y: 236, node: "I", near: "Bhavani Mandir, Songaon" }]);
      self.state.hhExtra = extra;
      self.state.today = s.today.indexOf(id) >= 0 ? s.today : s.today.concat([id]);
      openHH(id);
    };

    /* ---------- Before the visit ---------- */
    var hhCur = this.hh(s.cur);
    var memberList = v.members || [{ ini: initialsOf(v.person), name: v.person, rec: [FORM_OF_TYPE[v.id]], why: v.typeLabel }];
    var recOf = function (m) { return m.rec || (m.form !== undefined ? [m.form] : [FORM_OF_TYPE[v.id]]); };
    var openSheet = function (k) {
      var mf = Object.assign({}, s.mforms);
      if (!mf[k]) { mf[k] = {}; recOf(memberList[k]).forEach(function (i) { mf[k][i] = true; }); }   // recommended forms start ticked
      self.setState({ formSheet: k, mforms: mf });
    };
    var members = memberList.map(function (m, k) {
      var on = !!s.msel[k];
      var picks = Object.keys(s.mforms[k] || {}).filter(function (i) { return s.mforms[k][i]; }).map(function (i) { return FORM_OPTIONS[i].split(" (")[0]; });
      return { ini: m.ini, name: m.name, on: on, boxBg: on ? "#3B6BE0" : "#FFFFFF", boxBorder: on ? "#3B6BE0" : "#CECECE",
        picked: on ? picks.join(" · ") : "", hasPicked: on && picks.length > 0,
        open: function () { openSheet(k); },
        toggle: function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          if (!on) { openSheet(k); return; }
          var ms = Object.assign({}, s.msel); ms[k] = false; self.setState({ msel: ms });
        } };
    });
    var sheetK = s.formSheet;
    var sheetM = sheetK >= 0 ? memberList[sheetK] : null;
    var sheetRec = sheetM ? recOf(sheetM) : [];
    var formOpts = FORM_OPTIONS.map(function (t, i) {
      var on = sheetK >= 0 && !!(s.mforms[sheetK] || {})[i];
      var rec = sheetRec.indexOf(i) >= 0;
      return { t: t, on: on, rec: rec, fg: on || rec ? "#1B1F3B" : "#4A4F6A", boxBg: on ? "#3B6BE0" : "transparent", boxBorder: on ? "#3B6BE0" : "#CECECE",
        rowBg: rec ? "#EEF2FC" : "#F7F9FF", rowBorder: rec ? "#9DB5F5" : "#C9D3EE",
        pick: function () { var mf = Object.assign({}, s.mforms); var cur = Object.assign({}, mf[sheetK] || {}); cur[i] = !cur[i]; mf[sheetK] = cur; self.setState({ mforms: mf }); } };
    });
    // Recommended forms for this member always come first; the rest keep their usual order.
    formOpts = formOpts.filter(function (o) { return o.rec; }).concat(formOpts.filter(function (o) { return !o.rec; }));
    var closeSheet = function () {
      var picked = Object.keys(s.mforms[sheetK] || {}).filter(function (i) { return s.mforms[sheetK][i]; }).length > 0;
      var ms = Object.assign({}, s.msel); ms[sheetK] = picked;
      self.setState({ formSheet: -1, msel: ms });
    };
    var anyMember = Object.keys(s.msel).some(function (k) { return s.msel[k]; });
    var canStart = s.consent && anyMember;

    /* ---------- Directions pop-up: the same village map, Sunita's location to this house ---------- */
    var dirFrom = hereHH && s.here !== s.cur ? (isDoneHH(s.here) ? { x: hereHH.x + 15, y: hereHH.y + 10, node: hereHH.node } : { x: hereHH.x, y: hereHH.y, node: hereHH.node }) : MAP_START;
    var dirTo = hhCur;
    var dirPath = mapPath(dirFrom, dirTo);
    var dirM = Math.round(dirPath.len * MAP_M_PER_PX / 10) * 10;
    var dir = {
      open: s.screen === "brief" && s.dirOpen, key: "dir" + s.dirN, d: dirPath.d,
      title: "Directions to " + v.person + "’s House",
      meta: (dirM < 1000 ? dirM + " m" : (dirM / 1000).toFixed(1) + " km") + " · " + Math.max(1, Math.round(dirM / MAP_WALK_M_PER_MIN)) + " min walk",
      from: s.here && s.here !== s.cur ? "From " + shortOf(hereHH.name) + "’s house" : "From your home, Chandani chowk",
      near: dirTo.near || "", name: shortOf(v.person),
      youX: dirFrom.x - 7, youY: dirFrom.y - 7, px: dirTo.x - 12, py: dirTo.y - 31, lx: dirTo.x, ly: dirTo.y - 54,
      replay: function () { self.setState({ dirN: s.dirN + 1 }); },
      close: function () { self.setState({ dirOpen: false }); }
    };

    var brief = {
      kind: v.typeLabel, name: v.person, detail: v.detail, home: v.person.replace(/ ji$/, " ji") + "’s House",
      lastDate: v.lastDate || v.lastWhen.replace("Day 3 · ", "") + "", notes: v.lastNotes.join("\n"), decided: v.decided,
      members: members, sheetOpen: s.screen === "brief" && sheetK >= 0, formOpts: formOpts, closeSheet: closeSheet,
      sheetName: sheetM ? sheetM.name : "", sheetIni: sheetM ? sheetM.ini : "", sheetWhy: sheetM ? sheetM.why || "" : "",
      sheetNoRec: !!sheetM && sheetRec.length === 0,
      noMember: !anyMember, directions: function () { self.setState({ dirOpen: true, dirN: s.dirN + 1 }); },
      consent: s.consent, consentBg: s.consent ? "#3B6BE0" : "#C9D3EE", knobX: s.consent ? "24px" : "4px",
      toggleConsent: function () { self.setState({ consent: !s.consent }); },
      startBg: canStart ? "#3B6BE0" : "#9DA3BA",
      start: function () {
        if (!canStart) return;
        go("live", { li: 0, w: 0, gap: 0, playing: true, mic: freshMic(), here: s.cur });
        if (s.mode === "mic") setTimeout(function () { self.micStart(); }, 0);
      }
    };

    /* ---------- Visit transcription ---------- */
    var order = v.checkOrder || [];
    if (!order.length) v.sections.forEach(function (sec) { sec[1].forEach(function (id) { order.push(id); }); });
    var captured = {}, capValues = {}, askedSet = {}, lines = [], finished = false, li = 0, total = 1;
    var chipCap = function (id, val) { var it = v.items[id]; var warn = it.tone === "warn" || it.s === "check"; return { t: (it.c || it.k) + ": " + val, bg: warn ? "#FFEBC7" : "#DCE6FF", fg: warn ? "#6B4A00" : "#13286E" }; };
    var chipAsk = function (id) { return { t: "Asked: " + (v.items[id].c || v.items[id].k), bg: "#EEF2FC", fg: "#1B3FA8" }; };
    var noisyChip = { t: "Didn't catch that · asking again", bg: "#FFE3E0", fg: "#8C2F39" };
    var lineView = function (l, text, chips, op, flip) {
      var unclear = !!l.noisy;
      return { who: l.me ? "Sunita" : (unclear ? "Unclear" : (l.whoLabel || "Family")), text: text, me: !!l.me, unclear: unclear,
        align: l.me ? "flex-end" : "flex-start", bg: l.me ? "#3B6BE0" : "#FFFFFF", fg: l.me ? "#FFFFFF" : (unclear ? "#7A8099" : "#1B1F3B"),
        bdr: unclear ? "inset 0 0 0 1.5px #F0A5AE" : "none", op: op, chips: chips, hasChips: chips.length > 0, flip: flip || noop };
    };
    if (!mic) {
      var sc = this.script(s.vi);
      total = sc.length; li = Math.min(s.li, total); finished = li >= total;
      sc.slice(0, li).forEach(function (l) {
        (l.asks || []).forEach(function (id) { askedSet[id] = true; });
        l.caps.forEach(function (c) { captured[c] = true; });
        var chips = l.noisy ? [noisyChip] : l.me ? (l.asks || []).filter(function (id) { return l.caps.indexOf(id) < 0 && v.items[id]; }).map(chipAsk).concat(l.caps.map(function (c) { return chipCap(c, v.items[c].sv || v.items[c].v); }))
          : l.caps.map(function (c) { return chipCap(c, v.items[c].sv || v.items[c].v); });
        lines.push(lineView(l, l.text, chips, "1"));
      });
      if (!finished && s.w > 0) {
        var cl = sc[li];
        lines.push(lineView(cl, cl.text.split(" ").slice(0, s.w).join(" ") + (cl.noisy ? "" : " …"), [], "0.8"));
      }
    } else {
      Object.keys(s.mic.cap).forEach(function (id) { if (v.items[id]) { captured[id] = true; capValues[id] = s.mic.cap[id]; } });
      Object.keys(s.mic.asked).forEach(function (id) { askedSet[id] = true; });
      lines = s.mic.lines.map(function (l, i) {
        var chips = l.noisy ? [noisyChip] : l.caps.filter(function (id) { return v.items[id]; }).map(function (id) { return chipCap(id, s.mic.cap[id] ? s.mic.cap[id].v : ""); });
        if (l.me) chips = (l.asks || []).filter(function (id) { return l.caps.indexOf(id) < 0 && v.items[id]; }).map(chipAsk).concat(chips);
        return lineView(l, l.text, chips, "1", function () { self.flipSpeaker(i); });
      });
      if (s.mic.interim) lines.push(lineView({ me: s.mic.interimMe, whoLabel: "Family · speaking" }, s.mic.interim + " …", [], "0.8"));
    }
    var askedCount = order.filter(function (id) { return askedSet[id] || captured[id]; }).length;
    var checklist = order.map(function (id) {
      var on = !!captured[id], ak = !on && !!askedSet[id];
      return { k: v.items[id].c || v.items[id].k, on: on, asked: ak, bg: on ? "#3B6BE0" : "#FFFFFF", border: on || ak ? "#3B6BE0" : "#9DB5F5" };
    });
    var livePaused = mic ? s.mic.status !== "listening" : !s.playing;
    var liveSecs = mic ? (s.mic.t0 ? Math.round((Date.now() - s.mic.t0) / 1000) : 0) : Math.round(160 + li * 4 + s.w * 0.5);
    var live = {
      title: (livePaused ? "Paused" : (finished && !mic ? "Done listening" : "Listening")) + " · " + v.person + "’s House",
      dot: livePaused ? "#FFD1CE" : "#FF9AA6",
      timer: clock(liveSecs), wave: waveOf(!livePaused && !(finished && !mic), li * 3 + s.w),
      checklist: checklist, head: askedCount + " of " + order.length + " asked",
      lines: lines, empty: lines.length === 0,
      emptyText: mic ? (s.mic.status === "error" ? s.mic.err : (V.supported ? "Saathi is listening. Talk normally with the family." : "Live listening needs Chrome or Edge. Switch to Demo on this browser.")) : "Starting the demo conversation…",
      pause: function () { if (mic) { if (s.mic.status === "listening") self.micStop(); else self.micStart(); } else self.setState({ playing: !s.playing }); },
      paused: livePaused, playingNow: !livePaused,
      finish: function () { self.micStop(); self.setState({ screen: "review", edits: {}, editing: "" }); },
      back: function () { go("brief"); }
    };

    /* ---------- Forms are ready ---------- */
    var formsCfg = v.forms || [{ tag: "Member 1  ·  " + v.short, name: v.person, fields: order.map(function (id) { return [v.items[id].k, id, v.items[id].s === "missing" ? v.items[id].done : v.items[id].v]; }),
      summary: v.suggestions && v.suggestions[0] ? v.suggestions[0][1] : "", chips: { nb: ["HBNC", "U-WIN"], pg: ["RCH", "MCP card"], ncd: ["NCD app", "CBAC"], tb: ["Ni-kshay"] }[v.id] }];
    var forms = formsCfg.map(function (f, fi) {
      return { tag: f.tag, name: f.name, summary: f.summary, chips: f.chips.map(function (c) { return { t: c }; }),
        fields: f.fields.map(function (fd, k) {
          var key = fi + "_" + k, id = fd.length > 2 ? fd[1] : null;
          var val, warn = false, missing = false;
          if (s.edits[key]) val = s.edits[key];
          else if (!id) val = fd[1];
          else if (mic) { if (capValues[id]) { val = capValues[id].v; warn = capValues[id].check || v.items[id].tone === "warn"; } else { val = askedSet[id] ? "Asked, no clear answer" : "Not asked yet"; missing = true; } }
          else if (captured[id]) { val = fd[2]; warn = v.items[id].tone === "warn" || v.items[id].s === "check"; }
          else { val = "Not asked yet"; missing = true; }
          var ed = s.editing === key && s.kb;
          return { label: fd[0], val: val, warn: warn, plain: !warn, fg: missing ? "#8C2F39" : "#1B1F3B", editing: !!ed, notEditing: !ed, typed: ed ? s.kb.text : "",
            edit: function () { if (ed) { self.kbDone(); return; } self.openKb({ kind: "form", key: key, label: fd[0], text: missing ? "" : val }); } };
        }) };
    });
    var approve = function () {
      var d = s.done.slice(); if (d.indexOf(s.vi) < 0) d.push(s.vi);
      var dh = s.doneHH.slice(); if (dh.indexOf(s.cur) < 0) dh.push(s.cur);
      go("sent", { done: d, doneHH: dh });
    };

    /* ---------- Saved ---------- */
    var MONO = { Sh: ["#DCE6FF", "#13286E"], MCP: ["#FFEBC7", "#6B4A00"], AN: ["#DCE6FF", "#13286E"], XL: ["#DCE6FF", "#13286E"], WA: ["#DCE6FF", "#13286E"], BP: ["#FFEBC7", "#6B4A00"], NCD: ["#DCE6FF", "#13286E"], NK: ["#E9E1FF", "#3B2D73"] };
    var dests = v.dests.map(function (d) { var c = MONO[d[0]] || ["#EEF2FC", "#1B1F3B"]; return { mono: d[0], name: d[1], what: d[2], bg: c[0], fg: c[1], pending: d[0] === "XL", ok: d[0] !== "XL" }; });
    var vIncs = VISIT_INC[v.id].map(function (e) { var inc = incById(e.inc); return { inc: inc, st: e.st, note: e.note }; });
    var mainInc = vIncs[0];
    var sent = { remind: v.remind, dests: dests,
      payHead: rupees(vIncs.filter(function (d) { return d.st === "waiting"; }).reduce(function (a, d) { return a + d.inc.amt; }, 0) || mainInc.inc.amt) + " after approval",
      payAct: mainInc.inc.act, payNote: mainInc.note || mainInc.inc.cond };

    /* ---------- Ask ---------- */
    var chat = [{ who: "Saathi", text: CHAT_HELLO, me: false }];
    s.chat.forEach(function (e) {
      var qq = typeof e === "number" ? CHAT_QA[e][0] : e.q;
      var a = typeof e === "number" ? CHAT_QA[e][1] : (e.ans ? e.ans.a : CHAT_QA[e.qi][1]);
      chat.push({ who: "Sunita", text: qq, me: true });
      chat.push({ who: "Saathi", text: a, me: false });
    });
    chat = chat.map(function (c, i) { return Object.assign(c, { align: c.me ? "flex-end" : "flex-start", bg: c.me ? "#3B6BE0" : "#FFFFFF", fg: c.me ? "#FFFFFF" : "#1B1F3B",
      spk: !c.me, spkBg: s.speaking === i ? "#3B6BE0" : "#DCDEFC", spkFg: s.speaking === i ? "#FFFFFF" : "#3B6BE0", say: function () { self.speak(i, c.text); } }); });
    var ask = { chat: chat, listening: s.askListening, idle: !s.askListening, wave: waveOf(s.askListening, Math.floor(Date.now() / 200)),
      send: function (t) { self.askText(t); }, mic: function () { self.askByMic(); }, note: s.askNote || "", hasNote: !!s.askNote };

    /* ---------- Earnings ---------- */
    var earnTab = s.earnTab || "today";
    var earnItems = [];
    s.done.forEach(function (k) {
      var x = VISITS[k];
      VISIT_INC[x.id].forEach(function (e, n) { var inc = incById(e.inc); if (EARN_STATIC.some(function (z) { return z.who === x.person && z.what === inc.act; })) return; earnItems.push({ key: "v" + k + "_" + n, who: x.person, what: inc.act, amt: inc.amt, st: e.st, note: e.note, when: "today" }); });
    });
    if (s.created) {
      var cs = s.created.members.filter(function (m) { return m.preg; })[0];
      if (cs) earnItems.push({ key: "hh1", who: cs.full + " · ₹300", what: "Ensuring antenatal care", amt: 300, st: "building", when: "today", note: "Pregnancy found early. ₹300 once her ANC check-ups are done." });
      earnItems.push({ key: "hh2", who: fam + " family · ₹" + (s.created.members.length * 10), what: "ABHA IDs created (" + s.created.members.length + " members)", amt: s.created.members.length * 10, st: "building", when: "today", note: "₹10 per ID after the family gives consent." });
    }
    EARN_STATIC.forEach(function (e, i) { earnItems.push(Object.assign({ key: "s" + i }, e)); });
    var inPeriod = function (e, p) { return p === "month" || e.when === "today" || (p === "week" && e.when === "week"); };
    var sumOf = function (p, sts) { return earnItems.filter(function (e) { return inPeriod(e, p) && sts.indexOf(e.st) >= 0; }).reduce(function (a, e) { return a + e.amt; }, 0); };
    var eAppr = sumOf(earnTab, ["paid", "approved"]), eWait = sumOf(earnTab, ["waiting"]), eTot = eAppr + eWait;
    var waitingAll = earnItems.filter(function (e) { return e.st === "waiting"; });
    var buildingAll = earnItems.filter(function (e) { return e.st === "building"; });
    if (!buildingAll.length) buildingAll = [{ who: "Sakshi Verma · ₹300", what: "Ensuring antenatal care", note: "2 of 4 check-ups done. ₹300 once all ANC check-ups are done.", ini: "SV" }, { who: "Sharma family · ₹40", what: "ABHA IDs created (4 members, with Raghav)", note: "₹10 per ID after the family gives consent.", ini: "SF" }];
    var approvedAll = earnItems.filter(function (e) { return e.st === "approved"; }).reduce(function (a, e) { return a + e.amt; }, 0);
    var progs = [];
    INCENTIVES.forEach(function (inc) { if (progs.indexOf(inc.prog) < 0) progs.push(inc.prog); });
    var earn = {
      tabs: [["today", "Today"], ["week", "This week"], ["month", "This month"]].map(function (t) {
        var on = earnTab === t[0];
        return { label: t[1], bg: on ? "#DCE6FF" : "transparent", fg: on ? "#13286E" : "#4A4F6A", go: function () { self.setState({ earnTab: t[0] }); } };
      }),
      heroLabel: { today: "Today’s Projected Earning", week: "This Week’s Projected Earning", month: "This Month’s Projected Earning" }[earnTab],
      total: rupees(eTot), approved: rupees(eAppr), waiting: rupees(eWait), apprW: eTot ? Math.max(8, Math.round(eAppr / eTot * 322)) : 0,
      next: rupees(approvedAll || 350) + " approved · paid to your bank on " + NEXT_PAYMENT_DATE,
      waitHead: waitingAll.length + " payments · " + rupees(waitingAll.reduce(function (a, e) { return a + e.amt; }, 0)),
      waitList: waitingAll.map(function (e) { return { ini: e.who.charAt(0).toUpperCase(), who: e.who, desc: e.what + (e.note ? ". " + e.note : ""), amt: rupees(e.amt) }; }),
      building: buildingAll.map(function (e) { return { ini: e.ini || initialsOf(e.who.split(" · ")[0]), who: e.who, what: e.what, note: e.note }; }),
      catOpen: s.catOpen !== "__none", catClosed: s.catOpen === "__none", toggleCat: function () { self.setState({ catOpen: s.catOpen === "__none" ? "" : "__none" }); },
      catalog: progs.map(function (pg) {
        var open = s.catOpen === pg;
        var list = INCENTIVES.filter(function (inc) { return inc.prog === pg; });
        return { name: pg, count: list.length + (list.length === 1 ? " activity" : " activities"), open: open, sign: open ? "−" : "+",
          toggle: function () { self.setState({ catOpen: open ? "" : pg }); },
          items: list.map(function (inc) { return { act: inc.act, amt: rupees(inc.amt), cond: inc.cond }; }) };
      })
    };

    /* ---------- status bar, nav ---------- */
    var DARK = { splash: 1, home: 1, newhouse: 1, live: 1 };
    var status = { fg: DARK[s.screen] ? "#FFFFFF" : "#1D1B20", icon: DARK[s.screen] ? "#FFFBEB" : "#1D1B20" };
    var tabOf = { home: "home", visits: "visit", addvisit: "visit", newhouse: "visit", profile: "visit", brief: "visit", live: "visit", review: "visit", sent: "visit", ask: "ask", earnings: "earn" };
    var nav = ["home", "visit", "ask", "earn"].map(function (t, k) {
      var on = t === tabOf[s.screen];
      return { label: ["Home", "Visits", "Ask", "Earnings"][k], bg: on ? "#DCE6FF" : "transparent", fg: on ? "#13286E" : "#4A4F6A", w: on ? "600" : "400",
        cur: on ? "page" : "false", isHome: k === 0, isVisits: k === 1, isAsk: k === 2, isEarn: k === 3,
        go: function () { go(["home", "visits", "ask", "earnings"][k], k === 1 ? { day: 1 } : {}); } };
    });

    return {
      isSplash: s.screen === "splash", isHome: s.screen === "home", isVisits: s.screen === "visits", isAddVisit: s.screen === "addvisit",
      isNewHouse: s.screen === "newhouse", isProfile: s.screen === "profile", isBrief: s.screen === "brief", isLive: s.screen === "live",
      isReview: s.screen === "review", isSent: s.screen === "sent", isAsk: s.screen === "ask", isEarnings: s.screen === "earnings",
      hasNav: s.screen !== "splash", status: status, nav: nav, modeSw: modeSw, toast: s.toast || "", hasToast: !!s.toast,
      round: round, nextVisits: nextVisits, route: route, doneYesterday: DONE_YESTERDAY.map(function (d) { return { name: d[0], what: d[1], time: d[2] }; }),
      doneToday: doneToday, hasDoneToday: doneToday.length > 0,
      goVisits: function () { go("visits", { day: 1 }); }, goAdd: function () { go("addvisit", { hq: "" }); }, goAddNew: function () { go("addvisit", { hq: "", prev: "home" }); }, goNewHouse: function () { self._nhT = 0; go("newhouse", { nhStep: 0, nhMic: freshNH() }); if (s.mode === "mic") setTimeout(function () { self.nhStart(); }, 0); },
      goHome: function () { go("home"); }, goEarnings: function () { go("earnings"); },
      backVisits: function () { go("home"); }, backAdd: function () { go("visits", { day: 1 }); }, backNH: function () { go("addvisit"); }, backBrief: goBack("visits"),
      days: days, dayLabel: dayObj.label, visitsTitle: visitsTitle, dayRows: dayRows, noDayRows: dayRows.length === 0, isToday: !!dayObj.today,
      setQ: function (t) { self.setState({ q: t }); }, setHQ: function (t) { self.setState({ hq: t }); },
      hhRows: hhRows, sorts: sorts,
      nh: nh, createProfile: createProfile, prof: prof, startNewHH: startNewHH,
      brief: brief, dir: dir, kbd: self.kbView(), live: live, forms: forms, approve: approve, backToRec: function () { go("live"); if (mic) setTimeout(function () { self.micStart(); }, 0); },
      sent: sent, ask: ask, earn: earn
    };
  };

  window.SaathiApp = App;
})();
