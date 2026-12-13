(() => {
  "use strict";

  const DATA_PATH = "data/";
  const PROPOSALS_KEY = "75idiomas-proposals-v1";
  const COOKIE_NOTICE_KEY = "75idiomas-cookie-notice-v1";
  const $ = (id) => document.getElementById(id);
  const normalize = (value) => String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .trim().toLocaleLowerCase("pt");

  let languages = [];
  let dictionary = [];
  let sidebarScrollY = 0;

  function setPage(pageName) {
    if (document.body.classList.contains("sidebar-open")) closeSidebar();
    const knownPages = ["inicio", "traduzir", "idiomas", "contribuir", "projeto", "definicoes", "termos", "privacidade", "cookies"];
    const page = knownPages.includes(pageName) ? pageName : "inicio";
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
    if (window.location.hash !== "#" + page) history.replaceState(null, "", "#" + page);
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
    window.addEventListener("hashchange", () => setPage(window.location.hash.slice(1)));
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
    groupedLanguages().forEach((groupData) => {
      if (!groupData.items.length) return;
      const group = document.createElement("optgroup");
      group.label = groupData.label;
      groupData.items.forEach((language) => {
        const option = document.createElement("option");
        option.value = language.code;
        option.textContent = language.name;
        group.append(option);
      });
      select.append(group);
    });
    if (defaultValue && languages.some((item) => item.code === defaultValue)) select.value = defaultValue;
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
    $("language-count").textContent = filtered.length + " de " + national.length;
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
      const status = document.createElement("span");
      status.textContent = language.validationLabel || "Identificação por validar";
      row.append(name, status);
      list.append(row);
    });
  }

  function renderMessage(title, detail) {
    $("translation-result").textContent = title;
    $("result-note").textContent = detail;
  }

  function translate() {
    const sourceCode = $("source-language").value;
    const targetCode = $("target-language").value;
    const input = $("source-text").value.trim();
    if (!input) {
      renderMessage("Escreve algo para pesquisar.", "A pesquisa consulta apenas os registos existentes na base de dados.");
      return;
    }
    if (sourceCode === targetCode) {
      renderMessage(input, "Selecionaste o mesmo idioma de origem e destino.");
      return;
    }
    const query = normalize(input);
    const entry = dictionary.find((item) => {
      const translations = item.translations || {};
      const hasVerifiedSource = item.source && typeof item.source === "object"
        && String(item.source.reference || "").trim();
      return item.status === "validated" && hasVerifiedSource
        && normalize(translations[sourceCode]) === query && Boolean(translations[targetCode]);
    });
    if (!entry) {
      renderMessage("Tradução não encontrada.", "Esta combinação ainda não existe na base de dados. Podes registar uma proposta na área Contribuir.");
      return;
    }
    const review = entry.status === "validated" ? "Registo validado" : "Registo ainda não validado";
    const notes = [entry.context, entry.variant ? "Variante: " + entry.variant : "", review].filter(Boolean);
    renderMessage(entry.translations[targetCode], notes.join(" · ") || "Registo encontrado na base de dados.");
  }

  function swapLanguages() {
    const source = $("source-language");
    const target = $("target-language");
    const previous = source.value;
    source.value = target.value;
    target.value = previous;
    translate();
  }

  function readProposals() {
    try {
      const saved = JSON.parse(localStorage.getItem(PROPOSALS_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (_) {
      return [];
    }
  }

  function saveProposal(event) {
    event.preventDefault();
    const proposal = {
      source: $("proposal-source").value.trim(),
      sourceLanguage: $("proposal-source-language").value,
      translation: $("proposal-translation").value.trim(),
      targetLanguage: $("proposal-target-language").value,
      notes: $("proposal-notes").value.trim(),
      status: "pending-review",
      createdAt: new Date().toISOString()
    };
    if (!proposal.source || !proposal.translation) return;
    const knownCodes = new Set(languages.map((language) => language.code));
    if (!knownCodes.has(proposal.sourceLanguage) || !knownCodes.has(proposal.targetLanguage)) {
      $("form-feedback").textContent = "Seleciona idiomas existentes no catálogo.";
      return;
    }
    if (proposal.sourceLanguage === proposal.targetLanguage) {
      $("form-feedback").textContent = "Escolhe dois idiomas diferentes.";
      return;
    }
    try {
      const proposals = readProposals();
      if (proposals.length >= 1000) {
        $("form-feedback").textContent = "Limite local de propostas atingido. Exporta ou remove dados antes de continuar.";
        return;
      }
      proposals.push(proposal);
      localStorage.setItem(PROPOSALS_KEY, JSON.stringify(proposals));
      $("form-feedback").textContent = "Proposta guardada neste dispositivo. Ainda não foi enviada para uma base central.";
      event.currentTarget.reset();
      $("proposal-source-language").value = "pt";
      $("proposal-target-language").value = "umbundu";
    } catch (_) {
      $("form-feedback").textContent = "Não foi possível guardar. Verifica o espaço disponível no navegador.";
    }
  }

  async function loadDatabase() {
    try {
      const [languageResponse, dictionaryResponse] = await Promise.all([
        fetch(DATA_PATH + "languages.json"),
        fetch(DATA_PATH + "dictionary.json")
      ]);
      if (!languageResponse.ok || !dictionaryResponse.ok) throw new Error("Falha ao carregar os ficheiros JSON.");
      const loadedLanguages = await languageResponse.json();
      const loadedDictionary = await dictionaryResponse.json();
      if (!Array.isArray(loadedLanguages) || !Array.isArray(loadedDictionary)) throw new Error("Formato de dados inválido.");
      languages = loadedLanguages;
      dictionary = loadedDictionary;
      fillSelect("source-language", "pt");
      fillSelect("target-language", "umbundu");
      fillSelect("proposal-source-language", "pt");
      fillSelect("proposal-target-language", "umbundu");
      renderCatalog();
    } catch (error) {
      renderMessage("Base de dados indisponível.", "Abre o projeto através de um servidor web ou GitHub Pages e confirma os ficheiros em /data.");
      console.error(error);
    }
  }

  function bindCookieNotice() {
    const notice = $("cookie-notice");
    const dismiss = $("cookie-dismiss");
    if (!notice || !dismiss) return;
    try {
      if (localStorage.getItem(COOKIE_NOTICE_KEY) !== "dismissed") notice.hidden = false;
    } catch (_) { notice.hidden = false; }
    dismiss.addEventListener("click", () => {
      notice.hidden = true;
      try { localStorage.setItem(COOKIE_NOTICE_KEY, "dismissed"); } catch (_) { /* armazenamento indisponível */ }
    });
    const resetNotice = $("settings-cookie-reset");
    if (resetNotice) {
      resetNotice.addEventListener("click", () => {
        try { localStorage.removeItem(COOKIE_NOTICE_KEY); } catch (_) { /* armazenamento indisponível */ }
        notice.hidden = false;
        setPage("cookies");
      });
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
  bindSidebar();
  bindControls();
  bindCookieNotice();
  loadDatabase();
  setPage(window.location.hash.slice(1) || "inicio");
})();