// Préchargement des fenêtres YouTube / Twitch de l'appli PC (avant les scripts des pages).
//  - twitch.tv   : injecte le bloqueur de pubs Twitch (Purple AdBlock, voir twitch/LISEZMOI.txt)
//  - youtube.com : règle chaque vidéo sur la meilleure qualité adaptée à l'écran (1080p, 4K…),
//                  le mode « Auto » de YouTube restant souvent bloqué en 720p dans une fenêtre.
const { ipcRenderer, contextBridge } = require('electron');
const hote = location.hostname;

if (/(^|\.)twitch\.tv$/.test(hote)) {
  const code = ipcRenderer.sendSync('menutv:pub-twitch');
  if (code) {
    contextBridge.executeInMainWorld({
      func: (c) => { try { (0, eval)(c); } catch (e) { console.error('[Menu TV] bloqueur Twitch :', e); } },
      args: [code],
    });
  }
}

if (/^(www|m)\.youtube\.com$/.test(hote) && window.top === window) {
  contextBridge.executeInMainWorld({
    func: () => {
      const H = { hd2160: 2160, hd1440: 1440, hd1080: 1080, hd720: 720, large: 480, medium: 360, small: 240, tiny: 144 };
      // hauteur réelle de l'écran (au moins 1080p)
      const cible = Math.max(1080, Math.round(screen.height * (window.devicePixelRatio || 1)));
      let regle = '';
      setInterval(() => {
        const p = document.getElementById('movie_player');
        if (!p || typeof p.getAvailableQualityLevels !== 'function') return;
        const id = (p.getVideoData && p.getVideoData().video_id) || '';
        if (!id || id === regle) return;                       // une fois par vidéo : on laisse le choix manuel ensuite
        const niveaux = p.getAvailableQualityLevels().filter((q) => H[q]);
        if (!niveaux.length) return;
        const meilleur = niveaux.find((q) => H[q] <= cible) || niveaux[niveaux.length - 1];
        p.setPlaybackQualityRange(meilleur, meilleur);
        regle = id;
      }, 1500);
    },
  });
}
