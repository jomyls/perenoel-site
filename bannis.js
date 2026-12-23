// TJ-351 : mots qui ne sont pas des prénoms. Pas de promesse d'ajout et rien dans les stats.
// Mot exact seulement (accents, majuscules et lettres étirées ignorés : « Cacaaaa » = « caca »),
// pour ne jamais refuser un vrai prénom qui ressemble. Ne pas y mettre un mot porté comme prénom (Dick, Fanny, Gay, Randy).
var MOTS_BANNIS = (
  'caca pipi pet pets prout prouts crotte crottes merde merdes marde mardeux chier chiotte chiottes toilette toilettes vomi morve ' +
  'fesse fesses cul culs trouduc anus zizi zizis zezette penis bite bites graine graines pissette quequette queue vagin vulve plotte plottes noune ' +
  'chatte couille couilles gosses boules teton tetons nichon nichons totons seins boobs sexe sexy porn porno sodomie ejaculation sperme ' +
  'con cons conne connes connard connards connasse salope salopes salaud pute putes putain guidoune batard batards encule encules enculer ' +
  'niquer nique fourrer crosseur branleur branler baise baiser pedo pedophile viol violeur tapette tapettes fif gouine negre negresse ' +
  'tabarnak tabarnac tabarnack tabarnouche calisse caliss calice crisse criss crissement ostie osti hostie esti estie ciboire simonaque viarge maudit ' +
  'idiot idiote imbecile niaiseux niaiseuse cave epais debile mongol mongole cretin cretine stupide stupid idiots nul nulle moron ' +
  'fuck fucks fucker fucking fuckyou motherfucker shit bullshit bitch bitches asshole ass dickhead cock pussy cunt slut whore nigger nigga faggot fag retard poop pee fart penises tits wtf ' +
  'hitler nazi satan diable zombie monstre ' +
  'test tests testing asdf asdfg qwerty azerty abc abcd blabla bla haha hahaha lol mdr allo bonjour hello rien personne patate'
).split(' ');
function motBanni(texte) {
  var mots = String(texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(.)\1{2,}/g, '$1').split(/[^a-z]+/);
  for (var i = 0; i < mots.length; i++) if (mots[i] && MOTS_BANNIS.indexOf(mots[i]) >= 0) return true;
  return false;
}
