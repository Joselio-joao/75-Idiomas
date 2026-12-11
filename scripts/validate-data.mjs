import { readFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const languages = await readJson("../data/languages.json");
const dictionary = await readJson("../data/dictionary.json");

const fail = (message) => {
  console.error("ERRO:", message);
  process.exitCode = 1;
};

if (!Array.isArray(languages)) fail("languages.json deve conter uma lista.");
if (!Array.isArray(dictionary)) fail("dictionary.json deve conter uma lista.");

if (!process.exitCode) {
  const codes = new Set();
  for (const language of languages) {
    if (!language.code || !language.name || !["base", "national"].includes(language.group)) {
      fail("Cada idioma precisa de code, name e group válido.");
      continue;
    }
    if (codes.has(language.code)) fail("Identificador duplicado: " + language.code);
    codes.add(language.code);
    if (language.group === "national" && language.identifierType !== "internal") {
      fail("Identificadores nacionais devem permanecer internos até confirmação: " + language.code);
    }
  }

  const ids = new Set();
  for (const entry of dictionary) {
    if (!entry.id || ids.has(entry.id)) fail("Entrada sem id ou com id duplicado.");
    ids.add(entry.id);
    if (!entry.translations || typeof entry.translations !== "object") {
      fail("Entrada sem objecto translations: " + (entry.id || "(sem id)"));
      continue;
    }
    for (const [code, value] of Object.entries(entry.translations)) {
      if (!codes.has(code)) fail("Idioma não registado (" + code + ") na entrada " + entry.id);
      if (typeof value !== "string" || !value.trim()) fail("Tradução vazia ou inválida na entrada " + entry.id);
    }
    if (!["proposed", "reviewed", "validated"].includes(entry.status)) {
      fail("Estado inválido na entrada " + entry.id);
    }
    if (entry.status === "validated" && !entry.source) {
      fail("Entrada validada sem fonte: " + entry.id);
    }
  }
}

if (!process.exitCode) {
  console.log(`Validação concluída: ${languages.length} idiomas e ${dictionary.length} entradas no dicionário.`);
}
