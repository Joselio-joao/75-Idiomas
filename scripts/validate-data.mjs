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
    if (language.group === "national" && !["available", "preparing"].includes(language.availabilityStatus)) fail("Estado de disponibilidade inválido: " + language.code);
    if (language.group === "national" && language.availabilityStatus === "available" && !(language.corpusEntries > 0)) fail("Língua disponível sem registos de corpus: " + language.code);
    if (language.group === "national" && language.availabilityStatus === "preparing" && language.corpusEntries !== 0) fail("Língua em preparação não pode indicar corpus disponível: " + language.code);
  }

  const availableNational = languages.filter((language) => language.group === "national" && language.availabilityStatus === "available");
  if (availableNational.length !== 4) fail("O catálogo deve ter exactamente quatro línguas nacionais disponíveis nesta fase.");

  const ids = new Set();
  for (const entry of dictionary) {
    if (!entry.id || ids.has(entry.id)) fail("Entrada sem id ou com id duplicado.");
    ids.add(entry.id);
    if (!entry.translations || typeof entry.translations !== "object" || Array.isArray(entry.translations)) {
      fail("Entrada sem objecto translations: " + (entry.id || "(sem id)"));
      continue;
    }
    const translationCodes = Object.keys(entry.translations);
    if (translationCodes.length < 2) fail("Cada entrada deve conter pelo menos dois idiomas: " + entry.id);
    for (const [code, value] of Object.entries(entry.translations)) {
      if (!codes.has(code)) fail("Idioma não registado (" + code + ") na entrada " + entry.id);
      if (typeof value !== "string" || !value.trim()) fail("Tradução vazia ou inválida na entrada " + entry.id);
    }
    if (!["proposed", "reviewed", "validated"].includes(entry.status)) {
      fail("Estado inválido na entrada " + entry.id);
    }
    if (entry.status === "validated") {
      if (!entry.source || typeof entry.source !== "object" || Array.isArray(entry.source)) {
        fail("Entrada validada sem objecto de fonte: " + entry.id);
      } else if (typeof entry.source.reference !== "string" || !entry.source.reference.trim()) {
        fail("Entrada validada sem referência de fonte: " + entry.id);
      }
    }
  }
}

if (!process.exitCode) {
  console.log(`Validação concluída: ${languages.length} idiomas e ${dictionary.length} entradas no dicionário.`);
}
