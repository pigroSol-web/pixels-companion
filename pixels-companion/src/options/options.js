// options.js — lecture / écriture playerUsername et playerApiToken
(function () {
  const usernameEl = document.getElementById('username');
  const tokenEl = document.getElementById('token');
  const saveBtn = document.getElementById('save');
  const clearBtn = document.getElementById('clear');
  const statusEl = document.getElementById('status');

  function setStatus(msg, isError) {
    statusEl.textContent = msg || '';
    statusEl.className = isError ? 'status danger' : 'status';
  }

  // Charge les valeurs depuis chrome.storage.local
  function load() {
    try {
      chrome.storage.local.get(['playerUsername', 'playerApiToken'], (res) => {
        if (chrome.runtime.lastError) {
          setStatus('Erreur lecture storage: ' + chrome.runtime.lastError.message, true);
          return;
        }
        usernameEl.value = (res && res.playerUsername) ? res.playerUsername : '';
        tokenEl.value = (res && res.playerApiToken) ? res.playerApiToken : '';
        setStatus('Valeurs chargées.');
      });
    } catch (err) {
      setStatus('Erreur inattendue: ' + String(err), true);
    }
  }

  // Sauvegarde
  function save() {
    const username = usernameEl.value.trim() || 'pigroSol';
    let token = tokenEl.value.trim();

    // tolérance : si l'utilisateur colle "Bearer XXX", on enlève le préfixe
    if (/^Bearer\s+/i.test(token)) {
      token = token.replace(/^Bearer\s+/i, '');
    }

    chrome.storage.local.set({ playerUsername: username, playerApiToken: token }, () => {
      if (chrome.runtime.lastError) {
        setStatus('Erreur sauvegarde: ' + chrome.runtime.lastError.message, true);
        return;
      }
      setStatus('Enregistré — utilisateur: ' + username);
    });
  }

  // Efface les données
  function clearAll() {
    chrome.storage.local.remove(['playerUsername', 'playerApiToken'], () => {
      if (chrome.runtime.lastError) {
        setStatus('Erreur suppression: ' + chrome.runtime.lastError.message, true);
        return;
      }
      usernameEl.value = '';
      tokenEl.value = '';
      setStatus('Données effacées.');
    });
  }

  saveBtn.addEventListener('click', (e) => {
    e.preventDefault();
    save();
  });

  clearBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (!confirm('Effacer playerUsername et playerApiToken de ce navigateur ?')) return;
    clearAll();
  });

  // Chargement initial
  load();
})();