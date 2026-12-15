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


test("contribution interface points to the shared GitHub registry", () => {
  assert.ok(html.includes("database-proposals"));
  assert.ok(app.includes('const GITHUB_REPO = "Joselio-joao/75-Idiomas"'));
  assert.ok(app.includes('issues/new?template=proposta-linguistica.md&title='));
  assert.ok(html.includes("Enviar para revisão"));
  assert.ok(!html.includes("Guardar proposta"));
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
