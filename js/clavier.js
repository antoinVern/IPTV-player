/* ---------- clavier / télécommande ---------- */
document.addEventListener('keydown',e=>{
  if(!$('#modal').hidden){
    if(e.key==='Escape'){closeModal();return;}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const els=[...$('#modal').querySelectorAll('input,.item,.btn')],i=els.indexOf(document.activeElement);
      const n=els[Math.max(0,Math.min(els.length-1,i+(e.key==='ArrowDown'?1:-1)))];
      if(n){e.preventDefault();n.focus();n.scrollIntoView({block:'nearest'});}
    }else if(e.key==='Enter'&&document.activeElement.matches('.item,button')){e.preventDefault();document.activeElement.click();}   // OK de la télécommande
    return;
  }
  if(!player.hidden){
    bar();
    if(e.key==='Escape'||e.key==='Backspace'){closePlayer();return;}
    if(estVod(db.channels[queue[qi]])){   // film / épisode
      if(e.key==='ArrowRight'||e.key==='MediaFastForward'){e.preventDefault();avance(30);return;}
      if(e.key==='ArrowLeft'||e.key==='MediaRewind'){e.preventDefault();avance(-10);return;}
      if(e.key==='ArrowUp'){e.preventDefault();volume(.1);return;}
      if(e.key==='ArrowDown'){e.preventDefault();volume(-.1);return;}
      if(e.key==='Enter'||e.key===' '||e.key==='MediaPlayPause'){e.preventDefault();pauseLecture();return;}
    }
    if(e.key==='ArrowUp'||e.key==='PageUp'||e.key==='ChannelUp')zap(-1);
    else if(e.key==='ArrowDown'||e.key==='PageDown'||e.key==='ChannelDown')zap(1);
    else if(e.key==='f'||e.key==='F')fs();
    else if(e.key==='ArrowRight'||e.key==='AudioVolumeUp'||e.key==='+'){e.preventDefault();volume(.1);}
    else if(e.key==='ArrowLeft'||e.key==='AudioVolumeDown'||e.key==='-'){e.preventDefault();volume(-.1);}
    else if(e.key==='m'||e.key==='M'||e.key==='AudioVolumeMute'){e.preventDefault();muet();}
    else if(e.key==='ContextMenu'){e.preventDefault();optionsLecteur();}   // Menu ≡ : options (VLC, favori)
    else if(e.key==='v'||e.key==='V'){e.preventDefault();lireVlc();}
    else if(e.key==='*'||e.key==='s'||e.key==='S'){e.preventDefault();toggleFav(queue[qi]);}
    return;
  }
  if(menuConsole()){toucheConsole(e);return;}   // barre croisée / tuiles
  if(pied>=0){toucheP(e);return;}               // boutons du bas (retour, réglages)
  const its=items(),C=cols(),pp=C*rows();let n=sel;
  const page=Math.floor(sel/pp),pos=sel%pp,col=pos%C,lig=Math.floor(pos/C);
  switch(e.key){
    // → au bord droit : même ligne de la page suivante (plus besoin d'aller tout en bas à droite)
    case'ArrowRight':if(col<C-1&&sel+1<its.length)n=sel+1;
      else if((page+1)*pp<its.length)n=Math.min(its.length-1,(page+1)*pp+lig*C);break;
    case'ArrowLeft':if(col>0)n=sel-1;else if(page>0)n=(page-1)*pp+lig*C+C-1;break;
    // ↓ sur la dernière ligne : boutons du bas (réglages)
    case'ArrowDown':if(sel+C<=its.length-1&&lig<rows()-1)n=sel+C;
      else if(lig<rows()-1&&page*pp+(lig+1)*C<its.length)n=its.length-1;
      else{e.preventDefault();piedSel(1);tick();return;}break;
    case'ArrowUp':if(sel-C>=0)n=sel-C;break;   // en haut d'une page : bas de la page précédente
    case'Enter':case' ':e.preventDefault();tick();activate(its[sel]);return;
    case'Escape':case'Backspace':back();return;
    case'Home':case'GoHome':e.preventDefault();home();return;
    // Menu ≡ : sur une chaîne → favori, ailleurs → réglages
    case'ContextMenu':case'*':case's':case'S':{e.preventDefault();const it=its[sel];if(it&&it.t==='c')toggleFav(it.id);else if(e.key==='ContextMenu')settings();return;}
    default:return;
  }
  e.preventDefault();if(n!==sel){setSel(n);tick();}
});


/* ---------- boutons du bas à la télécommande ---------- */
let pied=-1;   // -1 : dans la grille · 0 : retour/accueil · 1 : réglages
function piedSel(i){pied=i;[$('#home'),$('#gear')].forEach((b,k)=>b.classList.toggle('foc',k===i));}
function toucheP(e){
  const k=e.key;
  if(k==='ArrowLeft'){e.preventDefault();if(pied!==0){piedSel(0);tick();}}
  else if(k==='ArrowRight'){e.preventDefault();if(pied!==1){piedSel(1);tick();}}
  else if(k==='ArrowUp'||k==='Escape'||k==='Backspace'){e.preventDefault();piedSel(-1);tick();}
  else if(k==='Enter'||k===' '){e.preventDefault();const b=pied===0?$('#home'):$('#gear');piedSel(-1);tick();b.click();}
  else if(k==='ContextMenu'){e.preventDefault();piedSel(-1);settings();}
}
// souris ou menu console : on quitte les boutons du bas
document.addEventListener('mousedown',()=>{if(pied>=0)piedSel(-1);});

/* ---------- démarrage ---------- */
render();
