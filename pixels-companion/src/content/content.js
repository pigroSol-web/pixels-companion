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

    // ----- utilitaires pour récupérer et parser les stats joueur -----
    function escapeHtml(s) {
      if (s === null || s === undefined) return '';
      return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    function formatSkillsFromLevels(levelsObj) {
      if (!levelsObj || typeof levelsObj !== 'object') return null;
      const entries = Object.entries(levelsObj)
        .filter(([k]) => !['total', 'overall'].includes(k)) // exclut total/overall
        .map(([k, v]) => {
          const name = k;
          const level = (v && typeof v.level === 'number') ? v.level : (v && v.level ? v.level : 'N/D');
          return { name, level };
        });
      return entries;
    }

    function pickReputation(player) {
      if (!player || typeof player !== 'object') return null;
      // recherches sur plusieurs clés possibles
      const candKeys = ['reputation', 'rep', 'reputationScore', 'reputation_score', 'score'];
      for (const k of candKeys) {
        if (k in player && player[k] !== undefined && player[k] !== null) return String(player[k]);
      }
      // recherche sommaire pour une clé contenant 'rep'
      for (const key of Object.keys(player || {})) {
        if (/rep/i.test(key) && player[key] !== undefined && player[key] !== null) return String(player[key]);
      }
      return null;
    }

	// Calcul approximatif de la reputation (inspiré de PlayerCard.jsx)
	function computeReputationFromPlayer(player) {
	  if (!player) return { reputation: 'N/D', breakdown: '' };

	  const memberships = player.memberships || {};
	  const quests = player.quests || [];
	  const petCount = (player.pets && player.pets.length) || 0;

	  let discordRep = memberships["Discord"] ? 100 : 0;
	  let phoneRep = memberships["phone"] ? 50 : 0;
	  let emailRep = memberships["email"] ? 5 : 0;
	  let twitterRep = memberships["Twitter"] ? 50 : 0;

	  const hasVip = !!(memberships["vip"] || memberships["nftLand-pixels"]);
	  const vipTier = (memberships["vip"] && memberships["vip"].count) || 0;
	  let vipRep = hasVip ? 1500 : 0;
	  if (vipTier === 2) vipRep += 500;
	  else if (vipTier === 3) vipRep += 1500;
	  else if (vipTier === 4) vipRep += 3000;

	  const loRep = memberships["nftLand-pixels"] ? Math.min(5000 + ((memberships["nftLand-pixels"].count || 1) - 1) * 500, 30000) : 0;
	  const petRep = petCount > 0 ? Math.min(15 * petCount + 15, 105) : 0;

	  // Guild membership detection (simple)
	  let guildRep = 0;
	  for (const key of Object.keys(memberships)) {
		if (key.startsWith("guild-member") || key.startsWith("guild-")) {
		  guildRep = 30;
		  break;
		}
	  }

	  // Account age contribution: createdAt is in ms in the API sample
	  const createdAt = player.createdAt || player.createdAtMillis || null;
	  let accountAgeRep = 0;
	  if (createdAt) {
		const days = Math.max(1, Math.floor((Date.now() - Number(createdAt)) / (1000 * 60 * 60 * 24)));
		accountAgeRep = Math.log10(days * 0.2) * 40; // same formula as PlayerCard.jsx
	  }

	  // Quest-based reputation: best-effort, count completed quests with completions>0
	  let questPoints = 0;
	  const completedQuestsCount = Array.isArray(quests)
		? quests.filter(q => q.isCompleted === true || (q.completions && q.completions >= 1)).length
		: 0;
	  // we don't have the detailed mapping of quest -> points, so add a small bonus per completed quest
	  questPoints = completedQuestsCount * 5; // small heuristic

	  let reputationTotal = discordRep + phoneRep + emailRep + twitterRep + vipRep + loRep + guildRep + petRep + accountAgeRep + questPoints;
	  const breakdownLines = [
		discordRep ? `Discord: ${discordRep}` : null,
		phoneRep ? `Phone: ${phoneRep}` : null,
		emailRep ? `Email: ${emailRep}` : null,
		twitterRep ? `Twitter: ${twitterRep}` : null,
		vipRep ? `VIP: ${Math.round(vipRep)}` : null,
		loRep ? `NFT Land: ${Math.round(loRep)}` : null,
		guildRep ? `Guild member: ${guildRep}` : null,
		petRep ? `Pet owner: ${petRep}` : null,
		`Account age contribution: ${accountAgeRep.toFixed(2)}`,
		`Completed Quests (count heuristic): ${completedQuestsCount} (+${questPoints})`,
	  ].filter(Boolean);

	  return {
		reputation: reputationTotal.toFixed(2),
		breakdown: `<strong>Reputation Breakdown (ESTIMATE)</strong><br/>${breakdownLines.join("<br/>")}`,
	  };
	}

    // ----- chargement et affichage de l'onglet Accueil -----
	function loadHome(panelElement) {
	  const contentEl = panelElement;
	  contentEl.innerHTML = '<p class="pga-empty">Chargement des statistiques joueur…</p>';

	  // lit le joueur configuré (ou pigroSol par défaut)
	  chrome.storage.local.get(['playerUsername'], (res) => {
		// res peut être undefined si erreur ; protège-toi
		try {
		  const username = (res && res.playerUsername) ? res.playerUsername : 'pigroSol';
		  chrome.runtime.sendMessage({ type: 'FETCH_PLAYER_STATS', username }, (resp) => {
			if (!resp) {
			  contentEl.innerHTML = '<p class="pga-empty">Erreur : pas de réponse du background.</p>';
			  return;
			}
			if (!resp.ok) {
			  // Affiche l'erreur et le corps potentiellement fourni pour debugging
			  const bodyNote = resp.body ? ` — ${escapeHtml(String(resp.body))}` : '';
			  contentEl.innerHTML = `<p class="pga-empty">Erreur lors du fetch : ${escapeHtml(resp.error || 'inconnue')}${bodyNote}</p>`;
			  return;
			}
			try {
			  const json = resp.data;
			  const player = (json && json.player) ? json.player : null;

			  // Reputation : priorité au champ explicite, sinon calcul approximatif
			  let reputation = pickReputation(player);
			  let computedReputation = null;
			  if (!reputation) {
				// computeReputationFromPlayer doit exister dans le fichier (voir snippet fourni précédemment)
				if (typeof computeReputationFromPlayer === 'function') {
				  computedReputation = computeReputationFromPlayer(player);
				  reputation = computedReputation.reputation || 'N/D';
				} else {
				  reputation = 'N/D';
				}
			  }

			  // Completed Quests : compter les quests isCompleted true OR completions >= 1
			  let completedQuests = 'N/D';
			  if (player && Array.isArray(player.quests)) {
				const count = player.quests.filter(q => (q.isCompleted === true) || (q.completions && q.completions >= 1)).length;
				completedQuests = String(count);
			  }

			  // Skills : utiliser player.levels, exclure 'total' et 'overall'
			  const skillsArr = formatSkillsFromLevels(player && player.levels);
			  const skillsHtml = (skillsArr && skillsArr.length)
				? '<ul>' + skillsArr.map(s => `<li><strong>${escapeHtml(s.name)}</strong>: ${escapeHtml(String(s.level))}</li>`).join('') + '</ul>'
				: 'N/D';

			  // note si la réponse provenait du cache
			  const cacheNote = resp.cached ? '<p class="pga-empty">Données issues du cache.</p>' : '';

			  // breakdown HTML (si calculé)
			  const breakdownHtml = (computedReputation && computedReputation.breakdown) ? computedReputation.breakdown : '';

			  const html = `
				<div class="pga-home-stats">
				  <dl>
					<dt><strong>Reputation</strong></dt>
					<dd>${escapeHtml(String(reputation))}</dd>

					<dt><strong>Completed Quests</strong></dt>
					<dd>${escapeHtml(completedQuests)}</dd>

					<dt><strong>Skills</strong></dt>
					<dd>${skillsHtml}</dd>
				  </dl>

				  ${breakdownHtml ? `<details class="pga-rep-details" style="margin-top:10px;color:var(--text-color)"><summary style="cursor:pointer;margin-bottom:6px">Voir le détail de la réputation (estimation)</summary><div class="pga-rep-breakdown">${breakdownHtml}</div></details>` : ''}
				  ${cacheNote}
				</div>
			  `;
			  contentEl.innerHTML = html;
			} catch (e) {
			  contentEl.innerHTML = `<p class="pga-empty">Erreur lors du parsing des données : ${escapeHtml(String(e))}</p>`;
			}
		  });
		} catch (err) {
		  contentEl.innerHTML = `<p class="pga-empty">Erreur storage interne : ${escapeHtml(String(err))}</p>`;
		}
	  });
	}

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

      // Si on active la tab 'home', charge les stats
      if (id === 'home') {
        const homePanel = shadow.querySelector('.pga-tab-panel[data-panel="home"]');
        if (homePanel) loadHome(homePanel);
      }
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
    chrome.storage.local.get(["panelOpen", "activeTab"], (res) => {
      // res peut être undefined si erreur ; protège-toi
      try {
        selectTab((res && res.activeTab) ? res.activeTab : "home");
        if (res && res.panelOpen) setOpen(true);
      } catch (err) {
        console.warn('[Pixels Companion] Erreur lors de la restauration de l\'état :', err);
      }
    });

    console.info("[Pixels Companion] Panneau injecté avec succès.");
  } catch (err) {
    console.error("[Pixels Companion] Erreur d'initialisation :", err);
  }
})();