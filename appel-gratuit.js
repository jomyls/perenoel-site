// TJ-365 : attendre un appel gratuit du père Noël, avec un prénom tiré au hasard par le serveur ; deux par téléphone, puis les forfaits.
// L'écran d'appel vient de appel.js ; les fonctions liées à la fiche du dictionnaire sont remplacées ici.
var agDemande = 0, agRestants = 2, agFinis = {}, agClients = false, agSonne = 0, agLocal = 0, agRejoue = false; // agRejoue : le même exemple, sans en prendre un autre
function agVisiteur() { // même numéro au hasard que les autres pages (TJ-317)
  var v = '';
  try { v = localStorage.getItem('pn_visiteur') || ''; } catch (e) {}
  if (/^[a-f0-9]{16,40}$/.test(v)) return v;
  var a = new Uint8Array(12); crypto.getRandomValues(a);
  v = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  try { localStorage.setItem('pn_visiteur', v); } catch (e) {}
  return v;
}
var VISITEUR = agVisiteur();
function agEtape(type, son) { appelApi('/etape', { type: type, son: son, prenomId: apP && apP.id || '', visiteur: VISITEUR }).catch(function () {}); }

// ===== Fiche de la page =====
// TJ-385 : chaque bouton a son compte. Le lien qui mène ici (« ?de= ») est compté à l'arrivée, puis retiré de l'adresse pour ne compter qu'une fois.
function agNoter(bouton) { agEtape('bouton', bouton); }
var agDe = { accueil: 'accueil_appel', fiche: 'fiche_exemple', proche: 'proche_appels' }[(/[?&]de=([a-z]+)/.exec(location.search) || [])[1]];
if (agDe) {
  agNoter(agDe);
  try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])de=[a-z]+&?/, '$1').replace(/[?&]$/, '')); } catch (e) {}
}
// TJ-382 : envoyer la page de l'exemple ; l'aperçu du lien montre l'écran d'appel (og:image, partage-appel.jpg)
var AG_PARTAGE = '💌 Envoyer l\'exemple à un proche';
function agPartager(b) {
  var u = 'https://monperenoel.ca/appel-gratuit.html?utm_source=exemple-proche', texte = '📞 Le père Noël vous appelle! Écoutez un exemple gratuit sur monperenoel.ca :';
  agNoter('envoi_avant');
  if (navigator.share) { navigator.share({ title: 'Un appel du père Noël', text: texte, url: u }).catch(function () {}); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(texte + ' ' + u) : Promise.reject())
    .then(function () { b.textContent = 'Lien copié : collez-le dans un message'; setTimeout(function () { b.textContent = AG_PARTAGE; }, 4000); }, function () { prompt('Copiez ce lien :', u); });
}
function agAttendre(t) { return '<button type="button" class="gros" data-ag="attendre" data-b="exemple_1">' + apTel() + t + '</button>'; }
// TJ-371 : l'appel avec le prénom de l'enfant à 2,99 $, ou le forfait 1 prénom ; les deux autres forfaits restent dans le dictionnaire.
var agNoms = null, agNom = null, agTexte = ''; // liste des prénoms, prénom choisi, texte tapé
function agCle(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''); }
function agForfaits() {
  // Avant le 25 décembre (heure du Québec), un forfait donne deux appels par prénom : avant et après Noël (TJ-360)
  var quoi = Date.now() < Date.UTC(2026, 11, 25, 5) ? '2 appels : avant Noël, puis dès le 25' : 'L\'appel du père Noël';
  if (!agNoms) { agNoms = []; fetch('prenoms.json').then(function (r) { return r.json(); }).then(function (l) { agNoms = l.filter(function (p) { return !p.generique; }); agChercher(); }).catch(function () { agNoms = null; }); }
  return '<div class="offre299"><h2>Et si le père Noël appelait votre enfant par son prénom?</h2><p>Découvrez sa réaction en direct!</p>'
    + '<label for="ag299">Son prénom</label><input id="ag299" type="text" autocomplete="off" autocapitalize="words" maxlength="30" value="' + esc(agTexte) + '"><div class="choix299" id="agChoix"></div>'
    + '<button type="button" class="gros" data-forfait="appel">' + apTel() + '<span id="agBouton">Son appel · 2,99 $</span></button><p class="note">Moins cher qu\'un café ☕ À réécouter sans limite pendant 1 an.</p>'
    + '<p class="ou299">Ou toute la magie de Noël</p><button type="button" class="forfait" data-forfait="un"><span class="t299"><span>Le forfait complet, 1 an</span><b>9,99 $</b></span>'
    + '<span class="l299">' + (agClients ? '✓ ' + quoi + '<br>' : '') + '✓ 50 messages avec son prénom<br>✓ À partager avec vos proches</span></button>'
    + '<p class="err299" id="agErr" role="alert"></p><p class="note">Paiement par carte de crédit - Stripe, sans abonnement. <a href="dictionnaire.html">Plusieurs enfants? Voir les forfaits</a></p><p class="note">' + AP_VENTE + '</p></div>';
}
function agChercher() { // trois prénoms au plus ; un prénom tapé en entier est choisi tout seul
  var t = agCle(agTexte), l = [], exact = null;
  if (!apEl('agChoix')) return;
  if (t) (agNoms || []).forEach(function (p) { var c = agCle(p.nom); if (c === t && !exact) exact = p; else if (c.indexOf(t) === 0 && l.length < 3) l.push(p); });
  if (!agNom || agCle(agNom.nom) !== t) agNom = exact;
  apEl('agBouton').innerHTML = agNom ? 'Appel pour ' + esc(agNom.nom) + '<br>2,99 $' : 'Son appel · 2,99 $';
  apEl('agChoix').innerHTML = agNom ? '' : l.map(function (p) { return '<button type="button" data-ag="nom" data-id="' + esc(p.id) + '">' + esc(p.nom) + '</button>'; }).join('');
}
document.addEventListener('input', function (e) { if (e.target.id === 'ag299') { agTexte = e.target.value; apEl('agErr').textContent = ''; agChercher(); } });
function agFiche(etat, info) {
  var n = apP ? esc(apP.nom) : '', h, dernier = '<p class="note">Appel simulé à l\'écran, pas un vrai appel téléphonique. Voix de synthèse.</p>';
  if (etat === 'fini') h = '<h1>Le père Noël a parlé à ' + n + '!</h1><p class="exemple">Exemple avec un prénom au hasard</p><button type="button" class="gros contour" data-ag="reprendre">' + apTel() + 'Reprendre l\'appel</button>' + agForfaits() + apEnvoi(apP, false)
    + (agRestants > 0 ? '<button type="button" class="gros contour" data-ag="attendre" data-b="exemple_2">' + apTel() + 'Entendre un autre appel</button><p class="note">Il vous reste 1 exemple gratuit.</p>' : '');
  else if (etat === 'payer') { h = '<h1>Vos 2 exemples gratuits sont terminés</h1>' + agForfaits(); }
  else if (etat === 'offre') { agClients = true; h = agForfaits() + '<button type="button" class="gros contour" data-ag="attendre" data-b="exemple_offre">' + apTel() + 'Écouter un exemple gratuit</button>'; } // retour de Stripe sans payer
  else h = '<h1>Attendez un appel du père Noël</h1><p class="exemple">Exemple gratuit</p><p>Il appelle un enfant au hasard, parmi 1 400 prénoms. Lequel?</p>'
    + agAttendre(etat === 'reprendre' ? 'Reprendre l\'appel' : 'Entendre son appel') + '<button type="button" class="gros contour" data-ag="partager">' + AG_PARTAGE + '</button><p class="note">2 exemples gratuits. Montez le volume.</p>';
  apEl('fiche').innerHTML = (info ? '<p id="info" role="status">' + esc(info) + '</p>' : '') + h + dernier;
  if (apEl('ag299')) { agChercher(); if (!apCoupes.offre) { apCoupes.offre = 1; agEtape('offre'); } }
}

// ===== Appel =====
apFiche = function (p, info) { // retour de l'écran d'appel
  agDemande++;
  if (apPhase !== 'repos') apAller('repos');
  if (apMessage && apFaits[p.id]) { if (!agFinis[p.id]) { agFinis[p.id] = 1; agLocal++; } agRestants = Math.min(agRestants, 2 - agLocal); agFiche('fini'); } else agFiche(apMessage ? 'reprendre' : '', info);
};
// TJ-392 : écran d'appel et décompte de 5 s ; l'appel est chargé pendant ce temps. Un toucher dans la page débloque le son (iPhone).
var AG_DECOMPTE = 5;
apLancer = function () {
  var d = ++agDemande, chargement;
  if (!agRejoue && (!apP || apFaits[apP.id])) { apP = { id: '', nom: '' }; apMessage = null; }
  apAller('attente'); apJouer(AP_SONS.silence, true);
  apEl('apNom').hidden = apEl('apLieu').hidden = false;
  agSonne = Date.now() + AG_DECOMPTE * 1000;
  function tic() { var r = Math.ceil((agSonne - Date.now()) / 1000); apEl('apEtat').textContent = 'Le père Noël ouvre son grand livre…\n' + (r > 0 ? 'Appel dans ' + r + ' s' : 'Un instant…'); return r <= 0; }
  tic(); apHorloge = setInterval(tic, 250);
  chargement = apMessage ? Promise.resolve() : apSignaler().then(function () { return appelApi('/appel-gratuit?visiteur=' + VISITEUR); }).then(function (r) {
    if (d !== agDemande) return;
    if (r.statut === 402) { agRestants = 0; agClients = !!r.j.appelClients; apSon.pause(); apAller('repos'); agDemande++; agFiche('payer'); return; }
    if (!r.ok) throw new Error(r.j.message || '');
    var s = atob(r.j.mp3), o = new Uint8Array(s.length), i;
    for (i = 0; i < s.length; i++) o[i] = s.charCodeAt(i);
    apP = { id: r.j.id, nom: r.j.nom };
    apLien(apP).catch(function () {});
    apMessage = { id: r.j.id, url: URL.createObjectURL(new Blob([o], { type: 'audio/mpeg' })), pauses: r.j.pauses, version: r.j.version };
  });
  chargement.then(function () {
    if (d !== agDemande) return;
    clearInterval(apHorloge); apHorloge = setInterval(function () { if (tic()) apSonner(); }, 250);
  }).catch(function () { if (d === agDemande) apQuitter('Pas de connexion. Réessayez.'); });
};
// Arrivé par un lien, sans toucher : la sonnerie peut être bloquée. L'écran sonne quand même ; toucher l'écran ou « Répondre » lance le son.
apLire = function () {
  var p = apSon.play();
  if (p && p.catch) p.catch(function (err) { if ((!err || err.name !== 'AbortError') && apPhase === 'parle') apPause(); });
};
apEcran.addEventListener('click', function (e) { if ((apPhase === 'attente' || apPhase === 'sonne') && apSon.paused && !e.target.closest('button')) apLire(); });
// Terminé ou raccroché : la page rouge revient toute seule
function agRetour() { setTimeout(function () { if (apPhase === 'termine' || apPhase === 'coupe') apQuitter(''); }, 1200); }
apSon.addEventListener('ended', agRetour);
apEl('apNon').addEventListener('click', agRetour);
// Fins d'appel gardées à part : ne jamais les mêler à celles des forfaits payés (pn_appels_finis)
apAttente = function () { try { return JSON.parse(localStorage.getItem('pn_gratuits_finis')) || []; } catch (e) { return []; } };
apGarderAttente = function (l) { try { localStorage.setItem('pn_gratuits_finis', JSON.stringify(l)); } catch (e) {} };
apSignaler = function () {
  return Promise.all(apAttente().map(function (x) {
    return appelApi('/appel-gratuit/fin', { visiteur: VISITEUR, prenom: x.split('|')[0] }).then(function (r) {
      if (!r.ok) return;
      apGarderAttente(apAttente().filter(function (y) { return y !== x; }));
      agRestants = r.j.restants; agClients = !!r.j.appelClients;
    }).catch(function () {});
  }));
};
apEl('apOui').addEventListener('click', function () { if (apPhase === 'parle' && !apCoupes['note' + apP.id]) { apCoupes['note' + apP.id] = 1; agEtape('ecoute', 'appel_gratuit'); } });

document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-ag],[data-forfait],[data-ap="envoyer"]') : null, f, avant;
  if (!b) return;
  if (b.getAttribute('data-ap')) { apEnvoyer(apP, b); return; }
  if (b.getAttribute('data-ag') === 'reprendre') { agRejoue = true; apLancer(); agNoter('exemple_reprendre'); return; }
  if (b.getAttribute('data-ag') === 'attendre') { agRejoue = false; apLancer(); agNoter(b.getAttribute('data-b')); return; }
  if (b.getAttribute('data-ag') === 'partager') { agPartager(b); return; }
  if (b.getAttribute('data-ag') === 'nom') {
    agNom = agNoms.filter(function (p) { return p.id === b.getAttribute('data-id'); })[0]; agTexte = agNom.nom; apEl('ag299').value = agTexte; agChercher(); return;
  }
  f = b.getAttribute('data-forfait'); avant = b.innerHTML;
  if (!agNom) { // jamais de paiement sans savoir que le prénom existe
    apEl('agErr').textContent = !agTexte.trim() ? 'Écrivez d\'abord son prénom.' : agNoms && agNoms.length ? 'Choisissez son prénom dans la liste. S\'il n\'y est pas, il n\'est pas encore offert.' : 'Un instant, la liste des prénoms arrive.';
    apEl('ag299').focus(); return;
  }
  b.disabled = true; b.textContent = 'Ouverture du paiement…';
  function remettre(m) { b.disabled = false; b.innerHTML = avant; apEl('agErr').textContent = m; }
  appelApi('/paiement', { forfait: f, prenom: agNom.id, page: 'appel', bouton: f === 'appel' ? 'exemple_appel' : 'exemple_forfait', visiteur: VISITEUR }).then(function (r) { if (r.j.url) location.href = r.j.url; else remettre(r.j.message || 'Paiement indisponible. Réessayez.'); })
    .catch(function () { remettre('Pas de connexion. Réessayez.'); });
});
if (/[?&]offre=1/.test(location.search)) { agFiche('offre'); apSignaler(); } else apLancer(); // apLancer signale aussi les fins en attente
