(() => {
  "use strict";

  const DATA_PATH = "data/";
  const COOKIE_NOTICE_KEY = "75idiomas-cookie-notice-v1";
  const THEME_KEY = "75idiomas-theme-v1";
  const GITHUB_REPO = "Joselio-joao/75-Idiomas";
  const GITHUB_ISSUES_API = "https://api.github.com/search/issues?q=" + encodeURIComponent("repo:" + GITHUB_REPO + " is:issue in:title \"[75 Idiomas] Proposta linguística\"") + "&sort=created&order=desc&per_page=8";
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


  function bindSmartMobileNavigation() {
    const nav = document.querySelector(".mobile-nav");
    if (!nav) return;

    let typing = false;
    let touchStartY = null;
    let touchLastY = null;
    let touchDirection = 0;
    let touchDistance = 0;
    let wheelDirection = 0;
    let wheelDistance = 0;
    const GESTURE_THRESHOLD = 22;
    const WHEEL_THRESHOLD = 28;

    const hide = () => document.body.classList.add("mobile-nav-hidden");
    const show = () => {
      if (!typing) document.body.classList.remove("mobile-nav-hidden");
    };

    const applyGesture = (fingerDelta, source) => {
      if (Math.abs(fingerDelta) < 0.5) return;
      // O dedo sobe: esconder. O dedo desce: mostrar.
      const nextDirection = fingerDelta < 0 ? -1 : 1;
      if (source === "touch") {
        if (nextDirection !== touchDirection) {
          touchDirection = nextDirection;
          touchDistance = 0;
        }
        touchDistance += Math.abs(fingerDelta);
        if (touchDistance >= GESTURE_THRESHOLD) {
          if (touchDirection < 0) hide();
          else show();
        }
        return;
      }
      if (nextDirection !== wheelDirection) {
        wheelDirection = nextDirection;
        wheelDistance = 0;
      }
      wheelDistance += Math.abs(fingerDelta);
      if (wheelDistance >= WHEEL_THRESHOLD) {
        // Roda para baixo = esconder; roda para cima = mostrar.
        if (wheelDirection < 0) hide();
        else show();
      }
    };

    document.addEventListener("touchstart", (event) => {
      if (!event.touches || event.touches.length !== 1) {
        touchStartY = touchLastY = null;
        touchDirection = 0;
        touchDistance = 0;
        return;
      }
      touchStartY = touchLastY = event.touches[0].clientY;
      touchDirection = 0;
      touchDistance = 0;
    }, { passive: true });

    document.addEventListener("touchmove", (event) => {
      if (typing || touchLastY === null || !event.touches || event.touches.length !== 1) return;
      const currentY = event.touches[0].clientY;
      const delta = currentY - touchLastY;
      touchLastY = currentY;
      applyGesture(delta, "touch");
    }, { passive: true });

    const resetTouch = () => {
      touchStartY = touchLastY = null;
      touchDirection = 0;
      touchDistance = 0;
    };
    document.addEventListener("touchend", resetTouch, { passive: true });
    document.addEventListener("touchcancel", resetTouch, { passive: true });

    window.addEventListener("wheel", (event) => {
      if (typing) return;
      // deltaY positivo é rolagem para baixo; negativo é rolagem para cima.
      const delta = Math.abs(event.deltaY) < 0.5 ? 0 : event.deltaY;
      if (!delta) return;
      if (Math.sign(delta) !== wheelDirection) {
        wheelDirection = Math.sign(delta);
        wheelDistance = 0;
      }
      wheelDistance += Math.abs(delta);
      if (wheelDistance >= WHEEL_THRESHOLD) {
        if (wheelDirection > 0) hide();
        else show();
      }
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

  function saveProposal(event) {
    event.preventDefault();
    const proposal = {
      source: $("proposal-source").value.trim(),
      sourceLanguage: $("proposal-source-language").value,
      translation: $("proposal-translation").value.trim(),
      targetLanguage: $("proposal-target-language").value,
      notes: $("proposal-notes").value.trim()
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

    const languageName = (code) => languages.find((language) => language.code === code)?.name || code;
    const title = "[75 Idiomas] Proposta linguística: " + proposal.source.slice(0, 70);
    const body = [
      "## Palavra ou expressão original",
      proposal.source,
      "",
      "## Idioma original",
      languageName(proposal.sourceLanguage) + " (" + proposal.sourceLanguage + ")",
      "",
      "## Tradução proposta",
      proposal.translation,
      "",
      "## Idioma da tradução",
      languageName(proposal.targetLanguage) + " (" + proposal.targetLanguage + ")",
      "",
      "## Contexto, variante ou fonte",
      proposal.notes || "Não indicado.",
      "",
      "---",
      "**Estado inicial:** pendente de revisão. Esta proposta não é uma tradução validada.",
      "**Origem:** formulário público do 75 Idiomas."
    ].join("\n");
    const url = "https://github.com/" + GITHUB_REPO + "/issues/new?template=proposta-linguistica.md&title="
      + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
    $("form-feedback").textContent = "A abrir o GitHub para confirmares a criação pública da proposta…";
    window.location.assign(url);
  }

  function renderDatabaseProposals(items, totalCount) {
    const list = $("database-proposals");
    const summary = $("database-summary");
    const connection = $("database-connection");
    if (!list || !summary || !connection) return;
    connection.textContent = "GitHub ligado";
    connection.classList.add("connected");
    summary.textContent = totalCount + " propostas registadas no repositório. A lista apresenta as mais recentes.";
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Ainda não existem propostas registadas. Sê o primeiro a contribuir.";
      list.append(empty);
      return;
    }
    items.forEach((item) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "database-proposal";
      row.addEventListener("click", () => window.open(item.html_url, "_blank", "noopener,noreferrer"));
      const title = document.createElement("strong");
      title.textContent = item.title.replace(/^\[75 Idiomas\]\s*/i, "");
      const meta = document.createElement("span");
      const state = item.state === "open" ? "Pendente" : "Fechada";
      const date = new Date(item.created_at);
      meta.textContent = state + " · " + date.toLocaleDateString("pt-PT") + " · " + (item.user?.login || "Contribuidor");
      row.append(title, meta);
      list.append(row);
    });
  }

  async function loadGitHubProposals() {
    const connection = $("database-connection");
    const summary = $("database-summary");
    const list = $("database-proposals");
    try {
      const response = await fetch(GITHUB_ISSUES_API, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("GitHub API indisponível (" + response.status + ").");
      const data = await response.json();
      renderDatabaseProposals(data.items || [], Number(data.total_count || 0));
    } catch (error) {
      if (connection) connection.textContent = "Ligação indisponível";
      if (summary) summary.textContent = "Não foi possível consultar agora o registo central. Podes abrir o repositório directamente.";
      if (list) {
        list.replaceChildren();
        const link = document.createElement("button");
        link.type = "button";
        link.className = "database-proposal";
        link.textContent = "Consultar propostas no GitHub";
        link.addEventListener("click", () => window.open("https://github.com/" + GITHUB_REPO + "/issues", "_blank", "noopener,noreferrer"));
        list.append(link);
      }
      console.warn(error);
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

  function applyTheme(theme) {
    const selected = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = selected;
    document.documentElement.style.colorScheme = selected;
    document.querySelectorAll("[data-logo]").forEach((logo) => {
      logo.src = "assets/75-idiomas-logo-" + (selected === "dark" ? "dark" : "light") + ".svg?v=20261214-identity24";
    });
    const selector = $("theme-select");
    if (selector && selector.value !== selected) selector.value = selected;
    try { localStorage.setItem(THEME_KEY, selected); } catch (_) { /* armazenamento indisponível */ }
  }

  function bindThemeControl() {
    let saved = "light";
    try { saved = localStorage.getItem(THEME_KEY) || "light"; } catch (_) { /* usa o tema claro */ }
    applyTheme(saved);
    const selector = $("theme-select");
    if (selector) selector.addEventListener("change", () => applyTheme(selector.value));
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
      });
    }
  }

  function bindControls() {
    const proposalsButton = $("open-proposals");
    if (proposalsButton) proposalsButton.addEventListener("click", () => window.open("https://github.com/" + GITHUB_REPO + "/issues", "_blank", "noopener,noreferrer"));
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
  bindThemeControl();
  bindCookieNotice();
  loadDatabase();
  loadGitHubProposals();
  setPage(window.location.hash.slice(1) || "inicio");
})();