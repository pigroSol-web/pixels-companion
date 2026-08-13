// background.js
// Rôle : relayer le clic sur l'icône de la barre d'outils vers le content script
// (qui gère l'affichage réel du panneau), et initialiser le storage au premier lancement.

chrome.action.onClicked.addListener((tab) => {
  if (!tab.id) return;
  chrome.tabs.sendMessage(tab.id, { type: "PGA_TOGGLE_PANEL" }).catch(() => {
    // Le content script n'est pas encore chargé sur cet onglet
    // (ex : extension installée/rechargée avant que l'onglet Pixels ne soit ouvert/rafraîchi).
    console.info(
      "[Pixels Companion] Impossible de joindre l'onglet. Recharge la page play.pixels.xyz."
    );
  });
});

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.local.get(["panelOpen", "activeTab"]);
  const defaults = {};
  if (current.panelOpen === undefined) defaults.panelOpen = false;
  if (current.activeTab === undefined) defaults.activeTab = "home";
  if (Object.keys(defaults).length) {
    await chrome.storage.local.set(defaults);
  }
});
