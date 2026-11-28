/*
 * ASHA Saathi — built-in speech understanding (no API key needed).
 *
 * Turns one spoken sentence (Hindi in Devanagari, Hinglish in Latin script,
 * or English) into checklist items for the current visit type.
 * Each rule says which words must appear, and how to build the value.
 * A rule can mark its result "check" (risky practice or unsure) so the ASHA
 * confirms it on the form, and a tone (warn / alert) for the chip colour.
 *
 * Works in the browser (window.SaathiExtract) and in Node (module.exports).
 */
(function (root) {
  "use strict";

  // ---------- small helpers ----------
  var NEG = /(\bnahi\b|\bnahin\b|\bnai\b|\bna\b|\bno\b|\bnot\b|\bnever\b|नहीं|नही|ना\b|मत)/i;

  function norm(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[।,!?;:"“”]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Hindi number words a phone often returns as words, not digits.
  var NUMWORDS = {
    "ek": 1, "एक": 1, "do": 2, "दो": 2, "teen": 3, "तीन": 3, "char": 4, "chaar": 4, "चार": 4,
    "paanch": 5, "panch": 5, "पांच": 5, "पाँच": 5, "chhe": 6, "chah": 6, "छह": 6, "छः": 6,
    "saat": 7, "सात": 7, "aath": 8, "आठ": 8, "nau": 9, "नौ": 9, "das": 10, "दस": 10,
    "dedh": 1.5, "डेढ़": 1.5, "dhai": 2.5, "dhaai": 2.5, "ढाई": 2.5
  };
  function oneNum(w) { if (w == null) return null; if (/^\d+(?:[.,]\d+)?$/.test(w)) return parseFloat(w.replace(",", ".")); return NUMWORDS[w] != null ? NUMWORDS[w] : null; }

  // Weights said the way families say them: "2.6 kilo", "do kilo chhe sau gram", "ढाई किलो", "2 kilo 600 gram".
  function kilos(text) {
    var m = text.match(/(\S+)\s*(?:kilo|kg|किलो)(?:\s+(\S+)\s*(sau|सौ)?\s*(?:gram|grams|ग्राम)?)?/);
    if (!m) return null;
    var kg = oneNum(m[1]);
    if (kg == null) return null;
    var extra = oneNum(m[2]);
    if (extra != null) {
      if (m[3]) kg += extra / 10;             // "chhe sau" = 600 g
      else if (extra >= 100) kg += extra / 1000; // "600 gram"
    }
    return Math.round(kg * 100) / 100;
  }

  // First number in the text: digits (2.6, 2,6) or a Hindi number word.
  function num(text) {
    var m = text.match(/(\d+(?:[.,]\d+)?)/);
    if (m) return parseFloat(m[1].replace(",", "."));
    var words = text.split(" ");
    for (var i = 0; i < words.length; i++) {
      if (NUMWORDS[words[i]] != null) return NUMWORDS[words[i]];
    }
    return null;
  }

  function has(text, list) {
    for (var i = 0; i < list.length; i++) {
      if (text.indexOf(list[i]) >= 0) return true;
    }
    return false;
  }

  function neg(text) { return NEG.test(text); }

  // Keyword groups, Latin + Devanagari spellings.
  var K = {
    weight: ["wajan", "wazan", "vajan", "weight", "वजन", "वज़न", "kilo", "kg", "किलो"],
    fever: ["bukhar", "bukhaar", "बुखार", "fever", "taapman", "tapman", "तापमान", "temperature", "garam", "गरम"],
    mother: ["rekha", "रेखा", "maa", "मां", "माँ", "mother", "mujhe", "मुझे", "meri", "मेरी"],
    feed: ["doodh", "दूध", "feed", "pila", "पिला", "स्तनपान", "breastfeed"],
    latch: ["pakad", "पकड़", "pakar", "latch", "chus", "चूस", "chhati", "छाती"],
    cord: ["naal", "नाल", "nabhi", "नाभि", "cord"],
    oil: ["tel", "तेल", "oil", "ghee", "घी", "haldi", "हल्दी", "laga", "लगा"],
    eyes: ["aankh", "ankh", "आंख", "आँख", "eye"],
    discharge: ["kichad", "kichar", "कीचड़", "कीचड", "discharge", "pani", "पानी", "laal", "लाल", "sujan", "सूजन"],
    yellow: ["peela", "peele", "pila pan", "पीला", "पीले", "yellow", "hatheli", "हथेली", "talwe", "तलवे", "jaundice"],
    bleed: ["khoon", "खून", "bleeding", "bleed", "srav", "स्राव"],
    less: ["kam", "कम", "less", "reduc", "ruk", "रुक"]
  };

  // ---------- rules per visit type ----------
  // Each rule: id (item id in data.js), when(text) -> boolean, value(text) -> string,
  // optional check(text) -> boolean (needs confirmation), tone(text) -> "ok" | "warn" | "alert".
  var RULES = {
    nb: [
      { id: "mtemp", when: function (t) { return has(t, K.fever) && has(t, K.mother); },
        value: function (t) { var n = num(t); if (neg(t) && !n) return "No fever"; return n ? "About " + n + "°F" : "Fever reported"; },
        tone: function (t) { var n = num(t); return (n && n >= 100) || (!n && !neg(t)) ? "alert" : "ok"; } },
      { id: "weight", when: function (t) { return has(t, K.weight) && (kilos(t) != null || num(t) != null); },
        value: function (t) { return (kilos(t) != null ? kilos(t) : num(t)) + " kg"; },
        tone: function (t) { return (kilos(t) != null ? kilos(t) : num(t)) < 2.5 ? "alert" : "ok"; } },
      { id: "temp", when: function (t) { return has(t, K.fever) && !has(t, K.mother); },
        value: function (t) { var n = num(t); if (n) return n + "°F" + (n >= 99.5 ? ", high" : ", normal"); return neg(t) ? "Normal, no fever" : "Fever reported"; },
        tone: function (t) { var n = num(t); return (n && n >= 99.5) || (!n && !neg(t)) ? "alert" : "ok"; } },
      { id: "feed", when: function (t) { return has(t, K.feed) && !has(t, K.latch); },
        value: function (t) { var m = t.match(/(\d+)\s*(?:-|se|to|से)?\s*(\d+)?/); if (m) return m[1] + (m[2] ? "–" + m[2] : "") + " times a day"; return "Feeding reported"; } },
      { id: "latch", when: function (t) { return has(t, K.latch); },
        value: function (t) { return neg(t) ? "Poor attachment" : "Good attachment"; },
        check: function (t) { return neg(t); }, tone: function (t) { return neg(t) ? "warn" : "ok"; } },
      { id: "cord", when: function (t) { return has(t, K.cord); },
        value: function (t) { if (has(t, K.oil) && !neg(t)) return "Oil being applied"; return "Clean and dry"; },
        check: function (t) { return has(t, K.oil) && !neg(t); }, tone: function (t) { return has(t, K.oil) && !neg(t) ? "warn" : "ok"; } },
      { id: "eyes", when: function (t) { return has(t, K.eyes); },
        value: function (t) { return has(t, K.discharge) && !neg(t) ? "Mild discharge" : "Clean"; },
        check: function (t) { return has(t, K.discharge) && !neg(t); }, tone: function (t) { return has(t, K.discharge) && !neg(t) ? "warn" : "ok"; } },
      { id: "skin", when: function (t) { return has(t, K.yellow); },
        value: function (t) { return neg(t) ? "Not yellow" : "Yellow, refer today"; },
        tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "bleed", when: function (t) { return has(t, K.bleed); },
        value: function (t) { return has(t, K.less) || neg(t) ? "Reducing" : "Heavy, refer"; },
        tone: function (t) { return has(t, K.less) || neg(t) ? "ok" : "alert"; } }
    ],
    pg: [
      { id: "ifa", when: function (t) { return has(t, ["ifa", "iron", "आयरन", "laal goli", "लाल गोली", "khoon ki goli"]); },
        value: function (t) { var n = num(t); if (has(t, ["chhoot", "छूट", "miss", "band", "बंद"]) || neg(t)) return "Missed" + (n ? " for " + n + " days" : ""); return "Taking daily"; },
        tone: function (t) { return has(t, ["chhoot", "छूट", "miss", "band", "बंद"]) || neg(t) ? "warn" : "ok"; } },
      { id: "calcium", when: function (t) { return has(t, ["calcium", "कैल्शियम", "safed goli", "सफेद गोली"]); },
        value: function (t) { return neg(t) ? "Not taking" : "Taking daily"; } },
      { id: "td", when: function (t) { return has(t, ["td", "teeka", "टीका", "tika", "injection", "इंजेक्शन"]); },
        value: function (t) { return neg(t) ? "Not done" : "Both doses done"; } },
      { id: "swelling", when: function (t) { return has(t, ["sujan", "soojan", "सूजन", "swelling"]); },
        value: function (t) { return neg(t) ? "No" : "Yes"; }, tone: function (t) { return neg(t) ? "ok" : "warn"; } },
      { id: "headache", when: function (t) { return has(t, ["sar dard", "sir dard", "सर दर्द", "सिर दर्द", "headache"]); },
        value: function (t) { return neg(t) ? "No" : "Yes"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "vision", when: function (t) { return has(t, ["dhundh", "धुंध", "धुँध", "blur", "dikhai", "दिखाई"]); },
        value: function (t) { return neg(t) ? "No" : "Yes"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "bleed", when: function (t) { return has(t, K.bleed) || has(t, ["bukhar", "बुखार"]); },
        value: function (t) { return neg(t) ? "None" : "Yes, refer"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "place", when: function (t) { return has(t, ["delivery", "डिलीवरी", "janam", "जन्म", "ghar par", "घर पर", "hospital", "अस्पताल"]); },
        value: function (t) { return has(t, ["ghar", "घर", "home"]) ? "Family prefers home" : "Hospital"; },
        check: function (t) { return has(t, ["ghar", "घर", "home"]); }, tone: function (t) { return has(t, ["ghar", "घर", "home"]) ? "warn" : "ok"; } },
      { id: "transport", when: function (t) { return has(t, ["gaadi", "gadi", "गाड़ी", "गाडी", "ambulance", "एम्बुलेंस", "102", "108", "transport"]); },
        value: function (t) { return neg(t) ? "None arranged" : "Arranged"; }, tone: function (t) { return neg(t) ? "warn" : "ok"; } },
      { id: "companion", when: function (t) { return has(t, ["saath", "साथ", "saas", "सास", "pati", "पति"]); },
        value: function (t) { return has(t, ["saas", "सास"]) ? "Mother-in-law" : (has(t, ["pati", "पति"]) ? "Husband" : "Family member"); } }
    ],
    ncd: [
      { id: "age", when: function (t) { return has(t, ["saal", "साल", "umar", "उम्र", "age", "years"]) && num(t) != null; },
        value: function (t) { var n = num(t); var sc = n >= 60 ? 3 : n >= 50 ? 2 : n >= 30 ? 1 : 0; return n + " → score " + sc; } },
      { id: "tobacco", when: function (t) { return has(t, ["beedi", "bidi", "बीड़ी", "बीडी", "cigarette", "सिगरेट", "tambaku", "तंबाकू", "gutkha", "गुटखा"]); },
        value: function (t) { return neg(t) ? "No → score 0" : "Daily → score 2"; }, tone: function (t) { return neg(t) ? "ok" : "warn"; } },
      { id: "alcohol", when: function (t) { return has(t, ["sharab", "शराब", "daru", "दारू", "alcohol"]); },
        value: function (t) { return neg(t) ? "No → score 0" : "Daily → score 1"; } },
      { id: "waist", when: function (t) { return has(t, ["kamar", "कमर", "waist"]) && num(t) != null; },
        value: function (t) { var n = num(t); return n + " cm → score " + (n > 100 ? 2 : n > 90 ? 1 : 0); } },
      { id: "activity", when: function (t) { return has(t, ["kaam", "काम", "khet", "खेत", "walk", "chal", "चल", "exercise"]); },
        value: function (t) { return neg(t) ? "Less than 150 min → score 1" : "Active daily → score 0"; }, check: function () { return true; } },
      { id: "family", when: function (t) { return has(t, ["sugar", "शुगर", "bp", "बीपी", "diabetes", "heart", "दिल", "pitaji", "पिताजी", "maa ko", "मां को"]); },
        value: function (t) { return neg(t) ? "No → score 0" : "Yes → score 2"; } },
      { id: "cough", when: function (t) { return has(t, ["khansi", "khaansi", "खांसी", "खाँसी", "cough"]); },
        value: function (t) { return neg(t) ? "No" : "Yes"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "sweats", when: function (t) { return has(t, ["pasina", "paseena", "पसीना", "sweat"]); },
        value: function (t) { return neg(t) ? "No" : "Yes"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "blood", when: function (t) { return has(t, ["balgam", "बलगम", "sputum", "thook", "थूक"]); },
        value: function (t) { return neg(t) ? "No" : "Yes, refer"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "wtloss", when: function (t) { return has(t, K.weight) && has(t, K.less); },
        value: function (t) { return neg(t) && !has(t, K.less) ? "No" : "Yes, a little"; }, tone: function () { return "warn"; } }
    ],
    tb: [
      { id: "week", when: function (t) { return /\d+\s*(mein se|में से|of|out of)\s*\d+/.test(t); },
        value: function (t) { var m = t.match(/(\d+)\s*(?:mein se|में से|of|out of)\s*(\d+)/); return m[2] + " of " + m[1]; },
        tone: function (t) { var m = t.match(/(\d+)\s*(?:mein se|में से|of|out of)\s*(\d+)/); return m && m[1] !== m[2] ? "warn" : "ok"; } },
      { id: "today", when: function (t) { return has(t, ["dawai", "दवाई", "dava", "दवा", "goli", "गोली", "dose"]) && has(t, ["aaj", "आज", "subah", "सुबह", "le li", "ले ली", "today"]); },
        value: function (t) { return neg(t) ? "Not taken yet" : "Taken" + (has(t, ["subah", "सुबह", "morning"]) ? ", morning" : ""); } },
      { id: "missed", when: function (t) { return has(t, ["chhoot", "छूट", "bhool", "भूल", "miss", "kaam par", "काम पर"]); },
        value: function (t) { return has(t, ["kaam", "काम", "work"]) ? "Was at work" : "Forgot"; }, check: function () { return true; }, tone: function () { return "warn"; } },
      { id: "side", when: function (t) { return has(t, ["jhunjhun", "झुनझुन", "jalan", "जलन", "ulti", "उल्टी", "chakkar", "चक्कर", "tingl", "side effect"]); },
        value: function (t) { return neg(t) ? "None" : (has(t, ["jhunjhun", "झुनझुन", "tingl"]) ? "Tingling in feet" : "Side effects reported"); },
        tone: function (t) { return neg(t) ? "ok" : "alert"; } },
      { id: "appetite", when: function (t) { return has(t, ["khana", "खाना", "bhookh", "भूख", "appetite"]); },
        value: function (t) { return has(t, K.less) || neg(t) ? "Eating less" : "Eating well"; }, tone: function (t) { return has(t, K.less) || neg(t) ? "warn" : "ok"; } },
      { id: "payment", when: function (t) { return has(t, ["paisa", "पैसा", "paise", "पैसे", "payment", "nikshay", "निक्षय", "500"]); },
        value: function (t) { return neg(t) ? "Not received this month" : "Received"; }, tone: function (t) { return neg(t) ? "warn" : "ok"; } },
      { id: "contacts", when: function (t) { return has(t, ["kisi aur", "किसी और", "ghar mein", "घर में", "family"]) && has(t, ["khansi", "खांसी", "cough"]); },
        value: function (t) { return neg(t) ? "No one" : "Someone has a cough, screen them"; }, tone: function (t) { return neg(t) ? "ok" : "alert"; } }
    ]
  };

  /**
   * extract(visitId, text, confidence)
   * returns { found: [{ id, value, quote, check, tone }], unclear: boolean }
   * "unclear" means the phone was not sure what it heard, or heard almost nothing.
   */
  function extract(visitId, text, confidence) {
    var t = norm(text);
    var out = { found: [], unclear: false };
    if (t.length < 3 || (confidence != null && confidence > 0 && confidence < 0.45)) {
      out.unclear = true;
      return out;
    }
    var rules = RULES[visitId] || [];
    var used = {};
    rules.forEach(function (r) {
      if (used[r.id]) return;
      var ok = false;
      try { ok = r.when(t); } catch (e) { ok = false; }
      if (!ok) return;
      used[r.id] = true;
      var lowConf = confidence != null && confidence > 0 && confidence < 0.7;
      out.found.push({
        id: r.id,
        value: r.value(t),
        quote: String(text).trim(),
        check: lowConf || (r.check ? !!r.check(t) : false),
        tone: r.tone ? r.tone(t) : "ok"
      });
    });
    return out;
  }

  /** Match a spoken or typed question to the guideline answers in CHAT_QA. */
  var QA_KEYS = [
    ["due", "week", "hafte", "हफ्ते", "visit", "kaun", "कौन", "schedule"],
    ["newborn", "baby", "bachche", "बच्चे", "bukhar", "बुखार", "fever", "nawjat", "नवजात"],
    ["paisa", "पैसा", "incentive", "money", "kitna", "कितना", "₹", "rupee", "milega", "मिलेगा"],
    ["pregnan", "garbh", "गर्भ", "danger", "khatra", "खतरा", "pet", "pregnancy"]
  ];
  function matchQuestion(text) {
    var t = norm(text);
    var best = -1, bestScore = 0;
    QA_KEYS.forEach(function (keys, i) {
      var sc = keys.filter(function (k) { return t.indexOf(k) >= 0; }).length;
      if (sc > bestScore) { bestScore = sc; best = i; }
    });
    return best;
  }

  var api = { extract: extract, matchQuestion: matchQuestion, norm: norm, num: num, RULES: RULES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SaathiExtract = api;
})(typeof window !== "undefined" ? window : this);
