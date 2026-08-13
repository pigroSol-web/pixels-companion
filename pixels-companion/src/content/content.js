// content.js
// Injecte le panneau flottant dans la page play.pixels.xyz : rail d'icônes à gauche,
// panneau plein hauteur, fermeture au clic en dehors. Chaque section est un emplacement,
// prêt à accueillir une vraie fonctionnalité. Ce script ne lit ni ne modifie rien dans le
// jeu : il ajoute seulement une UI par-dessus.

(function () {
  try {
    const HOST_ID = "pga-perso-host";
    if (document.getElementById(HOST_ID)) return;

    function svgIcon(inner) {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
    }

    const ICONS = {
      home: svgIcon('<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10v9h5v-5h2v5h5v-9"/>'),
      tasks: svgIcon('<path d="M8 6h10M8 12h10M8 18h10"/><path d="M4 6l1.2 1.2L7.5 5"/><path d="M4 12l1.2 1.2 2.3-2.2"/><path d="M4 18l1.2 1.2 2.3-2.2"/>'),
      timer: svgIcon('<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2"/><path d="M9.5 3h5"/>'),
      storage: svgIcon('<path d="M4 8l8-4 8 4-8 4-8-4Z"/><path d="M4 8v8l8 4 8-4V8"/><path d="M12 12v8"/>'),
      note: svgIcon('<path d="M6 3h9l3 3v15H6Z"/><path d="M15 3v3h3"/><path d="M9 11h6M9 15h6"/>'),
      contract: svgIcon('<path d="M6 3h9l3 3v15H6Z"/><path d="M15 3v3h3"/><circle cx="9.5" cy="15.5" r="2"/>'),
      market: svgIcon('<path d="M6 8h12l-1 12H7Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
      search: svgIcon('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>'),
    };

    const SECTIONS = [
      { id: "home", label: "Accueil", key: "x" },
      { id: "tasks", label: "Tâches", key: "c" },
      { id: "timer", label: "Timers", key: "v" },
      { id: "storage", label: "Stockage", key: "b" },
      { id: "note", label: "Notes", key: "n" },
      { id: "contract", label: "Contrats", key: "m" },
      { id: "market", label: "Marché", key: "," },
      { id: "search", label: "Recherche", key: "r" },
    ];

    const EMPTY_MESSAGE = {
      search:
        "🔍 Pour construire cette section, il faut : 1) une capture des filtres du formulaire sur pixelore.wiki, 2) la requête réseau (DevTools) déclenchée par une recherche.",
    };

    // CSS injecté en <style> inline dans le shadow root : pas de requête réseau séparée,
    // pas de dépendance à web_accessible_resources, une source d'erreur en moins.
    const PANEL_CSS = `
:host { all: initial; display: block; }
.pga-wrapper { font-family: ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif; color: #f2ead8; }
.pga-wrapper * { box-sizing: border-box; }

.pga-pixel-icon { --p: 3px; width: calc(var(--p) * 5); height: calc(var(--p) * 5); position: relative; flex-shrink: 0; display: inline-block; }
.pga-pixel-icon::before {
  content: ""; position: absolute; top: 0; left: 0; width: var(--p); height: var(--p);
  box-shadow:
    calc(var(--p) * 2) 0 0 #8bc34a,
    calc(var(--p) * 1) var(--p) 0 #8bc34a,
    calc(var(--p) * 2) var(--p) 0 #8bc34a,
    calc(var(--p) * 3) var(--p) 0 #8bc34a,
    calc(var(--p) * 2) calc(var(--p) * 2) 0 #6b9e3a,
    calc(var(--p) * 2) calc(var(--p) * 3) 0 #6b9e3a,
    calc(var(--p) * 2) calc(var(--p) * 4) 0 #e3a94b;
}

.pga-tab {
  position: fixed; top: 50%; right: 0; transform: translateY(-50%); z-index: 2147483000;
  display: flex; align-items: center; padding: 14px 9px;
  background: #211d17; border: 1px solid #453d2c; border-right: none; border-radius: 10px 0 0 10px;
  cursor: pointer; box-shadow: -2px 2px 8px rgba(0, 0, 0, 0.35);
}
.pga-tab:hover { background: #2c2618; }
.pga-tab:focus-visible { outline: 2px solid #e3a94b; outline-offset: 2px; }
.pga-wrapper.panel-open .pga-tab { display: none; }

.pga-panel {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 2147483000; width: 360px;
  display: flex; flex-direction: row;
  background: #211d17; border-left: 1px solid #453d2c; box-shadow: -4px 0 16px rgba(0, 0, 0, 0.4);
  transform: translateX(100%); opacity: 0; pointer-events: none;
  transition: transform 0.18s ease, opacity 0.18s ease;
}
.pga-panel.is-open { transform: translateX(0); opacity: 1; pointer-events: auto; }
@media (prefers-reduced-motion: reduce) { .pga-panel { transition: none; } }

.pga-rail {
  width: 52px; flex-shrink: 0; display: flex; flex-direction: column; align-items: center;
  gap: 6px; padding: 14px 0; background: #1a1712; border-right: 1px solid #453d2c; overflow-y: auto;
}
.pga-rail-logo { margin-bottom: 8px; }
.pga-rail-btn {
  width: 36px; height: 36px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
  background: none; border: 1px solid transparent; border-radius: 8px; color: #b7a98a; cursor: pointer; padding: 0;
}
.pga-rail-btn svg { width: 18px; height: 18px; }
.pga-rail-btn:hover { color: #f2ead8; background: #2c2618; }
.pga-rail-btn.is-active { color: #211d17; background: #8bc34a; }
.pga-rail-btn:focus-visible { outline: 2px solid #e3a94b; outline-offset: 2px; }

.pga-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.pga-header { display: flex; align-items: center; gap: 10px; padding: 16px 14px; border-bottom: 1px solid #453d2c; flex-shrink: 0; }
.pga-header-title {
  flex: 1; margin: 0; font-family: ui-monospace, "Cascadia Code", "Segoe UI Mono", Consolas, monospace;
  font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #e3a94b;
}
.pga-close { background: none; border: none; color: #b7a98a; cursor: pointer; font-size: 14px; line-height: 1; padding: 4px; }
.pga-close:hover { color: #f2ead8; }
.pga-close:focus-visible { outline: 2px solid #e3a94b; outline-offset: 2px; }

.pga-content { flex: 1; padding: 14px; overflow-y: auto; }
.pga-empty { margin: 0; font-size: 13px; line-height: 1.6; color: #b7a98a; }
`;

    // --- DOM dans un Shadow Root fermé (isolation totale vis-à-vis du jeu) ---
    const host = document.createElement("div");
    host.id = HOST_ID;
    document.documentElement.appendChild(host);

    const shadow = host.attachShadow({ mode: "closed" });

    const styleTag = document.createElement("style");
    styleTag.textContent = PANEL_CSS;
    shadow.appendChild(styleTag);

    const railButtonsHtml = SECTIONS.map((s) => {
      const shortcut = s.key.toUpperCase();
      return `
        <button type="button" class="pga-rail-btn" data-tab="${s.id}" title="${s.label} (Alt+${shortcut})" aria-label="${s.label}">
          ${ICONS[s.id]}
        </button>`;
    }).join("");

    const tabPanelsHtml = SECTIONS.map((s) => {
      const msg = EMPTY_MESSAGE[s.id] || `🌱 ${s.label} — à construire lors d'une prochaine session.`;
      return `
        <div class="pga-tab-panel" data-panel="${s.id}" hidden>
          <p class="pga-empty">${msg}</p>
        </div>`;
    }).join("");

    const wrapper = document.createElement("div");
    wrapper.className = "pga-wrapper";
    wrapper.innerHTML = `
      <button class="pga-tab" type="button" aria-label="Ouvrir Pixels Companion">
        <span class="pga-pixel-icon" aria-hidden="true"></span>
      </button>
      <section class="pga-panel" aria-hidden="true">
        <nav class="pga-rail" aria-label="Sections">
          <span class="pga-pixel-icon pga-rail-logo" aria-hidden="true"></span>
          ${railButtonsHtml}
        </nav>
        <div class="pga-main">
          <header class="pga-header">
            <h1 class="pga-header-title"></h1>
            <button class="pga-close" type="button" aria-label="Fermer le panneau">✕</button>
          </header>
          <div class="pga-content">
            ${tabPanelsHtml}
          </div>
        </div>
      </section>
    `;
    shadow.appendChild(wrapper);

    const tabButton = shadow.querySelector(".pga-tab");
    const panel = shadow.querySelector(".pga-panel");
    const closeButton = shadow.querySelector(".pga-close");
    const railButtons = shadow.querySelectorAll(".pga-rail-btn");
    const tabPanels = shadow.querySelectorAll(".pga-tab-panel");
    const headerTitle = shadow.querySelector(".pga-header-title");

    const LABELS = Object.fromEntries(SECTIONS.map((s) => [s.id, s.label]));

    function setOpen(open) {
      panel.classList.toggle("is-open", open);
      panel.setAttribute("aria-hidden", String(!open));
      wrapper.classList.toggle("panel-open", open);
      chrome.storage.local.set({ panelOpen: open });
    }

    function selectTab(id) {
      railButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.tab === id));
      tabPanels.forEach((p) => {
        p.hidden = p.dataset.panel !== id;
      });
      headerTitle.textContent = LABELS[id] || "";
      chrome.storage.local.set({ activeTab: id });
    }

    tabButton.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!panel.classList.contains("is-open"));
    });
    closeButton.addEventListener("click", () => setOpen(false));
    railButtons.forEach((b) => b.addEventListener("click", () => selectTab(b.dataset.tab)));

    // --- Fermeture au clic en dehors du panneau ---
    // On utilise le retargeting d'événements (e.target devient `host` pour tout clic
    // originaire du shadow root, fermé ou non) plutôt que composedPath(), qui ne remonte
    // pas les nœuds internes d'un shadow root fermé jusqu'à un écouteur extérieur.
    document.addEventListener("click", (e) => {
      if (!panel.classList.contains("is-open")) return;
      if (!host.contains(e.target)) {
        setOpen(false);
      }
    });

    // --- Raccourcis clavier façon PGA : Alt + lettre ---
    document.addEventListener("keydown", (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const match = SECTIONS.find((s) => s.key === e.key.toLowerCase());
      if (match) {
        e.preventDefault();
        setOpen(true);
        selectTab(match.id);
      }
    });

    // --- Message venant du background (clic sur l'icône de la barre d'outils) ---
    chrome.runtime.onMessage.addListener((message) => {
      if (message && message.type === "PGA_TOGGLE_PANEL") {
        setOpen(!panel.classList.contains("is-open"));
      }
    });

    // --- Restauration de l'état sauvegardé ---
    chrome.storage.local.get(["panelOpen", "activeTab"]).then((res) => {
      selectTab(res.activeTab || "home");
      if (res.panelOpen) setOpen(true);
    });

    console.info("[Pixels Companion] Panneau injecté avec succès.");
  } catch (err) {
    console.error("[Pixels Companion] Erreur d'initialisation :", err);
  }
})();
