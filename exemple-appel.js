// TJ-396 : l'exemple d'appel s'ouvre par-dessus la page, sans la quitter. Le toucher débloque ainsi la sonnerie (iPhone, Android) :
// dans une nouvelle page, le téléphone la bloque jusqu'au toucher suivant. appel.js reprend ce lecteur (window.PN_SON).
// Compatible avec l'ancien Safari (var, pas de inset).
(function () {
  var cadre = null;
  function fermer() {
    if (!cadre) return;
    cadre.parentNode.removeChild(cadre); cadre = null;
    document.body.style.overflow = '';
    if (window.PN_SON) { window.PN_SON.pause(); window.PN_SON = null; }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="appel-gratuit.html"]') : null, p;
    if (!a || cadre || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    try { if (typeof audio !== 'undefined' && audio && audio.pause) audio.pause(); } catch (x) {}
    window.PN_SON = new Audio('audio/appel/silence.mp3');
    window.PN_SON.loop = true;
    p = window.PN_SON.play(); // pendant le toucher : le lecteur reste débloqué pour la sonnerie et la voix
    if (p && p.catch) p.catch(function () {});
    cadre = document.createElement('iframe');
    cadre.title = 'Exemple d\'appel du père Noël';
    cadre.setAttribute('allow', 'autoplay; screen-wake-lock; web-share; clipboard-write');
    cadre.setAttribute('style', 'position:fixed;top:0;left:0;width:100%;height:100%;border:0;z-index:1000;background:#8e0c21');
    cadre.src = a.getAttribute('href');
    document.body.appendChild(cadre);
    document.body.style.overflow = 'hidden';
    try { history.pushState({ pnAppel: 1 }, ''); } catch (x) {} // le bouton Retour du téléphone ferme l'exemple
  });
  window.addEventListener('popstate', fermer);
})();
