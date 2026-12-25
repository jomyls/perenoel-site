// TJ-355 : appel du père Noël, simulé à l'écran (style A « Téléphone »). Chargé avant le script du dictionnaire,
// dont il utilise appelApi, couvre, afficherNom, montrerOffre, bas, voirDetail, esc, acces et audio.
// Variables globales en var, préfixe « ap » : ancien Safari de l'iPhone (TJ-313).
var AP_SONS = { sonnerie: 'audio/appel/sonnerie.mp3', silence: 'audio/appel/silence.mp3' };
var AP_SONNE_MAX = 45; // secondes avant « appel manqué »
var apP = null, apMessage = null, apPauses = [], apPhase = 'repos', apHorloge = 0, apFinA = 0, apVerrou = null, apTest = false, apDelai = 10;
var apCoupes = {}, apFaits = {}; // coupé avant la fin (à reprendre) ; terminé sur ce téléphone, même si le serveur ne le sait pas encore
var apVersion = ''; // appel choisi (TJ-362) : seulement si le serveur envoie « appelChoix » ; vide = l'appel du jour
var apSon, apEcran;
function apEl(i) { return document.getElementById(i); }
function apTel(t) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor"' + (t ? ' transform="rotate(135 12 12)"' : '') + ' d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>'; }
var AP_LETTRE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6.5L20.5 7"/></svg>'; // TJ-394 : enveloppe de tous les boutons d'envoi

// TJ-387 : conditions affichées avant l'achat, fiche et page de l'exemple ; même sens que CONDITIONS_VENTE du serveur (page Stripe)
var AP_VENTE = 'Vente finale, sans remboursement pour un changement d\'avis. Si un message ou un appel ne joue pas au complet à cause d\'un problème de notre côté, écrivez-nous : nous le réparons ou le remboursons.';

// ===== Fiche du prénom =====
function apFait(p) {
  var l = (acces && acces.appels) || [], i;
  for (i = 0; i < l.length; i++) if (l[i].prenom === p.id) return l[i].le;
  return apFaits[p.id] || null;
}
function apQuand(d) { d = new Date(d); return d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' }) + ' à ' + d.getHours() + ' h ' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
// TJ-393, TJ-397 : l'appel est compris dans les forfaits ; seul, il se vend 2,99 $ dans la fiche. Inclusions communes à la fiche et à la page de l'exemple.
var AP_EXEMPLE = '<a class="ap-lien ap-exemple" href="appel-gratuit.html?de=fiche">' + apTel() + 'Écouter un appel<span class="tag">Exemple</span></a>';
function apInclus(nom, messages, repliques) { // nom vide : prénom pas encore choisi
  return '<ul class="ap-inclus"><li><b>L\'appel du père Noël</b> ' + (nom ? 'pour ' + esc(nom) : 'avec son prénom') + ', à réécouter sans limite</li><li><b>Envoyez l\'appel à un proche</b> par un lien</li><li><b>' + messages + ' messages</b> avec son prénom</li>'
    + (repliques ? '<li><b>' + repliques + ' répliques</b> sans prénom</li>' : '') + '<li><b>Accès immédiat</b>, valide 1 an</li></ul>';
}
// L'appel seul, sous les inclusions. Pas à un client à qui il reste un prénom : son forfait comprend l'appel.
function apSeul(p) {
  if (p.generique || (acces && acces.valide && acces.restants > 0)) return '';
  return '<button type="button" class="ap-lien ap-vert" data-ap="acheter">' + apTel() + 'Débloquer l\'appel uniquement · 2,99&nbsp;$</button><p class="ap-err" id="apErr" role="alert"></p><p class="sur">' + AP_VENTE + '</p>';
}
function apAcheter(p, b) {
  var avant = b.innerHTML;
  function remettre(m) { b.disabled = false; b.innerHTML = avant; if (apEl('apErr')) apEl('apErr').textContent = m; }
  b.disabled = true; b.textContent = 'Ouverture du paiement…'; apEl('apErr').textContent = '';
  // Retour en arrière depuis Stripe : la page gardée par le téléphone retrouve son bouton
  window.addEventListener('pageshow', function retour(e) { if (e.persisted) { window.removeEventListener('pageshow', retour); remettre(''); } });
  appelApi('/paiement', { forfait: 'appel', prenom: p.id, bouton: 'fiche_appel', visiteur: VISITEUR }).then(function (r) {
    if (r.ok && r.j.url) location.href = r.j.url; else remettre(r.j.message || 'Paiement indisponible. Réessayez.');
  }).catch(function () { remettre('Pas de connexion. Réessayez.'); });
}
function apCarte(p) {
  // Appel ouvert seulement si le serveur le dit (champ « appels » de l'accès) : sinon la page reste comme avant
  if (p.generique || !acces || !acces.appels) return '';
  if (!couvre(p) && !(acces.valide && acces.restants > 0)) return ''; // rien à débloquer avec son forfait : l'encadré « Débloquer » suffit
  var n = esc(p.nom), le = couvre(p) && !acces.appelChoix && apFait(p), h;
  if (!couvre(p)) h = '<button type="button" class="ap-grand ferme" data-ap="offre">' + apTel() + '<span>Appel du père Noël<small>Inclus en débloquant ' + n + '</small></span></button>';
  else if (le) h = '<button type="button" class="ap-grand" data-ap="preparer">' + apTel() + '<span>Réécouter l\'appel<small>Écouté le ' + apQuand(le) + '</small></span></button>'; // TJ-390 : sans limite
  else h = '<button type="button" class="ap-grand" data-ap="preparer">' + apTel() + '<span>' + (apCoupes[p.id] ? 'Reprendre l\'appel' : 'Appel du père Noël') + '<small>Pour ' + n + ', à réécouter sans limite</small></span></button>';
  return '<div class="ap-carte">' + h + '<p class="ap-fin">' + 'Appel simulé à l\'écran, pas un vrai appel téléphonique.' + '</p>'
    + (apLienSpecial(p) ? '<button type="button" class="ap-lien" data-ap="special">' + AP_LETTRE + 'Envoyer l\'appel spécial à ' + n + '</button>' : couvre(p) && jeton ? apEnvoi(p, true) : '')
    + (le && acces.appelEssai ? '<button type="button" class="ap-refaire" data-ap="refaire">Essai : refaire l\'appel</button>' : '') + '</div>';
}
function apChoix(p) { return ((acces && acces.appelChoix) || []).filter(function (x) { return !x.prenom || x.prenom === p.id; }); }
function apPreparer(p) {
  apP = p;
  var choix = apChoix(p), i;
  apVersion = '';
  if (choix.length) {
    apVersion = acces.appelCourant;
    for (i = 0; i < choix.length; i++) if (choix[i].prenom) apVersion = choix[i].version;
  }
  var n = esc(p.nom);
  bas('<div class="offre ap-prep"><h3>Le père Noël appelle ' + n + '</h3>'
    + '<ol class="ap-pas"><li>Montez le volume</li><li>Lancez l\'appel, puis donnez le téléphone à ' + n + '</li><li>L\'écran sonne : l\'enfant touche « Répondre »</li></ol>'
    + (choix.length ? '<p id="apVq" style="margin-top:10px">Quel appel ?</p><div class="ap-choix" id="apVersions" role="group" aria-labelledby="apVq">'
      + choix.map(function (x) { return '<button type="button" data-apv="' + esc(x.version) + '" aria-pressed="' + (x.version === apVersion) + '">' + esc(x.titre) + '</button>'; }).join('') + '</div>' : '')
    + '<p id="apLq" style="margin-top:10px">Il appelle dans</p><div class="ap-choix" id="apDelais" role="group" aria-labelledby="apLq">'
    + [[5, '5 s'], [10, '10 s'], [60, '1 min']].map(function (d) { return '<button type="button" data-apd="' + d[0] + '" aria-pressed="' + (d[0] === apDelai) + '">' + d[1] + '</button>'; }).join('') + '</div>'
    + '<button type="button" class="f ok payer" id="apLancer" data-ap="lancer" disabled>Préparation de l\'appel…</button>'
    + '<button type="button" class="lien retour" data-ap="tester" aria-pressed="false">Tester la sonnerie</button>'
    + '<p class="ap-regle"><b>Écoutez-le d\'abord sans l\'enfant pour vous préparer.</b> L\'appel se refait autant de fois que vous voulez.</p>'
    + '<p class="ap-regle">Appel simulé à l\'écran, pas un vrai appel téléphonique. Gardez cette page ouverte.</p>'
    + '<button type="button" class="lien retour" data-ap="fiche">Annuler</button></div>');
  voirDetail();
  apCharger(p);
}
// TJ-366 : appel spécial avec un lien (administration). Il remplace le bouton de l'appel ordinaire, pour ne pas envoyer le mauvais.
function apLienSpecial(p) { var l = apChoix(p), i; for (i = 0; i < l.length; i++) if (l[i].prenom && l[i].lien) return 'https://monperenoel.ca/appel-recu.html?a=' + l[i].lien; return ''; }
function apEnvoyerSpecial(p, b) {
  var u = apLienSpecial(p), texte = '📞 Le père Noël veut te parler, ' + p.nom + '! Ouvre ce lien sur ton téléphone pour recevoir son appel :';
  if (navigator.share) { navigator.share({ title: 'Un appel du père Noël', text: texte, url: u }).catch(function () {}); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(texte + ' ' + u) : Promise.reject())
    .then(function () { b.textContent = 'Lien copié : collez-le dans un message'; }, function () { prompt('Copiez ce lien :', u); });
}
// Le son complet est chargé avant de sonner : une coupure du réseau n'arrête pas l'appel
function apCharger(p) {
  var v = apVersion;
  function pret(t, a, off) { var b = apEl('apLancer'); if (b && apP === p && apVersion === v) { b.textContent = t; b.setAttribute('data-ap', a); b.disabled = off; } }
  if (apMessage && apMessage.id === p.id && apMessage.choix === v) { pret('Lancer l\'appel', 'lancer', false); return; }
  pret('Préparation de l\'appel…', 'lancer', true);
  appelApi('/telephone?prenom=' + encodeURIComponent(p.id) + (v ? '&version=' + encodeURIComponent(v) : '')).then(function (r) {
    if (!r.ok) {
      if (r.j.acces) acces = r.j.acces;
      if (r.statut === 409) { if (apP === p) apFiche(p, r.j.message); return; }
      throw new Error(r.j.message || 'Appel indisponible.');
    }
    if (apP !== p || apVersion !== v) return; // autre appel choisi entre-temps
    var s = atob(r.j.mp3), o = new Uint8Array(s.length), i;
    for (i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
    if (apMessage) URL.revokeObjectURL(apMessage.url);
    apMessage = { id: p.id, url: URL.createObjectURL(new Blob([o], { type: 'audio/mpeg' })), pauses: r.j.pauses, version: r.j.version, choix: v };
    pret('Lancer l\'appel', 'lancer', false);
  }).catch(function () { pret('Pas de connexion. Réessayer', 'recharger', false); });
}
// ===== TJ-367 : envoyer l'appel à un proche. Même bouton pour un exemple et pour un appel payé ; le lien n'ouvre que cet appel. =====
var apLiens = {}; // prénom -> clé, demandée d'avance : sur iPhone, le partage doit s'ouvrir pendant le toucher
function apLien(p) {
  if (!apLiens[p.id]) apLiens[p.id] = appelApi('/appel-lien', { prenom: p.id, visiteur: VISITEUR }).then(function (r) {
    if (!r.ok) throw new Error('lien');
    apLiens[p.id].cle = r.j.cle; return r.j.cle;
  }).catch(function (e) { delete apLiens[p.id]; throw e; });
  return apLiens[p.id];
}
function apEnvoi(p, paye) {
  apLien(p).catch(function () {});
  return '<button type="button" class="ap-lien" data-ap="envoyer" data-apo="' + (paye ? 'paye' : 'exemple') + '">' + AP_LETTRE + 'Envoyer l\'appel à un proche</button>'
    + '<p class="ap-fin">Votre proche ouvre le lien, touche « Recevoir l\'appel », et le père Noël appelle ' + esc(p.nom) + '. '
    + (paye ? '' : 'Gratuit pour lui aussi.') + '</p>';
}
function apEnvoyer(p, b) {
  var l = apLiens[p.id], titre = AP_LETTRE + 'Envoyer l\'appel à un proche', u, texte;
  if (!l || !l.cle) { // réseau lent : on prépare le lien, puis un deuxième toucher l'envoie
    b.disabled = true; b.textContent = 'Préparation du lien…';
    apLien(p).then(function () { b.disabled = false; b.textContent = 'Lien prêt : touchez pour envoyer'; }, function () { b.disabled = false; b.textContent = 'Pas de connexion. Réessayer'; });
    return;
  }
  appelApi('/etape', { type: 'bouton', son: b.getAttribute('data-apo') === 'paye' ? 'envoi_fiche' : 'envoi_apres', prenomId: p.id, visiteur: VISITEUR }).catch(function () {});
  b.innerHTML = titre;
  u = 'https://monperenoel.ca/appel-proche.html?a=' + l.cle;
  texte = '📞 Le père Noël veut appeler ' + p.nom + '! Ouvre ce lien sur ton téléphone pour recevoir son appel :';
  if (navigator.share) { navigator.share({ title: 'Un appel du père Noël', text: texte, url: u }).catch(function () {}); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(texte + ' ' + u) : Promise.reject())
    .then(function () { b.textContent = 'Lien copié : collez-le dans un message'; }, function () { prompt('Copiez ce lien :', u); });
}
function apFiche(p, info) { apTaire(); afficherNom(p, info ? '<p class="ap-info" role="status">' + esc(info) + '</p>' : ''); voirDetail(); }

// ===== Fin de l'appel : signalée au serveur, gardée sur le téléphone et renvoyée si le réseau manque =====
function apAttente() { try { return JSON.parse(localStorage.getItem('pn_appels_finis')) || []; } catch (e) { return []; } }
function apGarderAttente(l) { try { localStorage.setItem('pn_appels_finis', JSON.stringify(l)); } catch (e) {} }
function apSignaler() {
  apAttente().forEach(function (x) { // « emma|noel » : prénom et version de l'appel joué (TJ-360)
    appelApi('/telephone/fin', { prenom: x.split('|')[0], version: x.split('|')[1] }).then(function (r) {
      if (!r.ok && r.statut !== 403 && r.statut !== 404) return;
      apGarderAttente(apAttente().filter(function (y) { return y !== x; }));
      if (r.ok) acces = r.j;
    }).catch(function () {});
  });
}
function apReprendreAttente() { // au chargement de la page
  if (jeton) apSignaler();
}

// TJ-386 : étapes d'un appel acheté, remplacé par appel-proche.html ; ailleurs, rien n'est noté
var apJournal = function () {};

// ===== Appel =====
// Un seul lecteur, débloqué par le toucher du parent : il peut ensuite sonner sans autre toucher
function apJouer(src, boucle) { apSon.src = src; apSon.loop = boucle; apLire(); }
function apLire() {
  var p = apSon.play();
  if (p && p.catch) p.catch(function (err) {
    if (err && err.name === 'AbortError') return;
    apJournal('erreur', (apPhase === 'parle' ? 'appel : ' : 'sonnerie : ') + (err && err.name));
    if (apPhase === 'parle') apPause(); else if (apPhase === 'sonne') apEl('apEtat').textContent = 'Appel entrant (son bloqué)';
  });
}
function apTaire() { if (apTest) { apTest = false; apSon.pause(); } }
function apVibrer(v) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(v); } catch (e) {} }
// Empêche l'écran de se verrouiller pendant l'attente et l'appel, si le téléphone le permet
function apEveil(oui) {
  try {
    if (!oui) { if (apVerrou) apVerrou.release(); apVerrou = null; return; }
    if (navigator.wakeLock && !apVerrou) navigator.wakeLock.request('screen').then(function (v) {
      if (apPhase === 'repos') { v.release(); return; }
      apVerrou = v; v.addEventListener('release', function () { if (apVerrou === v) apVerrou = null; });
    }).catch(function () {});
  } catch (e) {}
}
function apAller(p) {
  apPhase = p; clearInterval(apHorloge);
  var fini = p === 'termine' || p === 'coupe';
  apEcran.hidden = p === 'repos'; document.body.style.overflow = p === 'repos' ? '' : 'hidden';
  apEcran.className = p;
  apEl('apGestes').hidden = fini; apEl('apSuite').hidden = !fini; apEl('apEncore').hidden = p !== 'coupe';
  apEl('apGOui').hidden = p !== 'sonne' && p !== 'pause';
  apEl('apNom').hidden = apEl('apLieu').hidden = apEl('apPour').hidden = p === 'attente';
  apEl('apPour').textContent = 'Appel pour ' + apP.nom;
  apEl('apTNon').textContent = p === 'sonne' ? 'Refuser' : p === 'attente' ? 'Annuler' : 'Raccrocher';
  apEl('apTOui').textContent = p === 'pause' ? 'Reprendre' : 'Répondre';
  apEveil(p !== 'repos' && !fini);
}
function apLancer(d) {
  if (audio) audio.pause();
  apTest = false; apAller('attente'); apJouer(AP_SONS.silence, true); apFinA = Date.now() + d * 1000;
  function tic() { var r = Math.ceil((apFinA - Date.now()) / 1000); if (r <= 0) apSonner(); else apEl('apEtat').textContent = 'Donnez le téléphone à ' + apP.nom + '\nAppel dans ' + r + ' s'; }
  tic(); if (apPhase === 'attente') apHorloge = setInterval(tic, 250);
}
function apSonner() {
  apAller('sonne'); apEl('apEtat').textContent = 'Appel entrant…'; apJouer(AP_SONS.sonnerie, true); apVibrer([600, 400, 600, 400, 600]);
  apFinA = Date.now() + AP_SONNE_MAX * 1000;
  apHorloge = setInterval(function () { if (Date.now() > apFinA) apQuitter('Appel manqué. Il reste disponible.'); }, 500);
}
function apTic() { // durée affichée ; la bouche s'arrête pendant les pauses où l'enfant répond
  var t = apSon.currentTime || 0, s = Math.floor(t), l = apMessage.pauses, muet = false, i;
  for (i = 0; i < l.length; i++) if (t >= l[i][0] && t < l[i][1]) muet = true;
  apEcran.className = muet ? 'parle silence' : 'parle';
  apEl('apEtat').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60;
}
function apRepondre() {
  apVibrer(0); apCoupes[apP.id] = 1; apJournal('repondu');
  apAller('parle'); apJouer(apMessage.url, false); apEl('apEtat').textContent = '0:00';
  apHorloge = setInterval(function () { if (!apSon.paused) apTic(); }, 250);
}
// Vrai appel entrant, écouteurs débranchés, son refusé : on garde la place et on propose de reprendre
function apPause() { if (apPhase !== 'parle') return; apAller('pause'); apEl('apEtat').textContent = 'Appel en pause'; }
function apQuitter(info) { apVibrer(0); apAller('repos'); apSon.pause(); apFiche(apP, info); }
function apClic(b) { // touchers dans la fiche ; renvoie vrai si le bouton est à lui
  var a = b.getAttribute('data-ap'), d = b.getAttribute('data-apd'), v = b.getAttribute('data-apv'), l, i;
  if (v) { apVersion = v; l = apEl('apVersions').children; for (i = 0; i < l.length; i++) l[i].setAttribute('aria-pressed', l[i] === b ? 'true' : 'false'); apCharger(apP); return true; }
  if (d) { apDelai = +d; l = apEl('apDelais').children; for (i = 0; i < l.length; i++) l[i].setAttribute('aria-pressed', l[i] === b ? 'true' : 'false'); return true; }
  if (!a) return false;
  if (a === 'offre') montrerOffre(nomChoisi);
  else if (a === 'acheter') apAcheter(nomChoisi, b);
  else if (a === 'preparer') { if (audio) audio.pause(); apPreparer(nomChoisi); }
  else if (a === 'envoyer') apEnvoyer(nomChoisi, b);
  else if (a === 'refaire') {
    var p = nomChoisi; b.disabled = true;
    appelApi('/telephone/recommencer', { prenom: p.id }).then(function (r) {
      if (!r.ok) { b.disabled = false; return; }
      acces = r.j; delete apFaits[p.id];
      apGarderAttente(apAttente().filter(function (x) { return x.split('|')[0] !== p.id; }));
      apFiche(p);
    }).catch(function () { b.disabled = false; });
  }
  else if (a === 'special') apEnvoyerSpecial(nomChoisi, b);
  else if (a === 'recharger') apCharger(apP);
  else if (a === 'fiche') apFiche(apP);
  else if (a === 'lancer') apLancer(apDelai);
  else if (a === 'tester') {
    if (apTest) apTaire(); else { apTest = true; apJouer(AP_SONS.sonnerie, true); }
    b.setAttribute('aria-pressed', apTest ? 'true' : 'false'); b.textContent = apTest ? 'Arrêter la sonnerie' : 'Tester la sonnerie';
  }
  return true;
}
document.body.insertAdjacentHTML('beforeend', '<section id="apEcran" hidden aria-label="Appel du père Noël">'
  + '<div><p id="apEtat" role="status"></p><h2 id="apNom">Père Noël</h2><p id="apLieu">Pôle Nord</p><p id="apPour"></p></div>'
  + '<div><svg class="ap-pn" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="rgba(255,255,255,.16)"/><path d="M22 52 Q60 -8 98 52 Z" fill="#d8233f"/><path d="M90 40 q18 -6 16 18" stroke="#d8233f" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="106" cy="62" r="8" fill="#fff"/><rect x="18" y="46" width="84" height="14" rx="7" fill="#fff"/><ellipse cx="60" cy="68" rx="28" ry="22" fill="#f4c7a8"/><circle cx="49" cy="64" r="3.2" fill="#2a1a14"/><circle cx="71" cy="64" r="3.2" fill="#2a1a14"/><circle cx="60" cy="72" r="5" fill="#e88f80"/><path d="M30 72 Q32 112 60 114 Q88 112 90 72 Q78 84 60 84 Q42 84 30 72Z" fill="#fff"/><ellipse class="ap-bouche" cx="60" cy="78" rx="7" ry="2.6" fill="#7a1222"/><path d="M44 80 q8 -6 16 -2 q8 -4 16 2" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg></div>'
  + '<div class="ap-gestes" id="apGestes"><div><button type="button" class="ap-rond" id="apNon" aria-labelledby="apTNon">' + apTel(true) + '</button><span id="apTNon">Refuser</span></div>'
  + '<div id="apGOui"><button type="button" class="ap-rond" id="apOui" aria-labelledby="apTOui">' + apTel() + '</button><span id="apTOui">Répondre</span></div></div>'
  + '<div id="apSuite" hidden><button type="button" id="apEncore">Reprendre l\'appel</button><button type="button" id="apRetour">Retour</button></div></section>'
  + '<audio id="apSon" preload="auto" playsinline></audio>');
apSon = apEl('apSon');
try { if (window.parent !== window && window.parent.PN_SON) apSon = window.parent.PN_SON; } catch (e) {} // TJ-396 : lecteur déjà débloqué par le toucher (exemple-appel.js)
apEcran = apEl('apEcran');
apEl('apOui').addEventListener('click', function () {
  if (apPhase === 'sonne') apRepondre();
  else if (apPhase === 'pause') { apAller('parle'); apTic(); apHorloge = setInterval(function () { if (!apSon.paused) apTic(); }, 250); apLire(); }
});
apEl('apNon').addEventListener('click', function () {
  if (apPhase === 'attente') apQuitter('Appel annulé. Il reste disponible.');
  else if (apPhase === 'sonne') apQuitter('Appel refusé. Il reste disponible.');
  else { apJournal('coupe', Math.floor(apSon.currentTime || 0) + ' s'); apAller('coupe'); apSon.pause(); apEl('apEtat').textContent = 'Appel coupé avant la fin'; }
});
apSon.addEventListener('pause', function () { if (apPhase === 'parle' && apSon.paused && !apSon.ended) apPause(); });
apSon.addEventListener('error', function () { if (apPhase !== 'parle') return; apJournal('erreur', 'son illisible, code ' + (apSon.error && apSon.error.code)); apPause(); });
apSon.addEventListener('ended', function () {
  if (apPhase !== 'parle') return;
  apJournal('fini');
  var id = apP.id, l = apAttente();
  delete apCoupes[id];
  if (apMessage.choix) { apAller('termine'); apEl('apEtat').textContent = 'Appel terminé'; return; } // appel choisi : rien à compter
  apFaits[id] = Date.now();
  var cle = id + '|' + (apMessage.version || '');
  if (l.indexOf(cle) < 0) l.push(cle);
  apGarderAttente(l); apSignaler();
  apAller('termine'); apEl('apEtat').textContent = 'Appel terminé';
});
apEl('apEncore').addEventListener('click', function () { apLancer(5); });
apEl('apRetour').addEventListener('click', function () { apQuitter(apCoupes[apP.id] ? 'L\'appel a été coupé avant la fin. Il n\'est pas perdu.' : ''); });
// Page restée ouverte d'un jour à l'autre : l'appel du 25 remplace celui du 24 sans recharger
var apJour = new Date().toDateString();
document.addEventListener('visibilitychange', function () {
  if (document.hidden || apPhase !== 'repos' || !jeton || apJour === new Date().toDateString()) return;
  apJour = new Date().toDateString();
  appelApi('/acces').then(function (r) {
    if (!r.ok || apPhase !== 'repos') return;
    acces = r.j; apFaits = {}; apCoupes = {}; apMessage = null;
    if (nomChoisi && document.querySelector('.ap-carte')) afficherNom(nomChoisi);
  }).catch(function () {});
});
document.addEventListener('visibilitychange', function () { if (!document.hidden && apPhase !== 'repos' && apPhase !== 'termine' && apPhase !== 'coupe') apEveil(true); });
