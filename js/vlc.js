/* ---------- lire avec VLC ---------- */
/*
 * Certains films (souvent .mkv en Dolby Digital AC3 / E-AC3 ou DTS) n'ont pas de son dans le
 * lecteur intégré : ni Chrome (appli PC) ni le WebView du Fire Stick ne décodent ces sons.
 * VLC les lit tous. Ce qui se passe selon l'appareil :
 *   - appli Fire TV : VLC (Appstore) s'ouvre sur le film, à la bonne position ; en revenant,
 *                     la position est retenue pour la reprise (MainActivity.java → vlcFini)
 *   - appli PC      : vlc.exe s'ouvre (electron/main.js, route /__vlc) ; sinon page de téléchargement
 *   - navigateur    : l'adresse du film est copiée, à coller dans VLC
 * Le film muet est repéré tout seul : après quelques secondes de lecture, aucun son décodé.
 */
let vlcId=null;                 // film envoyé à VLC (Fire TV : sa position revient à la fermeture)
const vlcPropose=new Set();     // une seule proposition par film et par session

function vlcPosition(c){return estVod(c)?Math.floor(vid.currentTime||positions[c.id]||0):0;}
async function lireVlc(){
  const id=queue[qi],c=db.channels[id];
  if(!c||c.url.startsWith('demo:')){toast('Pas de vidéo à envoyer à VLC en mode démo');return;}
  const pos=vlcPosition(c);
  if(estVod(c)&&pos>=30){positions[id]=pos;savePos();}
  if(window.MenuTVAndroid){                                   // Fire TV
    if(!MenuTVAndroid.lireVlc){toast('Mets à jour l’appli Menu TV du Fire Stick pour utiliser VLC');return;}
    const r=MenuTVAndroid.lireVlc(c.url,c.name,pos*1000);
    if(r==='store')toast('Installe VLC (gratuit) depuis l’Appstore qui vient de s’ouvrir, puis réessaie');
    else if(r==='absent')toast('VLC n’est pas installé : cherche « VLC » dans l’Appstore');
    else{vlcId=estVod(c)?id:null;closePlayer();}
    return;
  }
  if(MAJ){                                                    // appli PC
    const q='/__vlc?url='+encodeURIComponent(c.url)+'&titre='+encodeURIComponent(c.name)+'&pos='+pos;
    const r=await fetch(q,{method:'POST'})
      .then(x=>x.ok?x.json():{ok:false,erreur:x.status===404?'installe la nouvelle version de l’appli PC (Installer Menu TV.exe)':'erreur '+x.status})
      .catch(e=>({ok:false,erreur:e.message}));
    if(r.ok){closePlayer();toast('Lecture dans VLC…');}
    else if(r.absent)toast('VLC n’est pas installé : installe-le depuis la page qui vient de s’ouvrir (gratuit), puis réessaie');
    else toast('Impossible d’ouvrir VLC : '+(r.erreur||'?'));
    return;
  }
  try{await navigator.clipboard.writeText(c.url);vid.pause();
    toast('Adresse copiée : dans VLC, Média → Ouvrir un flux réseau, puis colle-la');}
  catch(e){prompt('Copie cette adresse dans VLC (Média → Ouvrir un flux réseau) :',c.url);}
}
// retour de VLC (Fire TV) : position en millisecondes
window.vlcFini=function(pos,dur){
  const id=vlcId;vlcId=null;if(!id||!db.channels[id]||!(pos>0))return;
  const t=Math.floor(pos/1000);
  if(t<30||(dur>0&&pos>dur*0.95))delete positions[id];else positions[id]=t;
  savePos();if(player.hidden)render();
};

// fenêtre : « Lire avec VLC » sélectionné d'avance (OK de la télécommande)
function proposerVlc(texte){
  const p=modal(`<h2>${icone('son')} Pas de son ?</h2><div class="note" style="font-size:16px">${esc(texte)}</div><div class="row-btns"><button class="btn" data-n>Rester ici</button><button class="btn pri" data-y>${icone('lecture',true)} Lire avec VLC</button></div>`);
  p.querySelector('[data-n]').onclick=closeModal;
  p.querySelector('[data-y]').onclick=()=>{closeModal();lireVlc();};
  p.querySelector('[data-y]').focus();
}
// options du lecteur (touche Menu ≡) : favori, VLC
function optionsLecteur(){
  const id=queue[qi],c=db.channels[id];if(!c)return;
  const p=modal(`<h2>${esc(c.name)}</h2><button class="btn big" data-a="vlc">${icone('lecture',true)} Lire avec VLC <span class="note">(son manquant, format non lu)</span></button><button class="btn big" data-a="fav">${icone('etoile',isFav(id))} ${isFav(id)?'Retirer des':'Ajouter aux'} favoris</button><div class="row-btns"><button class="btn" data-a="x">Fermer</button></div>`);
  p.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;closeModal();
    if(a==='vlc')lireVlc();else if(a==='fav')toggleFav(id);};
  p.querySelector('[data-a=vlc]').focus();
}

// détection du film muet : lecture en cours depuis quelques secondes, mais aucun son décodé
let vlcVerif=0;
vid.addEventListener('playing',()=>{
  const id=queue[qi],c=db.channels[id];clearTimeout(vlcVerif);
  if(!c||!estVod(c)||vlcPropose.has(id)||!('webkitAudioDecodedByteCount' in vid))return;
  const t0=vid.currentTime;
  vlcVerif=setTimeout(()=>{
    if(queue[qi]!==id||player.hidden||vid.paused||vid.currentTime-t0<3||!$('#modal').hidden)return;
    if(vid.webkitAudioDecodedByteCount>0)return;
    vlcPropose.add(id);
    proposerVlc('Ce film utilise un format de son (Dolby Digital, DTS…) que le lecteur intégré ne sait pas lire. VLC le lit avec le son'+(APP?' (VLC est gratuit dans l’Appstore).':'.'));
  },7000);
});

$('#pvlc').innerHTML=icone('lecture',true)+'<b>VLC</b>';
$('#pvlc').onclick=lireVlc;
