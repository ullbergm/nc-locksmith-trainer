/* Select the profile before Store captures the storage key. The original
   profile always uses the pre-profile keys. An open tab keeps its own
   namespace even if another tab switches players. */
const Players = (() => {
  const directory = EXAM_CONFIG.storageKey + ':players';
  const primary = 'main';
  function read() {
    const profiles = { main: 'Player 1' };
    let active = primary;
    try {
      const data = JSON.parse(localStorage.getItem(directory));
      for (const [key, label] of Object.entries(data?.profiles || {})) {
        if (/^(main|p[0-9]+)$/.test(key) && typeof label === 'string' && label.trim()) profiles[key] = label.slice(0,30);
      }
      if (typeof data?.active === 'string' && Object.hasOwn(profiles,data.active)) active = data.active;
    } catch { /* The default profile also works without local storage. */ }
    return { profiles, active };
  }
  const { active } = read();
  if (active !== primary) {
    EXAM_CONFIG.storageKey += ':' + active;
    EXAM_CONFIG.sessionKey += ':' + active;
    EXAM_CONFIG.exportPrefix += '-' + active;
  }
  const name = () => read().profiles[active] || 'Player';
  function choose(id, label) {
    const { profiles } = read();
    if (label !== undefined) {
      label = label.trim().slice(0,30);
      if (!label || Object.entries(profiles).some(([k,v]) => k !== id && label.toLowerCase() === v.toLowerCase())) {
        throw new Error('Enter a unique player name.');
      }
      if (!id) {
        id = 'p' + Date.now();
        while (Object.hasOwn(profiles,id)) id += '1';
      }
      profiles[id] = label;
    }
    if (!Object.hasOwn(profiles,id)) return;
    localStorage.setItem(directory,JSON.stringify({ active:id, profiles }));
    if (id !== active) location.reload();
  }
  return { active, name, read, choose };
})();
