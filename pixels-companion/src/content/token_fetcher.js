// token_fetcher.js
// Doit être exécuté sur https://pixelore.wiki/*
// Lorsque le background envoie { type: "REQUEST_TOKEN_FROM_PAGE" }, on injecte une page-script
// qui appelle fetch('/auth/get-auth-token') depuis l'origine https://pixelore.wiki. Le résultat
// est renvoyé via window.postMessage puis forwardé au background.

(function () {
  // only operate when run as a content script
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== "REQUEST_TOKEN_FROM_PAGE") return;

    // Create a script tag to run in page context
    const script = document.createElement("script");
    script.type = "text/javascript";
    script.textContent = `
      (async function() {
        try {
          const res = await fetch('/auth/get-auth-token', { credentials: 'include' });
          if (!res.ok) {
            window.postMessage({ source: 'pixels-companion-token', ok: false, error: 'HTTP ' + res.status }, location.origin);
            return;
          }
          const json = await res.json();
          window.postMessage({ source: 'pixels-companion-token', ok: true, token: json.token }, location.origin);
        } catch (err) {
          window.postMessage({ source: 'pixels-companion-token', ok: false, error: String(err) }, location.origin);
        }
      })();
    `;
    // set a small attribute to identify the injected script (optional)
    script.setAttribute('data-pixels-companion', 'token-fetcher');
    (document.head || document.documentElement).appendChild(script);
    // remove it quickly
    script.parentNode.removeChild(script);

    // listener for the response from page script
    function onWindowMessage(e) {
      // ensure the message comes from the page's origin
      if (!e || !e.data || e.data.source !== 'pixels-companion-token') return;
      // forward to background via chrome.runtime.sendMessage
      chrome.runtime.sendMessage({ type: 'TOKEN_FROM_PAGE', token: e.data.token, ok: e.data.ok, error: e.data.error });
      window.removeEventListener('message', onWindowMessage);
      // sendResponse is not used (we respond via runtime message)
    }
    window.addEventListener('message', onWindowMessage, { once: true });

    // immediate return (we respond asynchronously via runtime message)
  });
})();