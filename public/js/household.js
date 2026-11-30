/*
 * ASHA Saathi — builds a household profile from what is said in Hinglish/Hindi.
 * Rules only, no network. Used by both Live (microphone) and Demo (scripted) modes.
 *
 *   SaathiHousehold.parse(["Ramdas ji 58 saal, patni Kamala 54. ...", ...])
 *   → { head, surname, address, abha, members: [{ name, ini, gender, age, unit, rel, preg, tags }], ask }
 */
(function (root) {
  "use strict";

  var NUM = { ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, sat: 7, aath: 8, nau: 9, das: 10,
    gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20, tees: 30, chalis: 40, pachas: 50, saath: 60, sattar: 70, assi: 80,
    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10 };
  var REL = {
    patni: ["Wife", "F"], wife: ["Wife", "F"], biwi: ["Wife", "F"], pati: ["Husband", "M"], husband: ["Husband", "M"],
    beta: ["Son", "M"], bete: ["Son", "M"], son: ["Son", "M"], beti: ["Daughter", "F"], daughter: ["Daughter", "F"],
    bahu: ["Daughter-in-law", "F"], damaad: ["Son-in-law", "M"], pota: ["Grandson", "M"], poti: ["Granddaughter", "F"],
    nati: ["Grandson", "M"], natin: ["Granddaughter", "F"], maa: ["Mother", "F"], mother: ["Mother", "F"], papa: ["Father", "M"], pita: ["Father", "M"],
    saas: ["Mother-in-law", "F"], sasur: ["Father-in-law", "M"], bhai: ["Brother", "M"], behen: ["Sister", "F"], bahan: ["Sister", "F"],
    "पत्नी": ["Wife", "F"], "बेटा": ["Son", "M"], "बेटी": ["Daughter", "F"], "बहू": ["Daughter-in-law", "F"], "पोता": ["Grandson", "M"], "पोती": ["Granddaughter", "F"]
  };
  var STOP = { ji: 1, ka: 1, ki: 1, ke: 1, hai: 1, hain: 1, aur: 1, saal: 1, sal: 1, varsh: 1, umar: 1, umr: 1, mera: 1, meri: 1, naam: 1, ghar: 1, mein: 1, me: 1, ward: 1, naya: 1, parivaar: 1, parivar: 1, pariwar: 1,
    the: 1, unka: 1, unki: 1, hamara: 1, hamare: 1, mahine: 1, garbh: 1, teeka: 1, tika: 1, baaki: 1, doosra: 1, pehla: 1, mandir: 1, peeche: 1, paas: 1, didi: 1, haan: 1, nahi: 1, sab: 1, log: 1, ye: 1, yeh: 1, wo: 1, woh: 1, aap: 1, aapke: 1, kitne: 1, sadasya: 1, sadasye: 1, abhi: 1, bhi: 1, toh: 1, to: 1 };
  var MALE_END = /(u|v|sh|s|r|n|m|l|j|d|t|k|h|p|y|b|g)$/i;

  function numOf(w) { if (/^\d+$/.test(w)) return +w; return NUM[w] || 0; }
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function initials(name, surname) {
    var p = name.split(" ");
    var a = p[0].charAt(0), b = (p[1] || surname || "").charAt(0);
    return (a + (b || p[0].charAt(1))).toUpperCase();
  }

  function parse(lines) {
    var out = { head: "", surname: "", address: "", abha: "", members: [], ask: "" };
    var addr = [];
    var text = lines.join(" . ");
    var low = text.toLowerCase();

    // family / head: "Ramdas Pandey ka parivaar", "mera naam Ramdas Pandey"
    var fam = /([a-zऀ-ॿ]+)\s+([a-zऀ-ॿ]+)\s+(ka|ki|ke)\s+(parivaar|parivar|pariwar|ghar|परिवार)/i.exec(text);
    if (fam && !STOP[fam[1].toLowerCase()] && !STOP[fam[2].toLowerCase()]) { out.head = cap(fam[1]) + " " + cap(fam[2]); out.surname = cap(fam[2]); }
    var nm = /(mera|hamara|mukhiya ka)\s+naam\s+([a-z]+)(\s+([a-z]+))?/i.exec(text);
    if (!out.head && nm) { out.head = cap(nm[2]) + (nm[4] && !STOP[nm[4].toLowerCase()] ? " " + cap(nm[4]) : ""); out.surname = nm[4] && !STOP[nm[4].toLowerCase()] ? cap(nm[4]) : ""; }
    var sur = /\b(surname|upnaam|sarnem)\s+([a-z]+)/i.exec(text); if (sur) out.surname = cap(sur[2]);

    // address
    var wd = /\bward\s*(no\.?|number)?\s*(\d+|[a-z]+)/i.exec(text) || /वार्ड\s*(\d+)/.exec(text);
    if (wd) { var wn = numOf((wd[2] || wd[1] || "").toLowerCase()) || wd[2]; addr.push("Ward " + wn); }
    var LAND = [[/mandir ke (peeche|pichhe|paas|saamne)/i, "temple"], [/school ke (peeche|pichhe|paas|saamne)/i, "school"], [/(panchayat|panchayat bhavan) ke (peeche|paas|saamne)/i, "panchayat"], [/(talab|pond) ke (peeche|paas|saamne)/i, "pond"]];
    var POS = { peeche: "behind the", pichhe: "behind the", paas: "near the", saamne: "opposite the" };
    LAND.forEach(function (l) { var m = l[0].exec(text); if (m) { var pos = (m[2] || m[1]).toLowerCase(); addr.push((POS[pos] || "near the") + " " + l[1]); } });
    out.address = addr.join(", ").replace(/^./, function (c) { return c.toUpperCase(); });
    if (/abha\s*(card|id)?\s*(hai|bana|ban gaya|banwa liya)/i.test(text)) out.abha = "Done";

    // members: "<rel>? <Name> (ji)? <age> (saal|mahine)?"
    var toks = text.replace(/[,.!?;:]/g, " , ").split(/\s+/).filter(Boolean);
    var seen = {};
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i], lw = w.toLowerCase();
      if (!/^[A-Za-zऀ-ॿ]{3,}$/.test(w) || STOP[lw] || REL[lw] || numOf(lw)) continue;
      var j = i + 1; if (toks[j] && /^ji$/i.test(toks[j])) j++;
      var age = toks[j] ? numOf(toks[j].toLowerCase()) : 0;
      if (!age || age > 110) continue;
      var unit = toks[j + 1] && /^(mahine|mahina|months?|month|महीने)$/i.test(toks[j + 1]) ? "months" : "years";
      if (unit === "months" && toks[j + 2] && /garbh|pregnan/i.test(toks[j + 3] || toks[j + 2])) continue;   // "teen mahine ka garbh"
      var prev = (toks[i - 1] || "").toLowerCase();
      var rel = REL[prev] || null;
      var name = cap(lw);
      if (seen[name]) continue; seen[name] = true;
      var gender = rel ? rel[1] : (/(a|i|ee|aa)$/i.test(lw) && !/^(raju|aarav)$/i.test(lw) ? "F" : (MALE_END.test(lw) ? "M" : "F"));
      out.members.push({ name: name, gender: gender, age: age, unit: unit, rel: rel ? rel[0] : (out.members.length ? "" : "Head"), preg: 0, tags: [] });
    }

    // pregnancy: "teen mahine ka garbh", "4 mahine ki pregnant"
    var pm = /(\d+|[a-zऀ-ॿ]+)\s+(mahine|mahina|month|months|महीने)\s+(ka|ki|se)?\s*(garbh|pregnant|pet se|गर्भ)/i.exec(text);
    if (pm || /garbhvati|garbhwati|pregnant|pet se hai/i.test(text)) {
      var months = pm ? numOf(pm[1].toLowerCase()) : 0;
      // the woman named just before the words
      var at = pm ? text.toLowerCase().indexOf(pm[0].toLowerCase()) : low.search(/garbhvati|garbhwati|pregnant|pet se/);
      var best = null, bestAt = -1;
      out.members.forEach(function (m) { if (m.gender !== "F" || m.age < 15 || m.age > 49 || m.unit !== "years") return; var p = low.lastIndexOf(m.name.toLowerCase(), at); if (p > bestAt) { bestAt = p; best = m; } });
      if (best) best.preg = months || 1;
    }
    var lmp = /(period|mahwari|masik|lmp|aakhri mahina)/i.test(text);

    // what is due
    var teeka = /(teeka|tika|tikka|vaccine|tikakaran|टीका)\s*(baaki|baki|nahi laga|due|lagna hai)|(baaki|baki)\s*(hai)?\s*(teeka|tika|vaccine)/i.test(text);
    var mr = /(khasra|measles|mr\b|doosra|dusra|second)/i.test(text);
    out.members.forEach(function (m) {
      m.ini = initials(m.name, out.surname);
      m.full = m.name + (out.surname ? " " + out.surname : "");
      if (m.preg) m.tags.push({ t: "Pregnant · " + m.preg + " mo", k: "preg" });
      if (m.unit === "years" && m.age < 6 && teeka) m.tags.push({ t: mr ? "MR dose 2 due" : "Vaccine due", k: "vacc" });
      if (m.unit === "years" && m.age >= 30) m.tags.push({ t: "CBAC due", k: "cbac" });
      m.meta = (m.gender === "F" ? "Female" : "Male") + " · " + m.age + (m.unit === "months" ? " months" : (m.age < 6 ? (m.age === 1 ? " year" : " years") : ""));
    });
    if (!out.head && out.members[0]) out.head = out.members[0].name + (out.surname ? " " + out.surname : "");
    if (!out.surname && out.head.indexOf(" ") > 0) out.surname = out.head.split(" ").pop();
    var preg = out.members.filter(function (m) { return m.preg; })[0];
    if (preg && !lmp) out.ask = preg.name + "'s last period date, to fix her due date";
    return out;
  }

  root.SaathiHousehold = { parse: parse };
  if (typeof module !== "undefined") module.exports = root.SaathiHousehold;
})(typeof window !== "undefined" ? window : globalThis);
