import { createDirectionTracker } from "./navigation-logic.mjs";

(() => {
  "use strict";

  const DATA_PATH = "data/";
  const COOKIE_NOTICE_KEY = "75idiomas-cookie-notice-v1";
  const THEME_KEY = "75idiomas-theme-v1";
  const $ = (id) => document.getElementById(id);
  const normalize = (value) => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim().toLocaleLowerCase("pt");

  let languages = [];
  let dictionary = [];
  let sidebarScrollY = 0;

  function setPage(pageName, options = {}) {
    if (document.body.classList.contains("sidebar-open")) closeSidebar();
    const knownPages = ["traduzir", "pesquisar", "idiomas", "contribuir", "projeto", "definicoes", "termos", "privacidade", "cookies"];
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

  function translate() {
    const sourceCode = $("source-language").value;
    const targetCode = $("target-language").value;
    const input = $("source-text").value.trim();
    if (!input) {
      renderMessage("Escreve algo para pesquisar.", "A pesquisa é feita exclusivamente na base instalada neste dispositivo.");
      return;
    }
    if (sourceCode === targetCode) {
      renderMessage(input, "Selecionaste o mesmo idioma de origem e destino.");
      return;
    }

    const query = normalize(input);
    const matches = dictionary.filter((entry) => {
      const translations = entry.translations || {};
      return normalize(translations[sourceCode]) === query
        && String(translations[targetCode] || "").trim()
        && entry.status !== "rejected";
    });

    if (!matches.length) {
      renderMessage("Tradução não encontrada na base local.", "Esta pesquisa não encontrou correspondência exacta na base instalada. Não foi feita nenhuma chamada à Internet.");
      return;
    }

    const result = matches[0];
    const isValidated = result.status === "validated";
    const details = [
      result.context,
      result.variant ? "Variante: " + result.variant : "",
      result.source?.reference ? "Referência: " + result.source.reference : "",
      isValidated ? "Registo validado" : "Candidato por validar — confirme com um falante competente"
    ];
    renderMessage(result.translations[targetCode], details.filter(Boolean).join(" · "));
    const state = $("translation-state");
    if (state) state.textContent = isValidated ? "Tradução local" : "Candidato em revisão";
  }

  let searchMode = "local";
  let onlineSearchController = null;

  function setSearchMode(mode) {
    searchMode = mode === "online" ? "online" : "local";
    document.querySelectorAll("[data-search-mode]").forEach((button) => {
      const active = button.dataset.searchMode === searchMode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const languageControl = $("online-search-language");
    if (languageControl) languageControl.disabled = searchMode !== "online";
    const status = $("integrated-search-status");
    if (status) status.textContent = searchMode === "local"
      ? "Modo local: pesquisa nos dados instalados. Funciona sem Internet."
      : "Modo online: consulta a pesquisa da Wikipédia. É necessária uma ligação à Internet.";
    if ($("integrated-search-query")?.value.trim()) runIntegratedSearch();
  }

  function clearSearchResults(message) {
    const results = $("integrated-search-results");
    if (!results) return;
    results.replaceChildren();
    if (message) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = message;
      results.append(empty);
    }
  }

  function appendSearchResult(container, title, description, meta) {
    const article = document.createElement("article");
    article.className = "integrated-search-result";
    const heading = document.createElement("h3");
    heading.textContent = title;
    const body = document.createElement("p");
    body.textContent = description || "Sem resumo disponível.";
    const source = document.createElement("small");
    source.textContent = meta;
    article.append(heading, body, source);
    container.append(article);
  }

  function searchLocalCatalog(query) {
    const results = $("integrated-search-results");
    if (!results) return;
    results.replaceChildren();
    const term = normalize(query);
    const found = [];
    dictionary.forEach((entry) => {
      if (entry.status === "rejected") return;
      const translations = entry.translations || {};
      const values = Object.entries(translations).filter(([, value]) => value)
        .map(([code, value]) => ({ code, value: String(value) }));
      const matched = values.some((item) => normalize(item.value).includes(term))
        || normalize([entry.context, entry.variant, entry.notes].filter(Boolean).join(" ")).includes(term);
      if (matched) found.push({ entry, values });
    });
    languages.forEach((language) => {
      const searchable = [language.name, ...(language.aliases || []), language.family || ""].join(" ");
      if (normalize(searchable).includes(term)) {
        appendSearchResult(results, language.name, language.description || "Língua registada no catálogo de línguas de Angola.", "Catálogo local · " + (language.availabilityLabel || language.availabilityStatus || "registo"));
      }
    });
    found.slice(0, 30).forEach(({ entry, values }) => {
      const label = values.map((item) => item.code.toUpperCase() + ": " + item.value).join(" · ");
      appendSearchResult(label || "Registo linguístico", entry.context || entry.variant || "Correspondência encontrada na base linguística instalada.", entry.status === "validated" ? "Base local · validado" : "Base local · candidato em revisão");
    });
    $("integrated-search-status").textContent = found.length + " registos linguísticos encontrados na instalação.";
    if (!results.children.length) clearSearchResults("Não foram encontradas correspondências locais. Liga a Internet e escolhe a pesquisa online para procurar mais informação.");
  }

  async function searchOnline(query) {
    const results = $("integrated-search-results");
    const status = $("integrated-search-status");
    if (!navigator.onLine) {
      status.textContent = "Sem ligação à Internet. Podes continuar a pesquisar no modo local.";
      clearSearchResults("A pesquisa online não está disponível sem ligação.");
      return;
    }
    if (onlineSearchController) onlineSearchController.abort();
    onlineSearchController = new AbortController();
    const wikiLanguage = $("online-search-language")?.value || "pt";
    const endpoint = "https://" + wikiLanguage + ".wikipedia.org/w/api.php?action=query&list=search&srsearch="
      + encodeURIComponent(query) + "&format=json&formatversion=2&srlimit=8&origin=*";
    status.textContent = "A pesquisar na Wikipédia…";
    clearSearchResults("");
    try {
      const response = await fetch(endpoint, { signal: onlineSearchController.signal, headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("O serviço de pesquisa respondeu com erro.");
      const payload = await response.json();
      const items = payload.query?.search || [];
      results.replaceChildren();
      items.forEach((item) => {
        const excerpt = String(item.snippet || "").replace(/<[^>]*>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
        appendSearchResult(item.title, excerpt, "Wikipédia · " + wikiLanguage.toUpperCase());
      });
      status.textContent = items.length + " resultados online apresentados dentro do 75 Idiomas.";
      if (!items.length) clearSearchResults("Não foram encontrados resultados online para esta pesquisa.");
    } catch (error) {
      if (error.name === "AbortError") return;
      status.textContent = "Não foi possível concluir a pesquisa online.";
      clearSearchResults("Verifica a ligação à Internet e tenta novamente. A pesquisa local continua disponível.");
    }
  }

  function runIntegratedSearch() {
    const query = $("integrated-search-query")?.value.trim();
    if (!query) {
      clearSearchResults("Escreve um termo para iniciar a pesquisa.");
      $("integrated-search-status").textContent = "Introduz uma palavra ou assunto.";
      return;
    }
    if (searchMode === "online") searchOnline(query);
    else searchLocalCatalog(query);
  }

  function bindIntegratedSearch() {
    document.querySelectorAll("[data-search-mode]").forEach((button) => {
      button.addEventListener("click", () => setSearchMode(button.dataset.searchMode));
    });
    $("integrated-search-submit")?.addEventListener("click", runIntegratedSearch);
    $("integrated-search-query")?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") runIntegratedSearch();
    });
    $("online-search-language")?.addEventListener("change", () => {
      if (searchMode === "online" && $("integrated-search-query")?.value.trim()) runIntegratedSearch();
    });
    setSearchMode("local");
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
    try {
      const [languageResponse, dictionaryResponse] = await Promise.all([
        fetch(DATA_PATH + "languages.json"),
        fetch(DATA_PATH + "dictionary.json")
      ]);
      if (!languageResponse.ok || !dictionaryResponse.ok) {
        throw new Error("Os ficheiros de dados incluídos na aplicação não estão disponíveis.");
      }
      const localLanguages = await languageResponse.json();
      const dictionaryPayload = await dictionaryResponse.json();
      if (!Array.isArray(localLanguages) || !localLanguages.length) {
        throw new Error("O catálogo local está vazio ou tem um formato inválido.");
      }
      languages = localLanguages;
      dictionary = Array.isArray(dictionaryPayload) ? dictionaryPayload : (dictionaryPayload.entries || []);
      fillSelect("source-language", "pt");
      fillSelect("target-language", "kimbundu");
      fillSelect("proposal-source-language", "pt");
      fillSelect("proposal-target-language", "kimbundu");
      renderCatalog($("language-search")?.value || "");
      const count = $("result-note");
      if (count) count.textContent = "Base local carregada · " + dictionary.length + " registos disponíveis neste dispositivo.";
    } catch (error) {
      console.error("Falha ao carregar a base linguística incluída:", error);
      if (list) list.textContent = "Não foi possível abrir a base linguística instalada. Reinstala ou actualiza a aplicação.";
    }
  }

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
  bindIntegratedSearch();
  ensureLocalInstallation();
  bindThemeControl();
  bindCookieNotice();
  loadDatabase();
  setPage(window.location.hash.slice(1) || "traduzir");
})();