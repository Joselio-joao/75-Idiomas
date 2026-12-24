import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const languages = JSON.parse(await read("../data/languages.json"));
const dictionary = JSON.parse(await read("../data/dictionary.json"));
const html = await read("../index.html");
const css = await read("../css/styles.css");
const app = await read("../js/app.js");
const normalize = (value) => String(value).normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase("pt");

test("catalogue has unique, complete internal identifiers", () => {
  assert.ok(Array.isArray(languages));
  const codes = new Set();
  for (const language of languages) {
    assert.equal(typeof language.code, "string");
    assert.ok(language.code.trim());
    assert.equal(typeof language.name, "string");
    assert.ok(language.name.trim());
    assert.ok(["base", "national"].includes(language.group));
    assert.ok(!codes.has(language.code), "duplicate language code: " + language.code);
    codes.add(language.code);
    if (language.group === "national") assert.equal(language.identifierType, "internal");
  }
});

test("language names and aliases do not collide", () => {
  const names = new Map();
  for (const language of languages) {
    for (const label of [language.name, ...(language.aliases || [])]) {
      const key = normalize(label);
      assert.ok(key);
      assert.ok(!names.has(key), "duplicate language label: " + label);
      names.set(key, language.code);
    }
  }
});

test("four national languages have corpus data and the remaining catalog languages are preparing", () => {
  const national = languages.filter((language) => language.group === "national");
  const available = national.filter((language) => language.availabilityStatus === "available");
  const preparing = national.filter((language) => language.availabilityStatus === "preparing");
  assert.deepEqual(available.map((language) => language.code).sort(), ["cokwe", "kikongo", "kimbundu", "umbundu"]);
  assert.equal(preparing.length, national.length - 4);
  for (const language of available) assert.ok(language.corpusEntries > 0);
  for (const language of preparing) assert.equal(language.corpusEntries, 0);
  assert.ok(app.includes('option.disabled = true'));
  assert.ok(app.includes('" — em preparação"'));
});

test("dictionary entries have unique IDs, known languages and valid review states", () => {
  assert.ok(Array.isArray(dictionary));
  const codes = new Set(languages.map((item) => item.code));
  const ids = new Set();
  for (const entry of dictionary) {
    assert.equal(typeof entry.id, "string");
    assert.ok(entry.id.trim());
    assert.ok(!ids.has(entry.id), "duplicate dictionary id: " + entry.id);
    ids.add(entry.id);
    assert.ok(entry.translations && typeof entry.translations === "object" && !Array.isArray(entry.translations));
    assert.ok(["proposed", "reviewed", "validated"].includes(entry.status));
    for (const [code, value] of Object.entries(entry.translations)) {
      assert.ok(codes.has(code), "unknown language " + code + " in " + entry.id);
      assert.equal(typeof value, "string");
      assert.ok(value.trim());
    }
    if (entry.status === "validated") {
      assert.ok(entry.source && typeof entry.source === "object", "validated entry without source: " + entry.id);
      assert.ok(String(entry.source.reference || "").trim(), "validated entry without source reference: " + entry.id);
    }
  }
});

test("navigation targets resolve to an existing page", () => {
  const targets = [...html.matchAll(/data-nav="([^"]+)"/g)].map((match) => match[1]);
  const pages = new Set([...html.matchAll(/data-page="([^"]+)"/g)].map((match) => match[1]));
  assert.ok(targets.length > 0);
  for (const target of targets) assert.ok(pages.has(target), "navigation target has no page: " + target);
});

test("HTML does not contain the exposed literal newline escape defect", () => {
  const literalNewline = String.fromCharCode(92) + "n    <div class=";
  assert.ok(!html.includes(literalNewline));
});


test("contribution interface stores proposals locally without a backend", () => {
  assert.ok(app.includes("75idiomas-local-proposals-v1"));
  assert.ok(app.includes("pending-local"));
  assert.ok(!app.includes("API_BASE_URL"));
  assert.ok(!app.includes("/api/v1/proposals"));
  assert.ok(html.includes("Guardar neste dispositivo"));
});


test("mobile navigation uses three destinations and dark drawer stays dark", () => {
  assert.match(css, /grid-template-columns:\s*repeat\(3,minmax\(0,1fr\)\)/);
  assert.ok(css.includes('html[data-theme="dark"] .sidebar{background:rgba(18,17,20,.97)!important;border-color:#34343A!important}'));
  assert.ok(css.includes('html[data-theme="dark"] .topbar .menu-toggle{background:#242326!important'));
});


test("in-app navigation preserves browser back and forward history", async () => {
  const app = await read("../js/app.js");
  assert.ok(app.includes('history[updateHistory](null, "", "#" + page)'));
  assert.ok(app.includes('window.addEventListener("popstate", restoreHistoryPage)'));
  assert.ok(app.includes('window.addEventListener("hashchange", restoreHistoryPage)'));
});


test("legal text accurately describes local-only proposals and no accounts", () => {
  assert.ok(html.includes("Não é enviada para servidores"));
  assert.ok(html.includes("Não existe envio automático para servidores"));
  assert.ok(html.includes("A aplicação não exige conta"));
  assert.ok(html.includes("<h2>3. Propostas linguísticas</h2>"));
});

test("validated dictionary entries require a source reference and two languages", async () => {
  const validator = await read("../scripts/validate-data.mjs");
  assert.ok(validator.includes("Entrada validada sem referência de fonte"));
  assert.ok(validator.includes("pelo menos dois idiomas"));
});

test("gesture logic is isolated in a testable module and used by the app", () => {
  assert.ok(app.includes('import { createDirectionTracker } from "./navigation-logic.mjs"'));
  assert.ok(app.includes("createDirectionTracker(22, hide, show)"));
  assert.ok(app.includes("createDirectionTracker(28, show, hide)"));
});

test("gesture tracker respects threshold, direction changes and explicit reset", async () => {
  const { createDirectionTracker } = await import("../js/navigation-logic.mjs");
  const calls = [];
  const tracker = createDirectionTracker(10, () => calls.push("negative"), () => calls.push("positive"));
  assert.equal(tracker.push(-4), false);
  assert.equal(tracker.push(-5), false);
  assert.equal(tracker.push(-1), true);
  assert.deepEqual(calls, ["negative"]);
  assert.equal(tracker.push(6), false);
  assert.equal(tracker.push(3), false);
  assert.equal(tracker.push(1), true);
  assert.deepEqual(calls, ["negative", "positive"]);
  assert.equal(tracker.push(0.2), false);
  tracker.reset();
  assert.equal(tracker.push(10), true);
  assert.deepEqual(calls, ["negative", "positive", "positive"]);
});


test("all in-app brand marks use the 75 Idiomas logo and switch with the theme", () => {
  assert.ok(!html.includes("assets/studio-75.svg"));
  assert.equal((html.match(/class="legal-brand-logo" data-logo/g) || []).length, 3);
  assert.ok(html.includes('img data-logo src="assets/75-idiomas-logo-light.svg'));
  assert.ok(css.includes('img[data-logo]'));
  assert.ok(css.includes('html[data-theme="light"] img[data-logo]'));
  assert.ok(css.includes('html[data-theme="dark"] img[data-logo]'));
  assert.ok(css.includes("background:transparent"));
});
