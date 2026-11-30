/*
 * Tests for the built-in speech understanding. Run with: npm test
 * Uses only Node's built-in test runner (Node 18+).
 */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const X = require("../public/js/extract.js");

function ids(r) { return r.found.map((f) => f.id); }
function get(r, id) { return r.found.find((f) => f.id === id); }

test("newborn: Hinglish weight becomes kg", () => {
  const r = X.extract("nb", "Ab wajan 2.6 kilo hai", 0.9);
  assert.strictEqual(get(r, "weight").value, "2.6 kg");
});

test("newborn: Devanagari weight works too", () => {
  const r = X.extract("nb", "बच्चे का वजन 2.6 किलो है", 0.9);
  assert.strictEqual(get(r, "weight").value, "2.6 kg");
});

test("newborn: oil on the cord is flagged for checking", () => {
  const r = X.extract("nb", "Naal par thoda tel lagate hain", 0.9);
  const cord = get(r, "cord");
  assert.strictEqual(cord.value, "Oil being applied");
  assert.strictEqual(cord.check, true);
  assert.strictEqual(cord.tone, "warn");
});

test("newborn: negation means not yellow", () => {
  const r = X.extract("nb", "Nahi, hatheli aur talwe peele nahi hain", 0.9);
  assert.strictEqual(get(r, "skin").value, "Not yellow");
});

test("newborn: mother's fever goes to the mother, not the baby", () => {
  const r = X.extract("nb", "Rekha ka bukhar 99 ke aas paas hai", 0.9);
  assert.ok(ids(r).includes("mtemp"));
  assert.ok(!ids(r).includes("temp"));
});

test("low confidence marks the value as Please check", () => {
  const r = X.extract("nb", "wajan 2.6 kilo", 0.6);
  assert.strictEqual(get(r, "weight").check, true);
});

test("very low confidence or empty speech is unclear", () => {
  assert.strictEqual(X.extract("nb", "haan", 0.3).unclear, true);
  assert.strictEqual(X.extract("nb", "", 0.9).unclear, true);
});

test("pregnancy: swelling and headache are caught", () => {
  const r = X.extract("pg", "Pair mein sujan hai aur sar dard bhi rehta hai", 0.9);
  assert.deepStrictEqual(ids(r).sort(), ["headache", "swelling"]);
  assert.strictEqual(get(r, "headache").tone, "alert");
});

test("NCD: age gives the CBAC score", () => {
  const r = X.extract("ncd", "Main 52 saal ka hoon", 0.9);
  assert.strictEqual(get(r, "age").value, "52 → score 2");
});

test("TB: '7 mein se 6' becomes 6 of 7", () => {
  const r = X.extract("tb", "Is hafte 7 mein se 6 goli li", 0.9);
  assert.strictEqual(get(r, "week").value, "6 of 7");
});

test("questions match the guideline answers", () => {
  assert.strictEqual(X.matchQuestion("newborn ko bukhar hai kya karun"), 1);
  assert.strictEqual(X.matchQuestion("is hafte kaun se visit hain"), 0);
  assert.strictEqual(X.matchQuestion("asdf qwer"), -1);
});

test("newborn: weights spoken in words", () => {
  assert.strictEqual(get(X.extract("nb", "Do kilo chhe sau gram hai", 0.9), "weight").value, "2.6 kg");
  assert.strictEqual(get(X.extract("nb", "2 kilo 600 gram", 0.9), "weight").value, "2.6 kg");
  assert.strictEqual(get(X.extract("nb", "ढाई किलो", 0.9), "weight").value, "2.5 kg");
});

test("household: builds the Pandey family from Hinglish", () => {
  const H = require("../public/js/household.js");
  const r = H.parse(["Naya ghar. Ward 4, mandir ke peeche, Ramdas Pandey ka parivaar.", "Ramdas ji 58 saal, patni Kamala 54. Beta Raju 28, bahu Sita 24, teen mahine ka garbh.", "Pota Aarav 2 saal ka. Khasra ka doosra teeka baaki hai."]);
  assert.equal(r.head, "Ramdas Pandey");
  assert.equal(r.address, "Ward 4, behind the temple");
  assert.equal(r.members.length, 5);
  const sita = r.members.find((m) => m.name === "Sita");
  assert.equal(sita.preg, 3);
  assert.equal(r.members.find((m) => m.name === "Aarav").tags[0].t, "MR dose 2 due");
  assert.match(r.ask, /Sita's last period/);
});
