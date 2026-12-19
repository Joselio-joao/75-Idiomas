import { createDirectionTracker } from "./navigation-logic.mjs";

(() => {
  "use strict";

  const DATA_PATH = "data/";
  const API_BASE_URL = "https://seven5-idiomas-api.onrender.com";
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

  function setPage(pageName, options = {}) {
    if (document.body.classList.contains("sidebar-open")) closeSidebar();
    const knownPages = ["traduzir", "idiomas", "contribuir", "projeto", "conta", "definicoes", "termos", "privacidade", "cookies"];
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

  async function translate() {
    const sourceCode = $("source-language").value;
    const targetCode = $("target-language").value;
    const input = $("source-text").value.trim();
    if (!input) {
      renderMessage("Escreve algo para pesquisar.", "A pesquisa consulta apenas registos existentes e validados.");
      return;
    }
    if (sourceCode === targetCode) {
      renderMessage(input, "Selecionaste o mesmo idioma de origem e destino.");
      return;
    }
    const button = $("translate-button");
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    try {
      const params = new URLSearchParams({ from: sourceCode, to: targetCode, q: input });
      const response = await fetch(API_BASE_URL + "/api/v1/translate?" + params.toString(), {
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error("A API não conseguiu concluir a pesquisa.");
      const payload = await response.json();
      const result = payload.results?.[0];
      if (!result) {
        renderMessage("Tradução não encontrada.", "Não existe uma correspondência validada e com fonte para esta combinação. Podes enviar uma proposta em Contribuir.");
        return;
      }
      const notes = [result.context, result.variant ? "Variante: " + result.variant : "",
        result.source?.reference ? "Fonte: " + result.source.reference : "Fonte registada"];
      renderMessage(result.text, notes.filter(Boolean).join(" · "));
    } catch (error) {
      console.warn("API indisponível; a consultar a cópia local:", error);
      const query = normalize(input);
      const entry = dictionary.find((item) => {
        const translations = item.translations || {};
        const hasSource = item.source && typeof item.source === "object" && String(item.source.reference || "").trim();
        return item.status === "validated" && hasSource
          && normalize(translations[sourceCode]) === query && Boolean(translations[targetCode]);
      });
      if (!entry) renderMessage("Serviço temporariamente indisponível.", "Não foi possível contactar a API. Tenta novamente quando a ligação estiver restabelecida.");
      else renderMessage(entry.translations[targetCode], [entry.context, entry.source.reference].filter(Boolean).join(" · "));
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }
  function swapLanguages() {
    const source = $("source-language");
    const target = $("target-language");
    const previous = source.value;
    source.value = target.value;
    target.value = previous;
    translate();
  }

  async function saveProposal(event) {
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
    const submit = $("contribution-form").querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    $("form-feedback").textContent = "A enviar proposta para revisão…";
    try {
      const response = await fetch(API_BASE_URL + "/api/v1/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          from: proposal.sourceLanguage,
          to: proposal.targetLanguage,
          sourceText: proposal.source,
          targetText: proposal.translation,
          context: proposal.notes
        })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message || "Não foi possível registar a proposta.");
      $("form-feedback").textContent = "Proposta recebida com sucesso. Ficou pendente de revisão humana e ainda não é uma tradução validada.";
      $("contribution-form").reset();
    } catch (error) {
      $("form-feedback").textContent = error.message || "Não foi possível contactar o serviço. Tenta novamente.";
    } finally {
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
    }
  }


  let csrfToken = "";
  let resetToken = new URLSearchParams(window.location.search).get("reset_token") || "";
  async function authRequest(path, options = {}) {
    const response = await fetch(API_BASE_URL + "/api/v1/auth/" + path, {
      ...options, credentials: "include",
      headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) }
    });
    const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error?.message || payload.message || "Não foi possível concluir o pedido.");
    return payload;
  }
  function bindAccount() {
    const status = $("account-status"), login = $("account-login"), register = $("account-register");
    const forgot = $("account-forgot"), reset = $("account-reset"), logout = $("account-logout");
    if (!status || !login || !register || !forgot || !reset || !logout) return;
    const showSignedIn = (user) => {
      status.textContent = "Sessão iniciada como " + user.email + (user.role === "admin" ? " · Administração" : "");
      login.hidden = true; register.hidden = true; forgot.hidden = true; reset.hidden = true; logout.hidden = false;
    };
    const showSignedOut = () => {
      status.textContent = "Não tens sessão iniciada.";
      login.hidden = false; register.hidden = false; forgot.hidden = false; logout.hidden = true;
    };
    const submit = async (form, path, after) => {
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true; button.setAttribute("aria-busy", "true");
      try {
        const values = Object.fromEntries(new FormData(form).entries());
        const payload = await authRequest(path, { method: "POST", body: JSON.stringify(values) });
        if (after) after(payload);
        return payload;
      } catch (error) {
        status.textContent = error.message;
        throw error;
      } finally {
        button.disabled = false; button.removeAttribute("aria-busy");
      }
    };
    login.addEventListener("submit", async (event) => {
      event.preventDefault();
      try { await submit(login, "login", (payload) => { showSignedIn(payload.user); login.reset(); }); } catch (_) {}
    });
    register.addEventListener("submit", async (event) => {
      event.preventDefault();
      try { await submit(register, "register", (payload) => { showSignedIn(payload.user); register.reset(); }); } catch (_) {}
    });
    forgot.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await submit(forgot, "password/forgot", () => { status.textContent = "Se a conta existir e o envio estiver configurado, receberás instruções por email."; forgot.reset(); });
      } catch (_) {}
    });
    reset.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await submit(reset, "password/reset", () => {
          status.textContent = "Palavra-passe actualizada. Inicia sessão novamente.";
          resetToken = ""; reset.hidden = true; login.hidden = false; register.hidden = true; forgot.hidden = true;
          history.replaceState(null, "", window.location.pathname + window.location.hash);
        });
      } catch (_) {}
    });
    logout.addEventListener("click", async () => {
      logout.disabled = true;
      try {
        await authRequest("logout", { method: "POST", headers: { "X-CSRF-Token": csrfToken } });
        csrfToken = ""; showSignedOut();
      } catch (error) { status.textContent = error.message; }
      finally { logout.disabled = false; }
    });
    if (resetToken) {
      login.hidden = true; register.hidden = true; forgot.hidden = true; reset.hidden = false;
      reset.addEventListener("submit", (event) => {
        // Inject the one-time token into the request body without displaying it.
        event.preventDefault();
        const password = new FormData(reset).get("password");
        const button = reset.querySelector('button[type="submit"]');
        button.disabled = true;
        authRequest("password/reset", { method: "POST", body: JSON.stringify({ token: resetToken, password }) })
          .then(() => {
            status.textContent = "Palavra-passe actualizada. Inicia sessão novamente.";
            resetToken = ""; reset.hidden = true; login.hidden = false; register.hidden = true; forgot.hidden = true;
            history.replaceState(null, "", window.location.pathname + window.location.hash);
          }).catch(error => { status.textContent = error.message; })
          .finally(() => { button.disabled = false; });
      }, { once: true });
    }
    authRequest("me").then(payload => { csrfToken = payload.csrfToken || ""; showSignedIn(payload.user); }).catch(showSignedOut);
  }

  function applyTheme(theme) {
    const selected = theme === "dark" ? "dark" : "light";
    const logoPath = selected === "dark"
      ? "assets/75-idiomas-logo-dark.svg?v=20261219-brand-theme1"
      : "assets/75-idiomas-logo-light.svg?v=20261219-brand-theme1";
    document.documentElement.setAttribute("data-theme", selected);
    document.documentElement.style.colorScheme = selected;

    // Keep every brand mark synchronized with the active appearance.
    document.querySelectorAll("img[data-logo]").forEach((logo) => {
      if (logo.getAttribute("src") !== logoPath) logo.setAttribute("src", logoPath);
    });

    const selector = $("theme-select");
    if (selector) selector.value = selected;
    try { localStorage.setItem(THEME_KEY, selected); } catch (_) {}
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
    try {
      let languageData, dictionaryData = [];
      try {
        const response = await fetch(API_BASE_URL + "/api/v1/languages", { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("API de idiomas indisponível");
        const payload = await response.json();
        languageData = payload.items || [];
      } catch (apiError) {
        console.warn("API de idiomas indisponível; a usar catálogo local:", apiError);
        const response = await fetch(DATA_PATH + "languages.json");
        if (!response.ok) throw new Error("Não foi possível carregar o catálogo.");
        languageData = await response.json();
      }
      languages = Array.isArray(languageData) ? languageData : (languageData.languages || []);
      try {
        const response = await fetch(DATA_PATH + "dictionary.json");
        if (response.ok) {
          const payload = await response.json();
          dictionaryData = Array.isArray(payload) ? payload : (payload.entries || []);
        }
      } catch (_) {}
      dictionary = Array.isArray(dictionaryData) ? dictionaryData : [];
      fillSelect("source-language", "pt");
      fillSelect("target-language", "kimbundu");
      fillSelect("proposal-source-language", "pt");
      fillSelect("proposal-target-language", "kimbundu");
      renderCatalog();
    } catch (error) {
      console.error("Falha ao carregar a base linguística:", error);
      const list = $("language-list");
      if (list) list.textContent = "Não foi possível carregar os idiomas. Verifica a ligação e tenta novamente.";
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
  bindAccount();
  bindThemeControl();
  bindCookieNotice();
  loadDatabase();
  setPage(window.location.hash.slice(1) || "traduzir");
})();