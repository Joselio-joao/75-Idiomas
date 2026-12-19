/* Registo PWA: instalação e cache offline da estrutura pública. */
if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .catch((error) => console.warn("Não foi possível activar o modo offline:", error));
  }, { once: true });
}
