// TJ-365 : attendre un appel gratuit du père Noël, avec un prénom tiré au hasard par le serveur ; deux par téléphone, puis les forfaits.
// L'écran d'appel vient de appel.js ; les fonctions liées à la fiche du dictionnaire sont remplacées ici.
var agDemande = 0, agRestants = 2, agFinis = {}, agClients = false, agSonne = 0, agLocal = 0;
var AG_LIEN = 'https://monperenoel.ca/appel-gratuit.html?utm_source=facebook-appel';
var AG_FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z"/></svg>';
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
function agPartage() { return '<a class="gros fb" data-ag="partage" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(AG_LIEN) + '">' + AG_FB + 'Partager sur Facebook</a>'; }
function agNoter(geste) { appelApi('/etape', { type: 'appel', son: geste, prenomId: apP && apP.id || '', visiteur: VISITEUR }).catch(function () {}); }
function agAttendre(t) { return '<button type="button" class="gros" data-ag="attendre">' + apTel() + t + '</button>'; }
function agForfaits() {
  // Avant le 25 décembre (heure du Québec), un forfait donne deux appels par prénom : avant et après Noël (TJ-360)
  var deux = Date.now() < Date.UTC(2026, 11, 25, 5), quoi = deux ? 'Les appels' : 'L\'appel';
  return '<p>' + (agClients ? 'Avec un forfait, le père Noël appelle <b>votre</b> enfant par son prénom.' : 'Débloquez 50 messages du père Noël avec le prénom de <b>votre</b> enfant :') + '</p>'
    + [['un', '1 prénom', '9,99 $', 'pour 1 prénom'], ['trois', '3 prénoms', '14,99 $', 'pour chacun des 3 prénoms'], ['illimite', 'Illimité, 1 an', '19,99 $', 'pour tous les prénoms']].map(function (f) {
      return '<button type="button" class="forfait" data-forfait="' + f[0] + '"><span>' + f[1] + (agClients ? '<small>' + quoi + ' + 50 messages ' + f[3] + '</small>' : '') + '</span><b>' + f[2] + '</b></button>'; }).join('')
    + (agClients ? '<p class="lien">🔗 À envoyer à un proche par un lien' + (deux ? '<br>📞 Un appel avant Noël, un autre dès le 25 décembre' : '') + '</p>' : '')
    + '<p class="note">Paiement unique par Stripe, sans abonnement.</p>';
}
function agFiche(etat, info) {
  var n = apP ? esc(apP.nom) : '', h, dernier = '<p class="note">Appel simulé à l\'écran, pas un vrai appel téléphonique. Voix de synthèse.</p>';
  if (etat === 'fini') h = '<h1>Le père Noël a parlé à ' + n + '!</h1><p class="exemple">Exemple avec un prénom au hasard</p>' + apEnvoi(apP, false) + agPartage()
    + (agRestants > 0 ? '<button type="button" class="gros contour" data-ag="attendre">' + apTel() + 'Attendre un autre appel</button><p class="note">Il vous reste 1 exemple gratuit.</p>' : '<h2 style="margin-top:26px">Et pour votre enfant?</h2>' + agForfaits());
  else if (etat === 'payer') { h = '<h1>Vos 2 exemples gratuits sont terminés</h1>' + agForfaits() + agPartage(); agEtape('offre'); }
  else h = '<h1>Attendez un appel du père Noël</h1><p class="exemple">Exemple gratuit</p><p>Il appelle un enfant au hasard, parmi 1 400 prénoms. Lequel?</p>'
    + agAttendre(etat === 'reprendre' ? 'Reprendre l\'appel' : 'Attendre son appel') + '<p class="note">2 exemples gratuits. Montez le volume.</p>' + agPartage();
  apEl('fiche').innerHTML = (info ? '<p id="info" role="status">' + esc(info) + '</p>' : '') + h + dernier;
}

// ===== Appel =====
apFiche = function (p, info) { // retour de l'écran d'appel
  agDemande++;
  if (apPhase !== 'repos') apAller('repos');
  if (apMessage && apFaits[p.id]) { if (!agFinis[p.id]) { agFinis[p.id] = 1; agLocal++; } agRestants = Math.min(agRestants, 2 - agLocal); agFiche('fini'); } else agFiche(apMessage ? 'reprendre' : '', info);
};
// Le toucher débloque le son tout de suite (iPhone) ; l'appel est chargé pendant l'attente
apLancer = function () {
  var d = ++agDemande, chargement;
  if (!apP || apFaits[apP.id]) { apP = { id: '', nom: '' }; apMessage = null; }
  apAller('attente'); apJouer(AP_SONS.silence, true);
  apEl('apEtat').textContent = 'Le père Noël ouvre son grand livre…\nGardez le téléphone près de vous';
  agSonne = Date.now() + 5000 + Math.random() * 5000;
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
    apHorloge = setInterval(function () { if (Date.now() >= agSonne) apSonner(); }, 250);
  }).catch(function () { if (d === agDemande) apQuitter('Pas de connexion. Réessayez.'); });
};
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
  if (b.getAttribute('data-ag') === 'attendre') { apLancer(); agNoter('attente'); return; }
  if (b.getAttribute('data-ag') === 'partage') { agEtape('facebook'); return; }
  f = b.getAttribute('data-forfait'); avant = b.innerHTML;
  b.disabled = true; b.textContent = 'Ouverture du paiement…';
  function remettre(m) { b.disabled = false; b.innerHTML = avant; var n = b.parentNode.querySelector('.note'); if (n) n.textContent = m; }
  appelApi('/paiement', { forfait: f, visiteur: VISITEUR }).then(function (r) { if (r.j.url) location.href = r.j.url; else remettre(r.j.message || 'Paiement indisponible. Réessayez.'); })
    .catch(function () { remettre('Pas de connexion. Réessayez.'); });
});
agFiche('');
apSignaler();
