/*
 * ASHA Saathi — app logic.
 *
 * One App object holds all state. renderVals() turns state into the values the
 * template shows. Two ways to run a visit:
 *   - "demo": a scripted Hinglish conversation plays word by word (always works).
 *   - "mic":  the phone really listens (browser speech recognition, hi-IN) and the
 *             built-in rules in extract.js fill the checklist. If the server has an
 *             AI key, its answers are merged in too; without a key nothing breaks.
 */
(function () {
  "use strict";

  var X = window.SaathiExtract;
  var V = window.SaathiVoice;

  function App() {
    this.state = Object.assign({}, INIT, {
      checked: {}, done: INIT.done.slice(), chat: INIT.chat.slice(),
      mode: "demo",
      mic: freshMic(),
      level: null,
      ai: { available: false, provider: "" },
      sheetCustom: null
    });
    this.onChange = function () {};
    this.voice = null;
    this.askVoice = null;
  }

  function freshMic() {
    return { lines: [], cap: {}, seq: [], asked: {}, interim: "", interimMe: false, status: "idle", err: "", unclear: false, t0: 0, voices: { asha: null, fam: null } };
  }

  /* ---------------- who is speaking? ----------------
   * Browsers give text but not speakers, so Saathi keeps a small voice profile
   * (median pitch and brightness) for the ASHA and for the family.
   * The first sentence of a visit is the ASHA's greeting, which teaches her voice.
   * After that each sentence goes to the closer profile; questions lean towards the ASHA.
   * A wrong guess is fixed with one tap on the bubble.
   */
  var QUESTION = /\?|\b(kya|kaise|kitna|kitni|kitne|kab|kaun|kyun|kahan|kahaan|batao|bataiye|dikhaiye|dikhao|hai na|ho na)\b|क्या|कैसे|कितना|कितनी|कितने|कब|कौन|क्यों|कहाँ|बताइए|बताओ|दिखाइए/i;
  function isQuestion(t) { return QUESTION.test(String(t || "")); }
  function voiceDist(a, b) {
    var d = Math.abs(Math.log(a.pitch / b.pitch)) / 0.18;            // pitch matters most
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
    if (!v) return q;                                // no voice data: questions are the ASHA's
    if (!voices.asha) return true;                   // first sentence: her greeting
    var dA = voiceDist(v, voices.asha) - (q ? 0.4 : 0);
    if (!voices.fam) return dA < 1.0;                // clearly different voice → a new speaker
    var dF = voiceDist(v, voices.fam) + (q ? 0.4 : 0);
    return dA <= dF;
  }

  App.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state, typeof patch === "function" ? patch(this.state) : patch);
    this.onChange();
  };

  App.prototype.start = function () {
    var self = this;
    this._timer = setInterval(function () { self.tick(); }, 260);
    // Ask the server whether an AI key is configured. No key is fine.
    fetch("api/config").then(function (r) { return r.json(); }).then(function (c) {
      self.setState({ ai: { available: !!c.ai, provider: c.provider || "" } });
    }).catch(function () { /* opened without the server: rules only */ });
  };

  /* ---------------- demo conversation ---------------- */

  App.prototype.script = function (vi) {
    var v = VISITS[vi];
    var out = v.lines.slice();
    // One noisy moment per visit: the first family answer arrives garbled, Sunita asks again.
    var fi = -1;
    out.forEach(function (l, k) { if (fi < 0 && !l.me && l.caps.length) fi = k; });
    if (fi >= 0) {
      var L = out[fi]; var ws = L.text.split(" ");
      out.splice(fi, 0,
        { who: L.who, text: ws[0] + " … [shor] … " + ws[ws.length - 1], caps: [], noisy: true },
        { who: "Sunita", me: true, text: "Shor mein sunai nahi diya. Ek baar phir boliye?", caps: [], repeat: true });
    }
    var order = [];
    v.sections.forEach(function (sec) { sec[1].forEach(function (id) { order.push(id); }); });
    order.forEach(function (id) {
      var it = v.items[id];
      if (it.s === "missing" && it.fq) {
        out.push({ who: "Sunita", me: true, text: it.fq, caps: [], follow: true });
        out.push({ who: it.fw || "Family", text: it.fa, caps: [id], follow: true });
      }
    });
    return out;
  };

  App.prototype.tick = function () {
    var s = this.state;
    if (s.screen === "newhouse") {
      this._nhT = (this._nhT || 0) + 1;
      if (this._nhT >= 9 && s.nh < NH_LINES.length) { this._nhT = 0; this.setState({ nh: s.nh + 1 }); }
      return;
    }
    if (s.screen === "live" && s.mode === "mic") { if (s.mic.status === "listening") this.onChange(); return; } // timer
    if (s.screen !== "live" || !s.playing || s.sheet) return;
    var sc = this.script(s.vi);
    if (s.li >= sc.length) return;
    var words = sc[s.li].text.split(" ");
    if (s.w < words.length) this.setState({ w: s.w + 1 });
    else if (s.gap < 3) this.setState({ gap: s.gap + 1 });
    else this.setState({ li: s.li + 1, w: 0, gap: 0 });
  };

  /* ---------------- real microphone ---------------- */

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

  App.prototype.micStop = function () {
    if (this.voice) this.voice.stop();
    this.state.level = null;
  };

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
      // The ASHA's question ticks the item as "asked". Only a measurement she
      // reads out herself ("wajan 2.6 kilo hai") fills the form.
      asked = topics;
      found = !isQuestion(text) && /\d/.test(text) ? res.found : [];
      this._lastAsk = { text: text, topics: topics };
    } else {
      found = res.found;
      var la = this._lastAsk;
      if (la && la.topics.length) {
        // The answer is read together with the question it answers:
        // "pichhli baar bukhaar tha?" + "ab 99 ke aas paas" → Rekha's temperature.
        var inCtx = X.extract(v.id, la.text + " " + text, conf).found.filter(function (f) { return la.topics.indexOf(f.id) >= 0; })
          .map(function (f) { return Object.assign({}, f, { quote: text }); });
        var ctxIds = inCtx.map(function (f) { return f.id; });
        found = inCtx.concat(found.filter(function (f) { return ctxIds.indexOf(f.id) < 0 && !(f.id === "temp" && ctxIds.indexOf("mtemp") >= 0); }));
        // Still nothing understood? Keep the answer for the asked item and ask the ASHA to check it.
        var cap = this.state.mic.cap;
        if (!found.length && text.trim().length > 2) {
          var open = la.topics.filter(function (id) { return !cap[id]; });
          if (open.length) found = [{ id: open[0], value: text.trim().slice(0, 48), quote: text, check: true, tone: "ok" }];
        }
      }
    }
    this.mergeFound(text, found, false, { me: me, voice: voice, asked: asked });
    if (me) return;
    // Optional AI pass, only when the server has a key.
    if (this.state.ai.available) {
      var items = [];
      v.sections.forEach(function (sec) { sec[1].forEach(function (id) { items.push({ id: id, label: v.items[id].k, ask: v.items[id].ask }); }); });
      fetch("api/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visit: v.typeLabel, text: text, items: items }) })
        .then(function (r) { return r.ok ? r.json() : { found: [] }; })
        .then(function (j) { if (j.found && j.found.length) self.mergeFound(text, j.found, true); })
        .catch(function () { /* rules already filled what they could */ });
    }
  };

  App.prototype.mergeFound = function (text, found, fromAI, sp) {
    this.setState(function (s) {
      var voices = s.mic.voices;
      if (sp && sp.voice) voices = sp.me ? { asha: blend(voices.asha, sp.voice), fam: voices.fam } : { asha: voices.asha, fam: blend(voices.fam, sp.voice) };
      var cap = Object.assign({}, s.mic.cap);
      var seq = s.mic.seq.slice();
      var askedMap = Object.assign({}, s.mic.asked);
      (sp && sp.asked || []).forEach(function (id) { if (!askedMap[id]) askedMap[id] = Date.now(); });
      var lines = s.mic.lines.slice();
      var caps = [];
      found.forEach(function (f) {
        if (!f || !f.id) return;
        cap[f.id] = { v: f.value, q: f.quote || text, check: !!f.check, tone: f.tone || "ok" };
        if (seq.indexOf(f.id) < 0) seq.push(f.id);
        caps.push(f.id);
      });
      if (fromAI) {
        // add AI chips to the line they came from
        for (var i = lines.length - 1; i >= 0; i--) {
          if (lines[i].text === text) { lines[i] = Object.assign({}, lines[i], { caps: uniq(lines[i].caps.concat(caps)) }); break; }
        }
      } else {
        lines.push({ who: sp && sp.me ? "Sunita" : "Family", me: !!(sp && sp.me), text: text, caps: caps, asks: (sp && sp.asked) || [], voice: sp && sp.voice });
      }
      return { mic: Object.assign({}, s.mic, { lines: lines, cap: cap, seq: seq, asked: askedMap, interim: "", interimMe: false, unclear: false, voices: voices }) };
    });
  };

  // One tap on a bubble swaps the speaker, and Saathi relearns both voices.
  App.prototype.flipSpeaker = function (i) {
    this.setState(function (s) {
      var lines = s.mic.lines.slice();
      var l = lines[i]; if (!l || l.noisy) return {};
      lines[i] = Object.assign({}, l, { me: !l.me, who: l.me ? "Family" : "Sunita" });
      var voices = { asha: null, fam: null };
      lines.forEach(function (x) { if (x.voice) { if (x.me) voices.asha = blend(voices.asha, x.voice); else voices.fam = blend(voices.fam, x.voice); } });
      return { mic: Object.assign({}, s.mic, { lines: lines, voices: voices }) };
    });
  };

  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  /* ---------------- questions (Ask screen and Saathi sheet) ---------------- */

  function answerFor(text, visit) {
    var t = X.norm(text);
    if (visit) {
      var best = -1, bestN = 0;
      visit.questions.forEach(function (q, k) {
        var n = X.norm(q[0]).split(" ").filter(function (w) { return w.length > 3 && t.indexOf(w) >= 0; }).length;
        if (n > bestN) { bestN = n; best = k; }
      });
      if (best >= 0 && bestN >= 1) return { a: visit.questions[best][1], src: "From: " + visit.questions[best][2] };
    }
    var qi = X.matchQuestion(text);
    if (qi >= 0) return { a: CHAT_QA[qi][1], src: "From: " + CHAT_QA[qi][2] };
    return { a: "I could not find this in the government guidelines, so I have sent your question to ANM Kavita. She usually replies the same day.", src: "Forwarded to ANM Kavita" };
  }

  App.prototype.askText = function (text) {
    var qi = X.matchQuestion(text);
    this.setState({ chat: this.state.chat.concat([{ q: text, ans: answerFor(text, null), qi: qi }]) });
  };

  App.prototype.askByMic = function () {
    var self = this;
    if (!V.supported) { this.askText("Which visits are due this week?"); return; }
    if (this.askVoice) { this.askVoice.stop(); this.askVoice = null; this.setState({ askListening: false }); return; }
    this.askVoice = V.create({
      lang: "hi-IN",
      onFinal: function (text) { if (self.askVoice) { self.askVoice.stop(); self.askVoice = null; } self.setState({ askListening: false }); self.askText(text); },
      onUnclear: function () { if (self.askVoice) { self.askVoice.stop(); self.askVoice = null; } self.setState({ askListening: false, askNote: "Didn't catch that, please try again" }); },
      onState: function (st, d) { if (st === "error") self.setState({ askListening: false, askNote: d }); }
    });
    this.setState({ askListening: true, askNote: "" });
    this.askVoice.start();
  };

  /* ---------------- view values ---------------- */

  App.prototype.renderVals = function () {
    var self = this;
    var s = this.state;
    var v = VISITS[s.vi];
    var mic = s.mode === "mic";
    var noop = function () {};
    var go = function (id) {
      if (s.screen === "live" && id !== "live") self.micStop();
      self.setState({ screen: id });
    };
    var openVisit = function (k) {
      self.micStop();
      self.setState({ vi: k, screen: "brief", li: 0, w: 0, gap: 0, playing: true, sheet: false, sq: 0, checked: {}, ask: -1, consent: true, mic: freshMic(), sheetCustom: null });
    };
    var isDone = function (k) { return s.done.indexOf(k) >= 0; };
    var typeFlags = function (id) { return { isNB: id === "nb", isPG: id === "pg", isNCD: id === "ncd", isTB: id === "tb" }; };

    /* ---------- Home ---------- */
    var pendingIdx = [];
    VISITS.forEach(function (x, k) { if (!isDone(k)) pendingIdx.push(k); });
    var doneN = 2 + s.done.length;
    var leftN = 6 - doneN;
    var wk = s.homeTab === "week";
    var pct = wk ? Math.round((10 + doneN) / 20 * 100) : Math.round(doneN / 6 * 100);
    var round = {
      label: wk ? "This week" : "Today's round",
      big1: wk ? (10 + doneN) + " of 20" : doneN + " of 6",
      left: wk ? (10 - doneN) + " homes left this week" : (leftN ? leftN + (leftN === 1 ? " home" : " homes") + " left today" : "Round complete"),
      fill: wk ? Math.round(pct * 0.96) : Math.min(96, Math.round((doneN + 0.3) / 6 * 96)), knobX: wk ? 57 : 1
    };
    var pend = pendingIdx.map(function (k) { return { k: k, id: VISITS[k].id, node: MAP.stop[VISITS[k].id], pt: mapPt(MAP.stop[VISITS[k].id]) }; });
    var best = null, bestD = 1e9;
    permute(pend).forEach(function (pp) { var d = 0, cur = MAP.you; pp.forEach(function (q) { d += mapRoute(cur, q.node).len; cur = q.node; }); if (d < bestD) { bestD = d; best = pp; } });
    best = best || [];
    var youP = mapPt(MAP.you);
    var routeD = mapPathD([MAP.you].concat(best.map(function (q) { return q.node; }))).d;
    var doneNodes = MAP.doneStatic.concat(s.done.map(function (k) { return MAP.stop[VISITS[k].id]; }));
    var doneD = mapPathD(doneNodes.concat([MAP.you])).d;
    var donePts = doneNodes.map(function (k) { var p = mapPt(k); return { x: p[0], y: p[1] }; });
    var km = bestD * 0.011;
    var map = {
      routeD: best.length ? routeD : "M " + youP[0] + " " + youP[1], you: { x: youP[0], y: youP[1], lx: youP[0] - 14, ly: youP[1] + 12 },
      doneD: doneD, done: donePts,
      summary: best.length ? km.toFixed(1) + " km · " + Math.max(5, Math.round(km / 4.5 * 60)) + " min" : "Round complete",
      sub: best.length ? "Shortest walking order, updates as you finish" : "Every home visited today",
      pins: best.map(function (q, j) { var x = VISITS[q.k]; return { n: j + 1, name: x.person, color: MAP.color[q.id], left: q.pt[0] - 14, top: q.pt[1] - 34, label: "Stop " + (j + 1) + ": " + x.person, open: function () { openVisit(q.k); } }; })
    };
    var visitCards = pendingIdx.map(function (k) {
      var x = VISITS[k];
      return Object.assign({ person: x.person, detail: x.homeDetail, tag: x.tag, soft: x.soft, accent: x.accent, open: function () { openVisit(k); } }, typeFlags(x.id));
    });
    var doneRows = [];
    s.done.forEach(function (k, j) { var x = VISITS[k]; doneRows.push({ person: x.person, what: x.typeLabel, time: DONE_TIMES[j], open: function () { openVisit(k); } }); });
    STATIC_DONE.forEach(function (d) { doneRows.push({ person: d.person, what: d.what, time: d.time, open: function () { go("records"); } }); });
    var roundTabs = [["today", "Today"], ["week", "Weekly"]].map(function (t) { var sel = (s.homeTab || "today") === t[0]; return { label: t[1], sel: sel ? "true" : "false", op: sel ? "1" : "0.85", go: function () { self.setState({ homeTab: t[0] }); } }; });

    /* ---------- Visits ---------- */
    var vtabs = [["today", "Today"], ["week", "This week"], ["overdue", "Overdue"]].map(function (t) {
      var on = s.vtab === t[0];
      return { label: t[1], sel: on ? "true" : "false", go: function () { self.setState({ vtab: t[0] }); }, bg: on ? "#DCE6FF" : "transparent", fg: on ? "#13286E" : "#4A4F6A" };
    });
    var BAR = { nb: "#D93F55", pg: "#E0A32E", ncd: "#3B6BE0", tb: "#7B6BC9" };
    var pill = function (kind) { return { Planned: ["#EEF2FC", "#4A4F6A"], New: ["#3B6BE0", "#FFFFFF"], Next: ["#3B6BE0", "#FFFFFF"], "To do": ["#EEF2FC", "#4A4F6A"], Done: ["#DCE6FF", "#13286E"], Overdue: ["#FFE3E0", "#8C2F39"] }[kind]; };
    var visitRows = [];
    if (s.vtab === "today") {
      VISITS.forEach(function (x, k) {
        var d = isDone(k); var st = d ? "Done" : (k === pendingIdx[0] ? "Next" : "To do"); var c = pill(st);
        visitRows.push({ person: x.person, detail: x.typeLabel, when: d ? "Done today" : "Today", bar: d ? "#C9D3EE" : BAR[x.id], status: st, pillBg: c[0], pillFg: c[1], open: function () { openVisit(k); } });
      });
      STATIC_DONE.forEach(function (x) { var c = pill("Done"); visitRows.push({ person: x.person, detail: x.what, when: "Done " + x.time, bar: "#C9D3EE", status: "Done", pillBg: c[0], pillFg: c[1], open: function () { go("records"); } }); });
    } else {
      var src = s.vtab === "week" ? WEEK.slice() : OVERDUE;
      if (s.vtab === "week" && s.houseAdded) src.splice(3, 0, { person: "Sita Pandey", detail: "New pregnancy · first check-up", when: "Thu 3 Dec", bar: "#E0A32E", fresh: true });
      src.forEach(function (x) {
        var st = s.vtab === "overdue" ? "Overdue" : (x.fresh ? "New" : "Planned"); var c = pill(st);
        visitRows.push({ person: x.person, detail: x.detail, when: x.when, bar: x.bar, status: st, pillBg: c[0], pillFg: c[1], open: noop });
      });
    }

    /* ---------- New household / profile ---------- */
    var nhN = Math.min(s.nh, NH_LINES.length);
    var nhFieldsOn = {}, nhMemOn = [];
    NH_LINES.slice(0, nhN).forEach(function (l) { l.fields.forEach(function (f) { nhFieldsOn[f] = true; }); l.mem.forEach(function (m) { nhMemOn.push(m); }); });
    var nhFields = ["head", "addr", "abha"].map(function (f) { return { k: NH_FIELDS[f][0], v: nhFieldsOn[f] ? NH_FIELDS[f][1] : "Listening…", fg: nhFieldsOn[f] ? "#1B1F3B" : "#7A8099" }; });
    var nhMembers = nhMemOn.filter(function (m) { return !!NH_MEMBERS[m].tag && m !== 1; }).map(function (m) { var x = NH_MEMBERS[m]; var t = TONE[x.tone]; return { ini: x.ini, name: x.name, meta: x.meta, tag: x.tag, bg: t.bg, fg: t.fg }; });
    var nhFinished = nhN >= NH_LINES.length;
    var profileActions = PROFILE_ACTIONS.map(function (p) { var t = TONE[p.tone]; return { ini: p.ini, who: p.who, action: p.action, bg: t.bg, fg: t.fg }; });

    /* ---------- Visit: shared ---------- */
    var vv = Object.assign({}, v, typeFlags(v.id), { title: v.typeLabel + " · " + v.person });
    var order = [];
    v.sections.forEach(function (sec) { sec[1].forEach(function (id) { order.push(id); }); });

    var captured = {}, seq = [], allLines = [], finished = false, li = 0, total = 1, capValues = {};
    var chipOfDemo = function (c, l) {
      var it = v.items[c]; var t = TONE[it.tone || "ok"];
      var label = l.follow ? (it.dc || (it.c || it.k) + ": " + String(it.done).toLowerCase()) : (it.chip || it.k);
      return { t: label, bg: t.bg, fg: t.fg };
    };
    var lineView = function (l, text, caps, op) {
      return { who: l.who + (l.follow && l.me ? " · follow-up" : "") + (l.repeat ? " · repeat" : "") + (l.noisy && l.who !== "Unclear" ? " · noisy" : ""),
        text: text, align: l.me ? "flex-end" : "flex-start", bg: l.me ? "#3B6BE0" : "#FFFFFF", fg: l.me ? "#FFFFFF" : (l.noisy ? "#7A8099" : "#1B1F3B"),
        bdr: l.noisy ? "inset 0 0 0 1.5px #F0A5AE" : "none", op: op, caps: caps, hasCaps: caps.length > 0, flip: noop, tip: "" };
    };
    var noisyChip = [{ t: "Didn't catch that · asking again", bg: "#FFE3E0", fg: "#8C2F39" }];
    var askedOrder = [], askedSet = {};
    var markAsked = function (ids) { ids.forEach(function (id) { if (order.indexOf(id) >= 0 && !askedSet[id]) { askedSet[id] = true; askedOrder.push(id); } }); };
    var askChips = function (ids) { return ids.filter(function (id) { return v.items[id]; }).map(function (id) { return { t: "Asked: " + (v.items[id].c || v.items[id].k), bg: "#EEF2FC", fg: "#1B3FA8" }; }); };

    if (!mic) {
      var sc = this.script(s.vi);
      total = sc.length;
      li = Math.min(s.li, total);
      sc.slice(0, li).forEach(function (l) { l.caps.forEach(function (c) { captured[c] = true; if (seq.indexOf(c) < 0 && order.indexOf(c) >= 0) seq.push(c); }); });
      finished = li >= total;
      allLines = sc.slice(0, li).map(function (l) {
        var asks = l.me ? itemTopics(v.id, l.text) : [];
        markAsked(asks);
        return lineView(l, l.text, l.noisy ? noisyChip : l.caps.map(function (c) { return chipOfDemo(c, l); }).concat(askChips(asks.filter(function (id) { return l.caps.indexOf(id) < 0; }))), "1");
      });
      if (!finished && s.w > 0) {
        var cl = sc[li]; var partial = cl.text.split(" ").slice(0, s.w).join(" ");
        var pAsks = cl.me ? itemTopics(v.id, partial) : [];
        markAsked(pAsks);
        allLines.push(lineView(cl, partial + " …", askChips(pAsks), "0.8"));
      }
    } else {
      Object.keys(s.mic.cap).forEach(function (id) { if (v.items[id]) { captured[id] = true; capValues[id] = s.mic.cap[id]; } });
      seq = s.mic.seq.filter(function (id) { return order.indexOf(id) >= 0; });
      allLines = s.mic.lines.map(function (l, i) {
        var caps = l.noisy ? noisyChip : l.caps.filter(function (id) { return v.items[id]; }).map(function (id) { var c = s.mic.cap[id]; var t = TONE[(c && c.tone) || "ok"]; return { t: (v.items[id].c || v.items[id].k) + ": " + (c ? c.v : ""), bg: t.bg, fg: t.fg }; });
        if (l.me) { markAsked(l.asks || []); caps = caps.concat(askChips((l.asks || []).filter(function (id) { return l.caps.indexOf(id) < 0; }))); }
        var lv = lineView(l, l.text, caps, "1");
        lv.flip = function () { self.flipSpeaker(i); };
        lv.tip = l.noisy ? "" : "Tap to switch speaker";
        return lv;
      });
      if (s.mic.interim) {
        // Shown on the speaker's side straight away, before the sentence ends.
        var iMe = !!s.mic.interimMe; var iAsks = iMe ? itemTopics(v.id, s.mic.interim) : [];
        markAsked(iAsks);
        allLines.push(lineView({ who: (iMe ? "Sunita" : "Family") + " · speaking", me: iMe }, s.mic.interim + " …", askChips(iAsks), "0.8"));
      }
    }
    var capCount = order.filter(function (id) { return captured[id]; }).length;
    var allCaptured = capCount === order.length;
    var paused = mic ? s.mic.status !== "listening" : (!!s.sheet || !s.playing);

    var waitingAns = askedOrder.filter(function (id) { return !captured[id]; });
    var tickIds = seq.concat(waitingAns, order.filter(function (id) { return seq.indexOf(id) < 0 && waitingAns.indexOf(id) < 0; }));
    var ticker = tickIds.map(function (id, k) {
      var it = v.items[id]; var done = k < seq.length; var now = k === seq.length; var askedNow = !done && askedSet[id];
      var val = mic ? (s.mic.cap[id] ? s.mic.cap[id].v : "") : (it.s === "missing" ? it.done : it.v);
      return { t: done ? it.k + " · " + val : (askedNow ? "Asked · waiting for the answer: " + (it.c || it.k) : it.ask), done: done, asked: !!askedNow,
        op: done ? "0.55" : (now ? "1" : "0.6"), w: now ? "600" : "400", fg: now ? "#1B1F3B" : "#4A4F6A",
        dotBg: done ? "#3B6BE0" : "#FFFFFF", dotBorder: done || now || askedNow ? "#3B6BE0" : "#C9D3EE" };
    });
    if (seq.length === order.length) ticker.push({ t: "All information collected. You can finish.", done: true, op: "0.55", w: "400", fg: "#4A4F6A", dotBg: "#3B6BE0", dotBorder: "#3B6BE0" });
    var tickerY = -Math.max(0, Math.min(seq.length, ticker.length - 1) - 1) * 46;
    var pendingN = order.length - seq.length;
    var checklist = order.map(function (id) { var on = !!captured[id]; var ak = !on && !!askedSet[id]; return { k: v.items[id].c || v.items[id].k, on: on, asked: ak, bg: on ? "#3B6BE0" : "#FFFFFF", border: on || ak ? "#3B6BE0" : "#9DB5F5" }; });
    var askedOpen = waitingAns.length;

    var speaking, rec, unclear = false, wave, secsAll;
    if (!mic) {
      var scr = this.script(s.vi);
      var prevL = li > 0 ? scr[li - 1] : null;
      unclear = !paused && !finished && !!prevL && !!prevL.noisy;
      speaking = s.sheet ? "Transcript paused while you ask" : (!s.playing ? "Paused" : (finished ? "Conversation complete" : (unclear ? "Didn't catch that, please repeat" : (scr[li].me ? "You are speaking…" : scr[li].who + " is speaking…"))));
      rec = s.sheet ? { label: "Paused · Saathi open", dot: "#FFD1CE" } : (!s.playing ? { label: "Paused · " + v.person, dot: "#FFD1CE" } : (finished ? { label: "Done listening · " + v.person, dot: "#FFD1CE" } : { label: "Listening · " + v.person, dot: "#FF9AA6" }));
      wave = WAVE.map(function (h, k) { var hh = paused || finished ? 4 : Math.max(4, Math.round(h * (0.45 + 0.55 * (((k * 7 + s.w * 5 + li * 3) % 10) / 10)))); return { h: hh, c: k % 4 === 0 ? "#FFD1CE" : "#9DB5F5" }; });
      secsAll = finished ? 72 : Math.round(li * 72 / total + s.w * 0.6);
    } else {
      var st = s.mic.status;
      unclear = st === "listening" && s.mic.unclear;
      speaking = s.sheet ? "Microphone paused while you ask" : st === "error" ? s.mic.err : st === "starting" ? "Starting the microphone…" : st !== "listening" ? "Paused" :
        (unclear ? "Didn't catch that, please repeat" : (s.mic.interim ? "Hearing you…" : "Listening… talk normally with the family"));
      rec = s.sheet ? { label: "Paused · Saathi open", dot: "#FFD1CE" } : st === "listening" ? { label: "Listening · " + v.person, dot: "#FF9AA6" } : { label: (st === "error" ? "Mic problem · " : "Paused · ") + v.person, dot: "#FFD1CE" };
      var lv = s.level;
      wave = WAVE.map(function (h, k) { var a = lv && st === "listening" ? lv[k] || 0 : 0; return { h: Math.max(4, Math.round(4 + a * 26)), c: k % 4 === 0 ? "#FFD1CE" : "#9DB5F5" }; });
      secsAll = s.mic.t0 ? Math.round((Date.now() - s.mic.t0) / 1000) : 0;
    }
    var mm = Math.floor(secsAll / 60), ss = secsAll % 60;
    var timer = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;

    /* ---------- Check the form ---------- */
    var pendingReview = 0;
    var sections = v.sections.map(function (sec) {
      return { name: sec[0], fields: sec[1].map(function (id) {
        var it = v.items[id];
        var confirmed = !!s.checked[id];
        var stKey, value, q;
        if (mic) {
          var c = capValues[id];
          if (c) { stKey = c.check ? "check" : "heard"; value = c.v; q = c.q; }
          else if (s.mic.asked[id]) { stKey = "check"; value = "Asked, no clear answer"; q = ""; }
          else { stKey = "missing"; value = "Not asked"; q = ""; }
        } else {
          var follow = it.s === "missing" && captured[id];
          stKey = follow ? "heard" : it.s;
          value = follow || (confirmed && it.s === "missing") ? it.done : it.v;
          q = follow ? it.fa : (it.q || "");
        }
        var needs = (stKey === "check" || stKey === "missing") && !confirmed;
        if (needs) pendingReview++;
        var stl = confirmed && stKey !== "heard" ? FIELD.done : FIELD[stKey];
        return { k: it.k, v: value, quote: "Heard: \"" + q + "\"", hasQuote: !!q, label: stl.label, dot: stl.dot, fg: stl.fg,
          needsTap: needs, tapFg: stKey === "missing" ? "#8C2F39" : "#6B4A00",
          tapLabel: stKey === "missing" ? (mic ? "Asked · add later" : "Asked: " + it.done) : "Looks right",
          confirm: function () { var cc = Object.assign({}, s.checked); cc[id] = true; self.setState({ checked: cc }); } };
      }) };
    });

    /* ---------- Advice + saved ---------- */
    var SUGG = { blue: ["#DCE6FF", "#13286E"], amber: ["#FFEBC7", "#6B4A00"], red: ["#FFE3E0", "#8C2F39"] };
    var suggestions = v.suggestions.map(function (g, k) { var t = SUGG[g[2]]; return { n: k + 1, tag: g[0], text: g[1], bg: t[0], fg: t[1] }; });
    var questions = v.questions.map(function (q, k) { return { q: q[0], ask: function () { self.setState({ ask: k === s.ask ? -1 : k }); }, border: k === s.ask ? "#3B6BE0" : "#C9D3EE" }; });
    var answer = s.ask >= 0 ? { a: v.questions[s.ask][1], src: "From: " + v.questions[s.ask][2] } : { a: "", src: "" };
    var MONO = { Sh: ["#DCE6FF", "#13286E"], MCP: ["#FFEBC7", "#6B4A00"], AN: ["#DCE6FF", "#13286E"], XL: ["#DCE6FF", "#13286E"], WA: ["#DCE6FF", "#13286E"], BP: ["#FFEBC7", "#6B4A00"], NCD: ["#DCE6FF", "#13286E"], NK: ["#E9E1FF", "#3B2D73"] };
    var destList = v.dests.map(function (d) { var c = MONO[d[0]] || ["#EEF2FC", "#1B1F3B"]; return { mono: d[0], name: d[1], what: d[2], bg: c[0], fg: c[1] }; });

    /* ---------- Ask ---------- */
    var chat = [{ who: "Saathi", text: CHAT_HELLO, align: "flex-start", bg: "#FFFFFF", fg: "#1B1F3B", hasSrc: false, src: "" }];
    s.chat.forEach(function (e) {
      var q = typeof e === "number" ? CHAT_QA[e][0] : e.q;
      var a = typeof e === "number" ? CHAT_QA[e][1] : e.ans.a;
      var srcT = typeof e === "number" ? "From: " + CHAT_QA[e][2] : e.ans.src;
      chat.push({ who: "Sunita", text: q, align: "flex-end", bg: "#3B6BE0", fg: "#FFFFFF", hasSrc: false, src: "" });
      chat.push({ who: "Saathi", text: a, align: "flex-start", bg: "#FFFFFF", fg: "#1B1F3B", hasSrc: true, src: srcT });
    });
    var chatChips = [];
    var askedQ = s.chat.map(function (e) { return typeof e === "number" ? e : e.qi; });
    CHAT_QA.forEach(function (q, qi) { if (askedQ.indexOf(qi) < 0 && chatChips.length < 2) chatChips.push({ q: q[0], ask: function () { self.setState({ chat: s.chat.concat([qi]) }); } }); });

    /* ---------- Records ---------- */
    var recRaw = [];
    s.done.slice().reverse().forEach(function (k) {
      var x = VISITS[k]; var j = s.done.indexOf(k);
      var col = [];
      Object.keys(x.items).forEach(function (id) { var it = x.items[id]; if (it.chip && col.length < 5) col.push(it.chip); });
      recRaw.push({ person: x.person, type: x.typeLabel + " · Today " + DONE_TIMES[j], mono: { nb: "NB", pg: "PG", ncd: "NCD", tb: "TB" }[x.id], soft: x.soft, accent: x.accent,
        pay: VISIT_INC[x.id].map(function (e) { var i = incById(e.inc); return rupees(i.amt) + " " + (e.st === "building" ? "later" : "waiting"); }).join(" · "), collected: col, dests: x.dests.filter(function (d) { return d[0] !== "MCP" && d[0] !== "BP"; }).map(function (d) { return [d[1], d[2].indexOf("approve") >= 0 ? "Waiting for ANM" : (d[0] === "WA" ? "Posted" : "Synced")]; }), docs: x.docs });
    });
    if (s.houseAdded) recRaw.push({ person: "Pandey family", type: "New household · Today", mono: "HH", soft: "#DCE6FF", accent: "#13286E", pay: "₹300 ANC later · ₹50 ABHA later",
      collected: ["5 members", "Sita pregnant 3 mo", "Aarav MR2 due", "2 adults 30+"], dests: [["Household line list", "Synced"], ["NCD family folder", "Synced"], ["RCH, via ANM", "Synced"], ["Shaishav child profile", "Synced"]], docs: "Household survey format, eligible couple register" });
    var PAST_PAY = { "Kamla ji": "₹50 · Approved", "Pooja": "₹10 ABHA · Waiting for approval" };
    PAST_RECORDS.forEach(function (r) { recRaw.push(Object.assign({ pay: PAST_PAY[r.person] || "" }, r)); });
    var waitingN = 0;
    var records = recRaw.map(function (r, j) {
      var open = s.recOpen === j;
      var waiting = r.dests.some(function (d) { return d[1].indexOf("Waiting") >= 0; });
      if (waiting) waitingN++;
      return { person: r.person, type: r.type, mono: r.mono, soft: r.soft, accent: r.accent,
        status: waiting ? "ANM to approve" : "Synced", stBg: waiting ? "#FFEBC7" : "#DCE6FF", stFg: waiting ? "#6B4A00" : "#13286E",
        open: open, exp: open ? "true" : "false", toggle: function () { self.setState({ recOpen: open ? -1 : j }); },
        collected: r.collected.map(function (c) { return { t: c }; }),
        dests: r.dests.map(function (d) { return { name: d[0], st: d[1], fg: d[1].indexOf("Waiting") >= 0 ? "#6B4A00" : "#1B3FA8" }; }),
        pay: r.pay, docs: "Documents: " + r.docs };
    });
    var recStats = { week: 16 + recRaw.length, forms: 9 + recRaw.length, pending: waitingN };


    /* ---------- Earnings and incentives ---------- */
    var earnTab = s.earnTab || "today";
    var incOfVisit = function (vid, cap) {
      return VISIT_INC[vid].filter(function (e) { return !e.need || !cap || e.need.every(function (id) { return cap[id]; }); })
        .map(function (e) { var inc = incById(e.inc); return { inc: inc, st: e.st, note: e.note }; });
    };
    var earnItems = [];
    s.done.forEach(function (k, j) {
      var x = VISITS[k];
      incOfVisit(x.id, null).forEach(function (d, n) {
        earnItems.push({ key: "v" + k + "_" + n, who: x.person, what: d.inc.act, amt: d.inc.amt, st: d.st, note: d.note, approver: d.inc.approver, when: "today", time: "Today " + DONE_TIMES[j] });
      });
    });
    if (s.houseAdded) {
      earnItems.push({ key: "hh1", who: "Sita Pandey", what: "Ensuring antenatal care", amt: 300, st: "building", when: "today", time: "Today", note: "Pregnancy found early. ₹300 once her ANC check-ups are done." });
      earnItems.push({ key: "hh2", who: "Pandey family", what: "ABHA IDs created (5 members)", amt: 50, st: "building", when: "today", time: "Today", note: "₹10 per ID after the family gives consent." });
    }
    (s.claims || []).forEach(function (c, i) {
      var inc = incById(c);
      earnItems.push({ key: "c" + i, who: "Your claim", what: inc.act, amt: inc.amt, st: "waiting", when: "today", time: "Today", approver: inc.approver, note: inc.cond });
    });
    EARN_STATIC.forEach(function (e, i) { earnItems.push(Object.assign({ key: "s" + i }, e)); });
    var inPeriod = function (e, p) { return p === "month" || e.when === "today" || (p === "week" && e.when === "week"); };
    var sumOf = function (p, st) { return earnItems.filter(function (e) { return inPeriod(e, p) && e.st === st; }).reduce(function (a, e) { return a + e.amt; }, 0); };
    var ePaid = sumOf(earnTab, "paid"), eAppr = sumOf(earnTab, "approved"), eWait = sumOf(earnTab, "waiting"), eTot = ePaid + eAppr + eWait;
    var pctOf = function (n) { return eTot ? Math.round(n / eTot * 1000) / 10 : 0; };
    var reminded = s.reminded || {};
    var itemView = function (e) {
      var stl = PAY_ST[e.st];
      return { who: e.who, what: e.what, amt: rupees(e.amt), time: e.time, note: e.note || "", stLabel: stl.label, stBg: stl.bg, stFg: stl.fg,
        approver: e.approver ? e.approver + " to approve" : "",
        remindLabel: reminded[e.key] ? "Reminder sent ✓" : "Remind", remindFg: reminded[e.key] ? "#4A4F6A" : "#1B3FA8", remindBorder: reminded[e.key] ? "#C9D3EE" : "#9DB5F5",
        remind: function () { var r = Object.assign({}, reminded); r[e.key] = true; self.setState({ reminded: r }); } };
    };
    var waitingAll = earnItems.filter(function (e) { return e.st === "waiting"; });
    var waitSum = waitingAll.reduce(function (a, e) { return a + e.amt; }, 0);
    var approvedAll = earnItems.filter(function (e) { return e.st === "approved"; }).reduce(function (a, e) { return a + e.amt; }, 0);
    var buildingAll = earnItems.filter(function (e) { return e.st === "building"; });

    // "Not sure what counts?" finder
    var findQ = s.findQ || "";
    var claims = s.claims || [];
    var findRes = findQ ? findIncentives(findQ).map(function (inc) {
      var added = claims.indexOf(inc.id) >= 0;
      return { act: inc.act, prog: inc.prog, amt: rupees(inc.amt), cond: inc.cond, approver: inc.approver + " approves",
        addLabel: added ? "Added to my claims ✓" : "Add to my claims", addBg: added ? "#EEF2FC" : "#3B6BE0", addFg: added ? "#4A4F6A" : "#FFFFFF",
        add: function () { if (!added) self.setState({ claims: claims.concat([inc.id]) }); } };
    }) : [];
    var progs = [];
    INCENTIVES.forEach(function (inc) { if (progs.indexOf(inc.prog) < 0) progs.push(inc.prog); });
    var catalog = progs.map(function (pg) {
      var open = s.catOpen === pg;
      var list = INCENTIVES.filter(function (inc) { return inc.prog === pg; });
      return { name: pg, count: list.length + (list.length === 1 ? " activity" : " activities"), open: open, exp: open ? "true" : "false", sign: open ? "−" : "+",
        toggle: function () { self.setState({ catOpen: open ? "" : pg }); },
        items: list.map(function (inc) { return { act: inc.act, amt: rupees(inc.amt), cond: inc.cond }; }) };
    });

    var earn = {
      tabs: [["today", "Today"], ["week", "This week"], ["month", "This month"]].map(function (t) {
        var on = earnTab === t[0];
        return { label: t[1], short: t[0] === "today" ? "Today" : (t[0] === "week" ? "Week" : "Month"), sel: on ? "true" : "false", bg: on ? "#DCE6FF" : "transparent", fg: on ? "#13286E" : "#4A4F6A",
          homeBg: on ? "#3B6BE0" : "transparent", homeFg: on ? "#FFFFFF" : "#4A4F6A", go: function () { self.setState({ earnTab: t[0] }); } };
      }),
      total: rupees(eTot), label: { today: "Earned today", week: "Earned this week", month: "Earned this month" }[earnTab],
      paid: rupees(ePaid), approved: rupees(eAppr), waiting: rupees(eWait),
      paidW: pctOf(ePaid), apprW: pctOf(eAppr), waitW: pctOf(eWait),
      waitCount: waitingAll.length, waitSum: rupees(waitSum),
      waitingList: waitingAll.map(itemView),
      building: buildingAll.map(itemView), hasBuilding: buildingAll.length > 0,
      buildSum: rupees(buildingAll.reduce(function (a, e) { return a + e.amt; }, 0)),
      list: earnItems.filter(function (e) { return inPeriod(e, earnTab) && e.st !== "building"; }).map(itemView),
      listTitle: { today: "Today's work", week: "This week's work", month: "This month's work" }[earnTab],
      next: rupees(approvedAll) + " approved · paid to your bank on " + NEXT_PAYMENT_DATE,
      homeLine: waitingAll.length + " waiting for approval · " + rupees(waitSum),
      findQ: findQ, hasFind: !!findQ, findRes: findRes, noFind: !!findQ && findRes.length === 0,
      examples: FIND_EXAMPLES.map(function (q) { return { q: q, ask: function () { self.setState({ findQ: q }); } }; }),
      find: function (q) { self.setState({ findQ: q }); },
      catalog: catalog
    };

    // Incentives the current visit counts toward, found from what was heard.
    var vIncs = incOfVisit(v.id, captured);
    var vWait = vIncs.filter(function (d) { return d.st === "waiting"; }).reduce(function (a, d) { return a + d.inc.amt; }, 0);
    var vLater = vIncs.filter(function (d) { return d.st === "building"; }).reduce(function (a, d) { return a + d.inc.amt; }, 0);
    var visitPay = {
      head: rupees(vWait) + " after approval" + (vLater ? " · " + rupees(vLater) + " later" : ""),
      count: vIncs.length + (vIncs.length === 1 ? " incentive found in this visit" : " incentives found in this visit"),
      items: vIncs.map(function (d) { var stl = PAY_ST[d.st]; return { act: d.inc.act, amt: rupees(d.inc.amt), note: d.note,
        stLabel: d.st === "building" ? "Later" : d.inc.approver + " to approve", stBg: stl.bg, stFg: stl.fg }; })
    };

    /* ---------- Bottom bar ---------- */
    var primary = null;
    var P = function (label, fn, micIcon, bg) { return { label: label, bg: bg || "#3B6BE0", mic: !!micIcon, go: fn }; };
    var startVisit = function () {
      if (!s.consent) return;
      self.setState({ screen: "live", li: 0, w: 0, gap: 0, playing: true, sheet: false, sq: 0, mic: freshMic() });
      if (s.mode === "mic") setTimeout(function () { self.micStart(); }, 0);
    };
    if (s.screen === "brief") primary = P("Start listening", startVisit, true, s.consent ? "#3B6BE0" : "#9DA3BA");
    else if (s.screen === "live") {
      if (mic) primary = P(capCount ? "Finish · check the form" : "Waiting for the first answer…", function () { if (capCount) { self.micStop(); self.setState({ screen: "review" }); } }, false, capCount ? "#1B3FA8" : "#9DA3BA");
      else if (allCaptured && finished) primary = P("Finish · check the form", function () { go("review"); }, false, "#1B3FA8");
      else primary = P(s.playing ? "Pause" : "Resume listening", function () { self.setState({ playing: !s.playing }); }, !s.playing, s.playing ? "#4A4F6A" : "#3B6BE0");
    }
    else if (s.screen === "review") primary = P(pendingReview ? "Continue (" + pendingReview + " to check)" : "All good · continue", function () { self.setState({ screen: "guide", ask: -1 }); });
    else if (s.screen === "guide") primary = P("Haan, save and share", function () { var d = s.done.slice(); if (d.indexOf(s.vi) < 0) d.push(s.vi); self.setState({ screen: "sent", done: d, recOpen: 0 }); }, true);
    else if (s.screen === "sent") primary = P("Done · back to home", function () { self.setState({ screen: "home" }); }, false, "#1B3FA8");
    else if (s.screen === "newhouse") primary = P("Create profile", function () { self._nhT = 0; self.setState({ screen: "profile", houseAdded: true, nh: NH_LINES.length }); }, false, "#1B3FA8");
    else if (s.screen === "profile") primary = P("Done · see this week", function () { self.setState({ screen: "visits", vtab: "week" }); }, false, "#1B3FA8");

    var tabOf = { home: "home", visits: "visit", newhouse: "visit", profile: "visit", brief: "visit", live: "visit", review: "visit", guide: "visit", sent: "visit", ask: "ask", earnings: "earn", records: "records" };
    var activeTab = tabOf[s.screen];
    var nav = ["home", "visit", "ask", "earn", "records"].map(function (t, k) {
      var on = t === activeTab;
      return { label: ["Home", "Visits", "Ask", "Earnings", "Records"][k], bg: on ? "#DCE6FF" : "transparent", fg: on ? "#13286E" : "#4A4F6A", w: on ? "600" : "400",
        cur: on ? "page" : "false", isHome: k === 0, isVisits: k === 1, isAsk: k === 2, isEarn: k === 3, isRecords: k === 4,
        go: function () { go(["home", "visits", "ask", "earnings", "records"][k]); } };
    });

    /* ---------- listening mode picker (Before the visit) ---------- */
    var modes = [["demo", "Demo conversation"], ["mic", "My microphone"]].map(function (m) {
      var on = s.mode === m[0];
      return { label: m[1], sel: on ? "true" : "false", bg: on ? "#DCE6FF" : "transparent", fg: on ? "#13286E" : "#4A4F6A", go: function () { self.setState({ mode: m[0] }); } };
    });
    var modeNote = s.mode === "demo" ? "Plays a recorded Hinglish visit. Works anywhere."
      : (!V.supported ? "Live listening needs Chrome or Edge. Switch to the demo on this browser."
        : (s.ai.available ? "Listens in Hindi or Hinglish · AI connected (" + s.ai.provider + ")" : "Listens in Hindi or Hinglish · AI key not set, using built-in rules"));

    var sheetQs = v.questions.map(function (q, k) { return { q: q[0], ask: function () { self.setState({ sq: k, sheetCustom: null }); }, border: k === s.sq && !s.sheetCustom ? "#3B6BE0" : "#C9D3EE" }; });
    var sheetAnswer = s.sheetCustom ? s.sheetCustom : (s.sq >= 0 ? { a: v.questions[s.sq][1], src: "From: " + v.questions[s.sq][2] } : { a: "", src: "" });

    return {
      v: vv, round: round, roundTabs: roundTabs, map: map, visitCards: visitCards, doneRows: doneRows, hasPending: pendingIdx.length > 0,
      isHome: s.screen === "home", isBrief: s.screen === "brief", isLive: s.screen === "live",
      isReview: s.screen === "review", isGuide: s.screen === "guide", isSent: s.screen === "sent",
      isVisits: s.screen === "visits", isNewHouse: s.screen === "newhouse", isProfile: s.screen === "profile",
      isAsk: s.screen === "ask", isRecords: s.screen === "records", isEarnings: s.screen === "earnings",
      earn: earn, visitPay: visitPay, goEarnings: function () { go("earnings"); },
      goBack: function () { go("visits"); },
      goNewHouse: function () { self._nhT = 0; self.setState({ screen: "newhouse", nh: 1 }); },
      vtabs: vtabs, visitRows: visitRows,
      nhShown: NH_LINES.slice(0, nhN).map(function (l) { return { text: l.text }; }),
      nhFields: nhFields, nhMembers: nhMembers, nhCount: nhMemOn.length + (nhMemOn.length === 1 ? " member so far" : " members so far"), nhHasAsk: nhFinished,
      profileActions: profileActions, createdIn: CREATED_IN.map(function (t) { return { t: t }; }),
      chat: chat, chatChips: chatChips, hasChips: chatChips.length > 0,
      askText: function (t) { self.askText(t); }, askByMic: function () { self.askByMic(); },
      askMicBg: s.askListening ? "#D93F55" : "#3B6BE0", askHint: s.askListening ? "Listening… ask your question" : "Type or speak your question",
      askNote: s.askNote || "", hasAskNote: !!s.askNote,
      records: records, recStats: recStats,
      lastNotes: v.lastNotes.map(function (t) { return { t: t }; }),
      itemCount: order.length,
      todayChips: order.map(function (id) { return { t: v.items[id].b || v.items[id].k }; }),
      modes: modes, modeNote: modeNote,
      consentAria: s.consent ? "true" : "false",
      consent: s.consent ? { track: "#3B6BE0", justify: "flex-end" } : { track: "#C9D3EE", justify: "flex-start" },
      toggleConsent: function () { self.setState({ consent: !s.consent }); },
      timer: timer, wave: wave,
      capLabel: capCount + " of " + order.length + " collected",
      capW: Math.round(capCount / order.length * 354 * 10) / 10,
      checklist: checklist, checkHead: allCaptured ? { label: "All collected", fg: "#1B3FA8" } : { label: capCount + " of " + order.length + (askedOpen ? " · " + askedOpen + " asked" : ""), fg: "#4A4F6A" },
      speaking: speaking, speakFg: unclear ? "#FFD1CE" : "#FFFFFF", speakW: unclear ? "600" : "400", rec: rec,
      allLines: allLines, noLines: allLines.length === 0 && mic, ticker: ticker, tickerY: tickerY,
      askHead: pendingN ? "Ask next · " + pendingN + " still needed" : "Ask next · all done",
      lineCount: mic ? "Sunita right · family left" : allLines.length + (allLines.length === 1 ? " line" : " lines") + " · scrolls",
      speakerHint: mic && s.mic.lines.length > 0 && s.mic.lines.length < 6, 
      sheetOpen: s.screen === "live" && !!s.sheet,
      openSheet: function () { if (mic) self.micStop(); self.setState({ sheet: true, sq: 0, sheetCustom: null }); },
      closeSheet: function () { self.setState({ sheet: false, playing: true }); if (mic) self.micStart(); },
      sheetAsk: function (t) { self.setState({ sheetCustom: answerFor(t, v), sq: -1 }); },
      sheetQs: sheetQs, sheetHasAnswer: !!sheetAnswer.a, sheetAnswer: sheetAnswer,
      sections: sections,
      reviewCount: pendingReview ? pendingReview + (pendingReview === 1 ? " thing" : " things") + " to check · the rest was heard clearly" : "Everything confirmed · ready to save",
      suggestions: suggestions, questions: questions, hasAnswer: s.ask >= 0, answer: answer,
      destList: destList,
      hasActions: !!primary || s.screen === "ask", isAskBar: s.screen === "ask",
      hasPrimary: !!primary, primary: primary || { label: "", bg: "#3B6BE0", mic: false, go: noop },
      isLiveBar: s.screen === "live" && !(allCaptured && finished && !mic),
      isMicBar: s.screen === "live" && mic,
      micToggleLabel: s.mic.status === "listening" ? "Pause microphone" : "Resume microphone",
      micListening: s.mic.status === "listening", micPaused: s.mic.status !== "listening",
      toggleMic: function () { if (s.mic.status === "listening") self.micStop(); else self.micStart(); },
      barShadow: s.screen === "home" ? "none" : "inset 0 1px 0 #C9D3EE",
      nav: nav
    };
  };

  window.SaathiApp = App;
})();
