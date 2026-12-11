const DATA_PATH = "data/";
let languages = [];
let dictionary = [];

const byId = (id) => document.getElementById(id);
const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();

async function loadDatabase() {
  try {
    const [languageResponse, dictionaryResponse] = await Promise.all([
      fetch(DATA_PATH + "languages.json"),
      fetch(DATA_PATH + "dictionary.json")
    ]);
    if (!languageResponse.ok || !dictionaryResponse.ok) throw new Error("Não foi possível carregar a base de dados.");
    languages = await languageResponse.json();
    dictionary = await dictionaryResponse.json();
    populateLanguageSelects();
    renderLanguages();
    showMessage("A base de dados está pronta. Pesquisa disponível apenas para traduções registadas.");
  } catch (error) {
    showMessage("Não foi possível carregar os dados. Abre a aplicação através do GitHub Pages ou de um servidor local.");
    console.error(error);
  }
}

function populateLanguageSelects() {
  const options = languages.map(language => {
    const group = language.group === "base" ? "Idiomas de partida" : "Línguas nacionais de Angola";
    return { ...language, group };
  });
  ["source-language", "target-language", "proposal-source-language", "proposal-target-language"].forEach(id => {
    const select = byId(id);
    select.innerHTML = "";
    const groups = [...new Set(options.map(item => item.group))];
    groups.forEach(groupName => {
      const group = document.createElement("optgroup");
      group.label = groupName;
      options.filter(item => item.group === groupName).forEach(item => {
        const option = document.createElement("option");
        option.value = item.code;
        option.textContent = item.name;
        group.append(option);
      });
      select.append(group);
    });
  });
  byId("source-language").value = "pt";
  byId("target-language").value = "umb";
  byId("proposal-source-language").value = "pt";
  byId("proposal-target-language").value = "umb";
}

function renderLanguages() {
  const national = languages.filter(item => item.group === "national");
  byId("language-count").textContent = String(national.length).padStart(2, "0") + " línguas";
  const list = byId("language-list");
  list.innerHTML = "";
  national.forEach(language => {
    const item = document.createElement("div");
    item.className = "language-item";
    const name = document.createElement("strong");
    name.textContent = language.name;
    const status = document.createElement("span");
    status.textContent = "Em desenvolvimento";
    item.append(name, status);
    list.append(item);
  });
}

function showMessage(message) {
  byId("translation-result").textContent = "Tradução ainda não disponível.";
  byId("result-note").textContent = message;
}

function translate() {
  const sourceCode = byId("source-language").value;
  const targetCode = byId("target-language").value;
  const input = byId("source-text").value.trim();
  if (!input) {
    showMessage("Escreve uma palavra ou expressão.");
    return;
  }
  if (sourceCode === targetCode) {
    byId("translation-result").textContent = input;
    byId("result-note").textContent = "Os idiomas de origem e destino são iguais.";
    return;
  }
  const query = normalize(input);
  const entry = dictionary.find(item =>
    item.translations?.[sourceCode] &&
    item.translations?.[targetCode] &&
    normalize(item.translations[sourceCode]) === query
  );
  if (entry) {
    byId("translation-result").textContent = entry.translations[targetCode];
    const detail = [entry.context, entry.variant ? "Variante: " + entry.variant : "", entry.status === "reviewed" ? "Tradução revista" : "Registo por rever"].filter(Boolean).join(" · ");
    byId("result-note").textContent = detail || "Registo encontrado na base de dados própria.";
  } else {
    byId("translation-result").textContent = "Ainda não temos esta tradução.";
    byId("result-note").textContent = "Esta combinação não existe na base de dados validada. Podes propor uma tradução na secção Contribuir.";
  }
}

function swapLanguages() {
  const source = byId("source-language");
  const target = byId("target-language");
  const previous = source.value;
  source.value = target.value;
  target.value = previous;
  translate();
}

function saveProposal(event) {
  event.preventDefault();
  const proposal = {
    source: byId("proposal-source").value.trim(),
    sourceLanguage: byId("proposal-source-language").value,
    translation: byId("proposal-translation").value.trim(),
    targetLanguage: byId("proposal-target-language").value,
    notes: byId("proposal-notes").value.trim(),
    status: "pending-local-review",
    createdAt: new Date().toISOString()
  };
  if (proposal.sourceLanguage === proposal.targetLanguage) {
    byId("form-feedback").textContent = "Escolhe dois idiomas diferentes.";
    return;
  }
  const key = "75idiomas-proposals";
  const saved = JSON.parse(localStorage.getItem(key) || "[]");
  saved.push(proposal);
  localStorage.setItem(key, JSON.stringify(saved));
  byId("form-feedback").textContent = "Proposta guardada neste dispositivo. Ainda não foi enviada para a base central.";
  event.target.reset();
  byId("proposal-source-language").value = "pt";
  byId("proposal-target-language").value = "umb";
}

byId("translate-button").addEventListener("click", translate);
byId("swap-languages").addEventListener("click", swapLanguages);
byId("source-text").addEventListener("input", event => {
  byId("character-count").textContent = event.target.value.length + "/500";
});
byId("source-text").addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") translate();
});
byId("contribution-form").addEventListener("submit", saveProposal);
loadDatabase();
