import { createDirectionTracker } from "./navigation-logic.mjs";

(() => {
  "use strict";

  const DATA_PATH = "data/";
  const API_BASE = (document.querySelector('meta[name="75idiomas-api-base"]')?.content || "").trim().replace(/\/$/, "");
  const COOKIE_NOTICE_KEY = "75idiomas-cookie-notice-v1";
  const THEME_KEY = "75idiomas-theme-v1";
  const SNAPSHOT_KEY = "75idiomas-server-snapshot-v1";
  const $ = (id) => document.getElementById(id);
  const normalize = (value) => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim().toLocaleLowerCase("pt");

  let languages = [];
  let dictionary = [];
  let sidebarScrollY = 0;

  function setPage(pageName, options = {}) {
    if (document.body.classList.contains("sidebar-open")) closeSidebar();
    const knownPages = ["traduzir", "idiomas", "contribuir", "projeto", "definicoes", "termos", "privacidade", "cookies"];
    const page = knownPages.includes(pageName) ? pageName : "traduzir";
    document.querySelectorAll("[data-page]").forEach((section) => {
      const active = section.dataset.page === page;
      section.classList.toggle("active", active);
      section.hidden = !active;
    });
    document.querySelectorAll("[data-nav]").forEach((control) => {
      const active = control.dataset.nav === page;
      control.classList.toggle("active", active);
      if (control.classList.contains("bottom-link")) {
        if (active) control.setAttribute("aria-current", "page");
        else control.removeAttribute("aria-current");
      }
    });
    if (window.location.hash !== "#" + page) {
      const updateHistory = options.fromHistory ? "replaceState" : "pushState";
      history[updateHistory](null, "", "#" + page);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function lockPageScroll() {
    sidebarScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.style.position = "fixed";
    document.body.style.top = "-" + sidebarScrollY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
  }

  function unlockPageScroll() {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    window.scrollTo(0, sidebarScrollY);
  }

  function closeSidebar() {
    const wasOpen = document.body.classList.contains("sidebar-open");
    document.body.classList.remove("sidebar-open");
    const toggle = $("menu-toggle");
    const sidebar = $("main-sidebar");
    const backdrop = $("sidebar-backdrop");
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir navegação");
    }
    if (sidebar) sidebar.setAttribute("aria-hidden", "true");
    if (backdrop) backdrop.setAttribute("aria-hidden", "true");
    if (wasOpen) unlockPageScroll();
  }

  function bindSidebar() {
    const toggle = $("menu-toggle");
    const close = $("sidebar-close");
    const backdrop = $("sidebar-backdrop");
    const sidebar = $("main-sidebar");
    if (!toggle || !close || !backdrop || !sidebar) return;

    const desktop = window.matchMedia("(min-width: 901px)").matches;
    sidebar.setAttribute("aria-hidden", String(!desktop));
    backdrop.setAttribute("aria-hidden", "true");

    toggle.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (document.body.classList.contains("sidebar-open")) {
        closeSidebar();
        return;
      }
      lockPageScroll();
      document.body.classList.add("sidebar-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Fechar navegação");
      sidebar.setAttribute("aria-hidden", "false");
      backdrop.setAttribute("aria-hidden", "false");
    });

    close.addEventListener("click", closeSidebar);
    backdrop.addEventListener("click", closeSidebar);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeSidebar();
    });
    sidebar.querySelectorAll("[data-nav]").forEach((control) => {
      control.addEventListener("click", closeSidebar);
    });

    window.addEventListener("resize", () => {
      if (window.matchMedia("(min-width: 901px)").matches) {
        closeSidebar();
        sidebar.setAttribute("aria-hidden", "false");
      } else if (!document.body.classList.contains("sidebar-open")) {
        sidebar.setAttribute("aria-hidden", "true");
      }
    });
  }

  function bindNavigation() {
    document.querySelectorAll("[data-nav]").forEach((control) => {
      control.addEventListener("click", () => setPage(control.dataset.nav));
    });
    const restoreHistoryPage = () => setPage(window.location.hash.slice(1), { fromHistory: true });
    window.addEventListener("hashchange", restoreHistoryPage);
    window.addEventListener("popstate", restoreHistoryPage);
  }


  function bindSmartMobileNavigation() {
    const nav = document.querySelector(".mobile-nav");
    if (!nav) return;

    let typing = false;
    let touchLastY = null;

    const hide = () => document.body.classList.add("mobile-nav-hidden");
    const show = () => {
      if (!typing) document.body.classList.remove("mobile-nav-hidden");
    };
    const touchTracker = createDirectionTracker(22, hide, show);
    const wheelTracker = createDirectionTracker(28, show, hide);

    const applyTouchGesture = (fingerDelta) => {
      // O dedo sobe: esconder. O dedo desce: mostrar.
      touchTracker.push(fingerDelta);
    };

    document.addEventListener("touchstart", (event) => {
      if (!event.touches || event.touches.length !== 1) {
        touchLastY = null;
        touchTracker.reset();
        return;
      }
      touchLastY = event.touches[0].clientY;
      touchTracker.reset();
    }, { passive: true });

    document.addEventListener("touchmove", (event) => {
      if (typing || touchLastY === null || !event.touches || event.touches.length !== 1) return;
      const currentY = event.touches[0].clientY;
      const delta = currentY - touchLastY;
      touchLastY = currentY;
      applyTouchGesture(delta);
    }, { passive: true });

    const resetTouch = () => {
      touchLastY = null;
      touchTracker.reset();
    };
    document.addEventListener("touchend", resetTouch, { passive: true });
    document.addEventListener("touchcancel", resetTouch, { passive: true });

    window.addEventListener("wheel", (event) => {
      if (typing) return;
      // deltaY positivo é rolagem para baixo: esconder; negativo: mostrar.
      wheelTracker.push(event.deltaY);
    }, { passive: true });

    const isTextEntry = (element) => {
      if (!(element instanceof HTMLElement)) return false;
      if (element.isContentEditable || element.tagName === "TEXTAREA") return true;
      if (element.tagName !== "INPUT") return false;
      return !["button", "checkbox", "radio", "submit", "reset", "range", "color", "file"].includes((element.type || "text").toLowerCase());
    };

    document.addEventListener("focusin", (event) => {
      if (isTextEntry(event.target)) {
        typing = true;
        hide();
      }
    });
    document.addEventListener("input", (event) => {
      if (isTextEntry(event.target)) {
        typing = true;
        hide();
      }
    });
    document.addEventListener("focusout", (event) => {
      if (!isTextEntry(event.target)) return;
      window.setTimeout(() => {
        typing = isTextEntry(document.activeElement);
        // Sair do campo nunca mostra a navegação automaticamente.
      }, 0);
    });
  }

  function groupedLanguages() {
    return [
      { label: "Idiomas de partida", items: languages.filter((item) => item.group === "base") },
      { label: "Línguas nacionais de Angola", items: languages.filter((item) => item.group === "national") }
    ];
  }

  function fillSelect(id, defaultValue) {
    const select = $(id);
    if (!select) return;
    select.replaceChildren();
    const proposalSource = id === "proposal-source-language";
    const proposalTarget = id === "proposal-target-language";
    groupedLanguages().forEach((groupData) => {
      if (!groupData.items.length) return;
      const group = document.createElement("optgroup");
      group.label = groupData.label;
      groupData.items.forEach((language) => {
        const option = document.createElement("option");
        option.value = language.code;
        option.textContent = language.name;
        const available = language.group === "base" || language.availabilityStatus === "available";
        if (language.group === "national" && !available) {
          option.disabled = true;
          option.textContent += " — em preparação";
        }
        if (proposalSource && language.group !== "base") option.disabled = true;
        if (proposalTarget && language.group !== "national") option.disabled = true;
        group.append(option);
      });
      select.append(group);
    });
    if (defaultValue && languages.some((item) => item.code === defaultValue && !select.querySelector('option[value="' + item.code + '"]')?.disabled)) select.value = defaultValue;
  }

  function renderCatalog(searchTerm = "") {
    const list = $("language-list");
    if (!list) return;
    const query = normalize(searchTerm);
    const national = languages.filter((item) => item.group === "national");
    const filtered = national.filter((item) => {
      const searchable = [item.name, ...(item.aliases || []), item.family || ""].join(" ");
      return normalize(searchable).includes(query);
    });
    const availableCount = national.filter((item) => item.availabilityStatus === "available").length;
    const preparingCount = national.length - availableCount;
    $("language-count").textContent = filtered.length + " de " + national.length + " · " + availableCount + " disponíveis · " + preparingCount + " em preparação";
    list.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Não foram encontrados idiomas com esse termo.";
      list.append(empty);
      return;
    }
    filtered.forEach((language) => {
      const row = document.createElement("div");
      row.className = "language-item";
      const name = document.createElement("strong");
      name.textContent = language.name;
      const meta = document.createElement("div");
      meta.className = "language-meta";
      const availability = document.createElement("span");
      availability.className = "language-availability " + (language.availabilityStatus === "available" ? "is-available" : "is-preparing");
      availability.textContent = language.availabilityLabel || (language.availabilityStatus === "available" ? "Disponível · dados em revisão" : "Em preparação");
      const validation = document.createElement("span");
      validation.className = "language-validation";
      validation.textContent = language.corpusEntries
        ? language.corpusEntries + " registos · " + (language.validationLabel || "por validar")
        : (language.validationLabel || "Identificação por validar");
      meta.append(availability, validation);
      row.append(name, meta);
      list.append(row);
    });
  }

  function renderMessage(title, detail) {
    const output = $("translated-text");
    const state = $("translation-state");
    if (output) output.value = title;
    if (state) state.textContent = title === "Tradução não encontrada." ? "Sem correspondência" : "Resultado da pesquisa";
    $("result-note").textContent = detail;
  }

  function findLocalLanguageMatches(query) {
    const term = normalize(query);
    if (!term) return [];
    const matched = dictionary.filter((entry) => entry.status !== "rejected" && Object.values(entry.translations || {}).some((value) => {
      const candidate = normalize(value);
      return candidate && (candidate === term || candidate.startsWith(term) || candidate.includes(term));
    }));
    const concepts = new Set(matched.map((entry) => normalize(entry.translations?.pt || Object.values(entry.translations || {})[0] || "")));
    const groups = new Map();
    dictionary.filter((entry) => entry.status !== "rejected" && concepts.has(normalize(entry.translations?.pt || Object.values(entry.translations || {})[0] || ""))).forEach((entry, index) => {
      const key = normalize(entry.translations?.pt || Object.values(entry.translations || {})[0] || "");
      if (!groups.has(key)) groups.set(key, { entryId: entry.id || "local-" + index, context: entry.context || "", variant: entry.variant || "", status: "validated", matches: [] });
      const group = groups.get(key);
      if (entry.status !== "validated") group.status = "candidate";
      Object.entries(entry.translations || {}).forEach(([code, value]) => {
        const language = languages.find((item) => item.code === code);
        if (!group.matches.some((item) => item.code === code && normalize(item.text) === normalize(value))) group.matches.push({ code, name: language?.name || code, group: language?.group || "national", text: value, status: entry.status || "candidate" });
      });
    });
    return [...groups.values()].slice(0, 40);
  }

  function appendLexiconResults(results, seen = new Set()) {
    const container = $("independent-search-results");
    let added = 0;
    results.forEach((entry) => {
      const signature = (entry.matches || []).map((item) => item.code + ":" + normalize(item.text)).sort().join("|");
      if (!signature || seen.has(signature)) return;
      seen.add(signature);
      const article = document.createElement("article");
      article.className = "independent-search-result";
      const heading = document.createElement("strong");
      heading.textContent = entry.context || "Correspondência linguística";
      const list = document.createElement("p");
      list.className = "lexicon-match-list";
      list.textContent = (entry.matches || []).map((item) => item.name + ": " + item.text).join(" · ");
      const state = document.createElement("span");
      state.textContent = entry.status === "validated" ? "Registo validado" : "Registo por validar";
      article.append(heading, list, state);
      container.append(article);
      added++;
    });
    return added;
  }

  async function searchIndependentIndex(query) {
    const panel = $("independent-search");
    const status = $("independent-search-status");
    const results = $("independent-search-results");
    if (!panel || !status || !results) return;
    panel.hidden = false;
    results.replaceChildren();
    const seenLexicon = new Set();
    const localMatches = findLocalLanguageMatches(query);
    const localCount = appendLexiconResults(localMatches, seenLexicon);
    if (!API_BASE) {
      status.textContent = localCount
        ? localCount + " correspondência(s) linguística(s) encontradas na base instalada. A pesquisa online não está configurada."
        : "Não foram encontradas correspondências na base instalada. A pesquisa online ainda não está configurada.";
      return;
    }
    status.textContent = "A pesquisar correspondências em todos os idiomas e no índice independente…";
    let remoteCount = 0;
    try {
      const endpoint = new URL(API_BASE + "/api/v1/lexicon/search");
      endpoint.searchParams.set("q", query);
      const response = await fetch(endpoint, { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(10000) });
      if (response.ok) {
        const payload = await response.json();
        remoteCount = appendLexiconResults(Array.isArray(payload.results) ? payload.results : [], seenLexicon);
      }
    } catch (_) {}
    let documentCount = 0;
    try {
      const endpoint = new URL(API_BASE + "/api/v1/search");
      endpoint.searchParams.set("q", query);
      const response = await fetch(endpoint, { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(10000) });
      if (response.ok) {
        const payload = await response.json();
        const items = Array.isArray(payload.results) ? payload.results : [];
        items.forEach((item) => {
          let href;
          try {
            const parsed = new URL(item.url);
            if (!["http:", "https:"].includes(parsed.protocol)) return;
            href = parsed.href;
          } catch (_) { return; }
          const article = document.createElement("article");
          article.className = "independent-search-result";
          const title = document.createElement("a");
          title.href = href;
          title.target = "_blank";
          title.rel = "noopener noreferrer";
          title.textContent = item.title || item.host || "Documento consultado";
          const host = document.createElement("span");
          host.textContent = item.host || new URL(href).hostname;
          const snippet = document.createElement("p");
          snippet.textContent = item.snippet || "Sem excerto disponível.";
          article.append(title, host, snippet);
          results.append(article);
          documentCount++;
        });
      }
    } catch (_) {}
    const total = localCount + remoteCount;
    status.textContent = total + " correspondência(s) linguística(s) e " + documentCount + " referência(s) documental(is). As correspondências incluem os idiomas presentes em cada registo; os registos por validar não são traduções confirmadas.";
    if (!total && !documentCount) status.textContent = "Não foram encontradas correspondências linguísticas nem referências no índice independente.";
  }

  function translate() {
    const sourceCode = $("source-language").value;
    const targetCode = $("target-language").value;
    const input = $("source-text").value.trim();
    if (!input) {
      renderMessage("Escreve algo para pesquisar.", "Introduz uma palavra ou frase para consultar a base local.");
      return;
    }
    if (sourceCode === targetCode) {
      renderMessage(input, "Selecionaste o mesmo idioma de origem e destino.");
      return;
    }

    const usable = dictionary.filter((entry) => {
      const t = entry.translations || {};
      return entry.status !== "rejected" && String(t[sourceCode] || "").trim() && String(t[targetCode] || "").trim();
    });
    const ranked = (items) => [...items].sort((a, b) => {
      const rank = (entry) => entry.status === "validated" ? 0 : entry.status === "reviewed" ? 1 : 2;
      return rank(a) - rank(b);
    });
    const findExact = (term) => ranked(usable.filter((entry) =>
      normalize(entry.translations[sourceCode]) === normalize(term)
    ))[0] || null;

    let resultText = "";
    let detail = "";
    let resultState = "";
    const exact = findExact(input);

    if (exact) {
      resultText = exact.translations[targetCode];
      detail = [exact.context, exact.variant ? "Variante: " + exact.variant : "", exact.source?.reference ? "Referência: " + exact.source.reference : "", exact.status === "validated" ? "Registo validado" : "Registo por validar — confirme com um falante competente"].filter(Boolean).join(" · ");
      resultState = exact.status === "validated" ? "Tradução local validada" : "Correspondência lexical em revisão";
    } else {
      // Correspondência composta por expressões mais longas primeiro. Mantém
      // espaços e pontuação; nunca inventa uma palavra que não esteja registada.
      const tokens = input.match(/[\\p{L}\\p{M}]+(?:['’][\\p{L}\\p{M}]+)*|[^\\p{L}\\p{M}]+/gu) || [];
      const wordIndexes = tokens.map((token, index) => /[\\p{L}\\p{M}]/u.test(token) ? index : -1).filter((index) => index >= 0);
      const translated = [];
      let cursor = 0;
      let complete = true;
      while (cursor < wordIndexes.length) {
        let match = null;
        let matchEnd = cursor;
        const maxWords = Math.min(6, wordIndexes.length - cursor);
        for (let size = maxWords; size >= 1; size--) {
          const firstIndex = wordIndexes[cursor];
          const lastIndex = wordIndexes[cursor + size - 1];
          const between = tokens.slice(firstIndex, lastIndex + 1).join("");
          if (size > 1 && !/^[\\p{L}\\p{M}]+(?:['’][\\p{L}\\p{M}]+)*(?:\\s+[\\p{L}\\p{M}]+(?:['’][\\p{L}\\p{M}]+)*)+$/u.test(between)) continue;
          match = findExact(between);
          if (match) { matchEnd = cursor + size; break; }
        }
        if (!match) { complete = false; break; }
        translated.push({ start: wordIndexes[cursor], end: wordIndexes[matchEnd - 1], text: match.translations[targetCode] });
        cursor = matchEnd;
      }
      if (complete && translated.length) {
        let assembled = "";
        let tokenCursor = 0;
        translated.forEach((part) => {
          assembled += tokens.slice(tokenCursor, part.start).join("");
          assembled += part.text;
          tokenCursor = part.end + 1;
        });
        assembled += tokens.slice(tokenCursor).join("");
        resultText = assembled;
        detail = "Resultado composto por expressões registadas. A estrutura gramatical pode exigir revisão de um falante.";
        resultState = "Tradução composta · em revisão";
      }
    }

    if (!resultText) {
      renderMessage("Correspondência não encontrada.", "A base instalada não contém uma correspondência completa para este texto e par de idiomas. A pesquisa independente abaixo procura registos relacionados, mas não substitui uma tradução.");
      searchIndependentIndex(input);
      return;
    }
    renderMessage(resultText, detail || "Correspondência encontrada na base local.");
    const state = $("translation-state");
    if (state) state.textContent = resultState;
    searchIndependentIndex(input);
  }

  function swapLanguages() {
    const source = $("source-language");
    const target = $("target-language");
    const previous = source.value;
    source.value = target.value;
    target.value = previous;
    translate();
  }

  function saveProposal(event) {
    event.preventDefault();
    const proposal = {
      id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      source: $("proposal-source").value.trim(),
      sourceLanguage: $("proposal-source-language").value,
      translation: $("proposal-translation").value.trim(),
      targetLanguage: $("proposal-target-language").value,
      notes: $("proposal-notes").value.trim(),
      createdAt: new Date().toISOString(),
      status: "pending-local"
    };
    if (!proposal.source || !proposal.translation) return;
    if (proposal.sourceLanguage === proposal.targetLanguage) {
      $("form-feedback").textContent = "Escolhe dois idiomas diferentes.";
      return;
    }
    try {
      const key = "75idiomas-local-proposals-v1";
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      saved.push(proposal);
      localStorage.setItem(key, JSON.stringify(saved));
      $("form-feedback").textContent = "Proposta guardada neste dispositivo. Não foi enviada para nenhum servidor.";
      $("contribution-form").reset();
    } catch (_) {
      $("form-feedback").textContent = "Não foi possível guardar a proposta neste dispositivo. Verifica o espaço disponível.";
    }
  }

  function ensureLocalInstallation() {
    const key = "75idiomas-installation-id-v1";
    let installationId = "";
    try {
      installationId = localStorage.getItem(key) || "";
      if (!/^[0-9a-f-]{36}$/i.test(installationId)) {
        installationId = crypto.randomUUID();
        localStorage.setItem(key, installationId);
      }
    } catch (_) {
      installationId = "temporario";
    }
    const label = $("installation-id");
    if (label) label.textContent = installationId === "temporario"
      ? "Identificador temporário desta sessão"
      : "Instalação local activa · " + installationId.slice(0, 8).toUpperCase();
  }

  function bindThemeControl() {
    let saved = "light";
    try { saved = localStorage.getItem(THEME_KEY) || "light"; } catch (_) {}
    applyTheme(saved);
    const selector = $("theme-select");
    if (selector) selector.addEventListener("change", () => applyTheme(selector.value));
  }

  function bindCookieNotice() {
    const notice = $("cookie-notice");
    const dismiss = $("cookie-dismiss");
    const reset = $("settings-cookie-reset");
    if (!notice) return;
    const show = () => { notice.hidden = false; };
    const hide = () => {
      notice.hidden = true;
      try { localStorage.setItem(COOKIE_NOTICE_KEY, "dismissed"); } catch (_) {}
    };
    let dismissed = false;
    try { dismissed = localStorage.getItem(COOKIE_NOTICE_KEY) === "dismissed"; } catch (_) {}
    notice.hidden = dismissed;
    if (dismiss) dismiss.addEventListener("click", hide);
    if (reset) reset.addEventListener("click", show);
  }

  async function loadDatabase() {
    const list = $("language-list");
    const note = $("result-note");
    if (note) note.textContent = "A carregar a base linguística…";
    try {
      const [languageResponse, dictionaryResponse] = await Promise.all([
        fetch(DATA_PATH + "languages.json", { cache: "no-cache" }),
        fetch(DATA_PATH + "dictionary.json", { cache: "no-cache" })
      ]);
      if (!languageResponse.ok || !dictionaryResponse.ok) {
        throw new Error("Não foi possível carregar o catálogo ou o dicionário principal.");
      }
      const localLanguages = await languageResponse.json();
      const dictionaryPayload = await dictionaryResponse.json();
      if (!Array.isArray(localLanguages) || !localLanguages.length) {
        throw new Error("O catálogo local está vazio ou tem um formato inválido.");
      }
      const existingEntries = Array.isArray(dictionaryPayload) ? dictionaryPayload : (dictionaryPayload.entries || []);
      if (!Array.isArray(existingEntries)) throw new Error("O dicionário principal tem um formato inválido.");

      // O dicionário principal fica sempre disponível. Os ficheiros adicionais
      // são carregados separadamente para que um ficheiro em falta não bloqueie
      // toda a ferramenta de tradução.
      const candidatePaths = [1, 2, 3, 4, 5].map((number) => DATA_PATH + "dictionary-candidates-" + number + ".txt");
      const candidateResponses = await Promise.all(candidatePaths.map((path) =>
        fetch(path, { cache: "no-cache" }).catch(() => null)
      ));
      const candidateTexts = await Promise.all(candidateResponses.map(async (response) =>
        response && response.ok ? response.text() : ""
      ));
      let candidateEntries = [];
      try {
        const combined = JSON.parse(candidateTexts.join("\n"));
        if (Array.isArray(combined)) candidateEntries = combined;
      } catch (_) {
        candidateEntries = [];
        candidateTexts.forEach((source) => {
          if (!source.trim()) return;
          try {
            const parsed = JSON.parse(source);
            if (Array.isArray(parsed)) candidateEntries.push(...parsed);
          } catch (_) {}
        });
      }

      languages = localLanguages;
      const byId = new Map();
      existingEntries.concat(candidateEntries).forEach((entry, index) => {
        if (!entry || typeof entry !== "object" || !entry.translations) return;
        byId.set(entry.id || "local-" + index, entry);
      });
      dictionary = [...byId.values()];

      try {
        const saved = localStorage.getItem(SNAPSHOT_KEY);
        if (saved) {
          const snapshot = JSON.parse(saved);
          if (Array.isArray(snapshot.entries)) {
            snapshot.entries.forEach((entry, index) => {
              if (entry && entry.translations) byId.set(entry.id || "snapshot-" + index, entry);
            });
            dictionary = [...byId.values()];
          }
          if (Array.isArray(snapshot.languages)) {
            const languageMap = new Map(languages.map((item) => [item.code, item]));
            snapshot.languages.forEach((item) => languageMap.set(item.code, {
              ...(languageMap.get(item.code) || {}), ...item,
              aliases: item.aliases || languageMap.get(item.code)?.aliases || []
            }));
            languages = [...languageMap.values()];
          }
        }
      } catch (_) {}

      fillSelect("source-language", "pt");
      fillSelect("target-language", "kimbundu");
      fillSelect("proposal-source-language", "pt");
      fillSelect("proposal-target-language", "kimbundu");
      renderCatalog($("language-search")?.value || "");
      if (note) note.textContent = "Base local pronta · " + dictionary.length + " registos carregados. Podes traduzir.";
      syncServerSnapshot();
    } catch (error) {
      console.error("Falha ao carregar a base linguística incluída:", error);
      if (note) note.textContent = "Erro ao carregar a base local. Tenta actualizar a página.";
      if (list) list.textContent = "Não foi possível abrir a base linguística instalada.";
    }
  }

  async function syncServerSnapshot() {
    if (!API_BASE || !navigator.onLine) return;
    try {
      const response = await fetch(API_BASE + "/api/v1/snapshot", { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Snapshot indisponível");
      const snapshot = await response.json();
      if (!Array.isArray(snapshot.entries) || !Array.isArray(snapshot.languages)) throw new Error("Snapshot inválido");
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
      const entriesById = new Map(dictionary.map((entry, index) => [entry.id || "local-" + index, entry]));
      snapshot.entries.forEach((entry) => entriesById.set(entry.id, entry));
      dictionary = [...entriesById.values()];
      const languageMap = new Map(languages.map((item) => [item.code, item]));
      snapshot.languages.forEach((item) => languageMap.set(item.code, { ...(languageMap.get(item.code) || {}), ...item, aliases: item.aliases || languageMap.get(item.code)?.aliases || [] }));
      languages = [...languageMap.values()];
      fillSelect("source-language", $("source-language")?.value || "pt");
      fillSelect("target-language", $("target-language")?.value || "kimbundu");
      fillSelect("proposal-source-language", "pt");
      fillSelect("proposal-target-language", "kimbundu");
      renderCatalog($("language-search")?.value || "");
      const note = $("result-note");
      if (note) note.textContent = "Base própria sincronizada · " + dictionary.length + " registos disponíveis, com cópia local para uso offline.";
    } catch (error) {
      console.warn("Não foi possível sincronizar a base própria:", error);
    }
  }

  window.addEventListener("online", syncServerSnapshot);

  function bindControls() {
    $("translate-button").addEventListener("click", translate);
    $("swap-languages").addEventListener("click", swapLanguages);
    $("source-text").addEventListener("input", (event) => {
      $("character-count").textContent = event.target.value.length + " / 500";
    });
    $("source-text").addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") translate();
    });
    $("language-search").addEventListener("input", (event) => renderCatalog(event.target.value));
    $("contribution-form").addEventListener("submit", saveProposal);
  }

  bindNavigation();
  bindSmartMobileNavigation();
  bindSidebar();
  bindControls();
  ensureLocalInstallation();
  bindThemeControl();
  bindCookieNotice();
  loadDatabase();
  setPage(window.location.hash.slice(1) || "traduzir");
})();