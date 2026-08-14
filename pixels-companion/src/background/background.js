// background.js
// Background service worker : relai clic icône + récupération des stats joueur (avec token automatiquement récupéré depuis un onglet pixelore.wiki)

chrome.action.onClicked.addListener((tab) => {
  if (!tab.id) return;
  chrome.tabs.sendMessage(tab.id, { type: "PGA_TOGGLE_PANEL" }).catch(() => {
    console.info("[Pixels Companion] Impossible de joindre l'onglet. Recharge la page play.pixels.xyz.");
  });
});

chrome.runtime.onInstalled.addListener(async () => {
  try {
    const current = await chrome.storage.local.get(["panelOpen", "activeTab", "playerUsername"]);
    const defaults = {};
    if (current.panelOpen === undefined) defaults.panelOpen = false;
    if (current.activeTab === undefined) defaults.activeTab = "home";
    if (current.playerUsername === undefined) defaults.playerUsername = "pigroSol";
    if (Object.keys(defaults).length) await chrome.storage.local.set(defaults);
  } catch (err) {
    console.warn("[Pixels Companion] onInstalled error:", err);
  }
});

// Util: demander à un onglet pixelore.wiki de récupérer un token via injection de page script.
// Renvoie Promise<string|null>
async function requestTokenFromAnyWikiTab(timeoutMs = 8000) {
  return new Promise((resolve) => {
    try {
      chrome.tabs.query({ url: "https://pixelore.wiki/*" }, (tabs) => {
        if (chrome.runtime.lastError) {
          console.warn("[Pixels Companion] tabs.query error:", chrome.runtime.lastError);
          resolve(null);
          return;
        }
        if (!tabs || tabs.length === 0) {
          resolve(null);
          return;
        }

        let settled = false;
        const tab = tabs[0]; // on prend le premier tab disponible

        // Ecouteur pour le message renvoyé par le content script (token)
        function onMessageListener(msg, sender) {
          if (!msg || msg.type !== "TOKEN_FROM_PAGE") return;
          if (sender && sender.tab && sender.tab.id === tab.id) {
            if (!settled) {
              settled = true;
              chrome.runtime.onMessage.removeListener(onMessageListener);
              resolve(msg.token || null);
            }
          }
        }
        chrome.runtime.onMessage.addListener(onMessageListener);

        // On demande au content script du tab d'obtenir le token (il répondra via onMessage)
        chrome.tabs.sendMessage(tab.id, { type: "REQUEST_TOKEN_FROM_PAGE" }, (resp) => {
          // Le callback peut être appelé immédiatement si le content script répond synchrone.
          // On ignore la réponse ici : le content script utilisera chrome.runtime.sendMessage pour renvoyer le token.
          if (chrome.runtime.lastError) {
            // pas de content script sur la page, ou erreur d'exécution
            chrome.runtime.onMessage.removeListener(onMessageListener);
            settled = true;
            resolve(null);
          }
        });

        // timeout de sécurité
        setTimeout(() => {
          if (!settled) {
            settled = true;
            chrome.runtime.onMessage.removeListener(onMessageListener);
            resolve(null);
          }
        }, timeoutMs);
      });
    } catch (err) {
      console.error("[Pixels Companion] requestTokenFromAnyWikiTab unexpected error:", err);
      resolve(null);
    }
  });
}

// Single listener for FETCH_PLAYER_STATS
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "FETCH_PLAYER_STATS") return;

  (async () => {
    try {
      // If caller provided a raw URL to fetch HTML (legacy), handle it
      if (message.url) {
        try {
          const res = await fetch(message.url, { credentials: "include", mode: "cors", headers: { "Accept": "text/html" } });
          if (!res.ok) {
            const body = await res.text().catch(() => "<no body>");
            sendResponse({ ok: false, error: `HTTP ${res.status} ${res.statusText}`, body });
            return;
          }
          const html = await res.text();
          sendResponse({ ok: true, html });
          return;
        } catch (err) {
          sendResponse({ ok: false, error: String(err) });
          return;
        }
      }

      // Otherwise: fetch API JSON for username (with token handling + cache)
      const username = message.username || "pigroSol";
      const cacheKey = `playerCache_${username}`;
      const TTL = (message.ttlMs && typeof message.ttlMs === "number") ? message.ttlMs : 5 * 60 * 1000;

      // Try cache
      let cached = null;
      try {
        const g = await chrome.storage.local.get([cacheKey]);
        cached = g && g[cacheKey];
      } catch (err) {
        cached = null;
      }
      const now = Date.now();
      if (cached && cached.ts && (now - cached.ts) < TTL) {
        sendResponse({ ok: true, cached: true, data: cached.data });
        return;
      }

      const apiUrl = `https://api.pixelore.wiki/api/playerEndpoint?detail=5&quests=true&username=${encodeURIComponent(username)}`;

      // Get stored token if present
      let storedToken = null;
      try {
        const tokenRes = await chrome.storage.local.get(["playerApiToken"]);
        storedToken = tokenRes && tokenRes.playerApiToken ? tokenRes.playerApiToken : null;
      } catch (err) {
        storedToken = null;
      }

      // Helper to perform the API fetch with given token (or null)
      async function doApiFetch(token) {
        const headers = { "Accept": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        try {
          const res = await fetch(apiUrl, { credentials: "include", mode: "cors", headers });
          if (!res.ok) {
            const body = await res.text().catch(() => "<no body>");
            return { ok: false, status: res.status, statusText: res.statusText, body };
          }
          const json = await res.json();
          return { ok: true, data: json };
        } catch (err) {
          return { ok: false, error: String(err) };
        }
      }

      // 1) Try with stored token first
      if (storedToken) {
        const result = await doApiFetch(storedToken);
        if (result.ok) {
          // cache and return
          const payload = { ts: Date.now(), data: result.data };
          try { const toStore = {}; toStore[cacheKey] = payload; await chrome.storage.local.set(toStore); } catch (_) {}
          sendResponse({ ok: true, cached: false, data: result.data });
          return;
        } else {
          // if 401/403/ missing token, we'll try to get a fresh token
          if (result.status === 401 || result.status === 403 || (result.body && /token/i.test(result.body))) {
            // continue to token refresh flow
          } else {
            sendResponse({ ok: false, error: result.error || `HTTP ${result.status} ${result.statusText}`, body: result.body });
            return;
          }
        }
      }

      // 2) Try to request token from an open pixelore.wiki tab (page-context fetch)
      const pageToken = await requestTokenFromAnyWikiTab();
      if (pageToken) {
        // Optionally cache the token in storage for short-term use
        try { await chrome.storage.local.set({ playerApiToken: pageToken }); } catch (_) {}
        const result2 = await doApiFetch(pageToken);
        if (result2.ok) {
          const payload = { ts: Date.now(), data: result2.data };
          try { const toStore = {}; toStore[cacheKey] = payload; await chrome.storage.local.set(toStore); } catch (_) {}
          sendResponse({ ok: true, cached: false, data: result2.data });
          return;
        } else {
          sendResponse({ ok: false, error: result2.error || `HTTP ${result2.status} ${result2.statusText}`, body: result2.body });
          return;
        }
      }

      // 3) No token available (no stored token and no wiki tab to ask) => instruct user
      sendResponse({ ok: false, error: "No token available. Open https://pixelore.wiki and refresh it (you must be able to fetch get-auth-token there), or paste a token in extension options." });
      return;
    } catch (err) {
      sendResponse({ ok: false, error: String(err) });
      return;
    }
  })();

  return true;
});