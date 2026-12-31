/** Sport, greffé dans une copie de CSTV Web. Tout le code de la fonction est ici ; le bundle ne contient que des appels à `SPORT`. */
(() => {
'use strict';
const JOUR = 86400, MARGE = 120, BASE = 'cstv-bxx4361-web';
const sec = () => Date.now() / 1000;
const fold = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/* Règles de lecture du guide et de regroupement, reprises telles quelles du miroir B01 (b01/build-819b7a2886/b01.js). */
const COMPETITIONS = [
  ['Ligue des champions', 'football', /\b(ligue des champions|champions league|liga de campeones|ucl)\b/], ['Ligue Conférence', 'football', /\b(conference league|ligue (europa )?conference)\b/], ['Ligue Europa', 'football', /\b(ligue europa|europa league|uel)\b/],
  ['Ligue 1', 'football', /\bligue 1\b/], ['Ligue 2', 'football', /\bligue 2\b/], ['National', 'football', /\bnational (1|2|foot\w*)\b/], ['Premier League', 'football', /\b(premier league|epl)\b/], ['Championship', 'football', /\bchampionship\b/], ['LaLiga', 'football', /\b(la ?liga|liga ea sports|liga espagnole)\b/], ['Serie A', 'football', /\bserie a\b/], ['Bundesliga', 'football', /\bbundesliga\b/], ['Eredivisie', 'football', /\beredivisie\b/], ['Liga Portugal', 'football', /\bliga portugal\b/], ['Süper Lig', 'football', /\bsuper lig\b/], ['Saudi Pro League', 'football', /\bsaudi (pro )?league\b/], ['MLS', 'football', /\bmls\b/],
  ['Coupe de France', 'football', /\bcoupe de france\b/], ['FA Cup', 'football', /\bfa cup\b/], ['Carabao Cup', 'football', /\b(carabao cup|efl cup|league cup)\b/], ['Copa del Rey', 'football', /\bcopa del rey\b/], ['Coppa Italia', 'football', /\bcoppa italia\b/], ['DFB-Pokal', 'football', /\bdfb pokal\b/], ['Supercoupe', 'football', /\b(supercoupe|trophee des champions|supercopa|supercoppa|super cup)\b/],
  ['Coupe d’Afrique', 'football', /\b(coupe d afrique|can 20\d\d|africa cup|afcon)\b/], ['Ligue des nations', 'football', /\b(ligue des nations|nations league)\b/], ['Coupe du monde', '', /\b(coupe du monde|world cup|mundial|mondial)\b/], ['Euro', '', /\b(uefa euro|euro 20\d\d|championnat d europe)\b/], ['Match amical', 'football', /\b(match amical|friendly|amistoso)\b/],
  ['Top 14', 'rugby', /\btop 14\b/], ['Pro D2', 'rugby', /\bpro d ?2\b/], ['Champions Cup', 'rugby', /\bchampions cup\b/], ['Challenge Cup', 'rugby', /\bchallenge cup\b/], ['Six Nations', 'rugby', /\b(six nations|6 nations)\b/], ['Rugby Championship', 'rugby', /\brugby championship\b/], ['Super Rugby', 'rugby', /\bsuper rugby\b/],
  ['NBA', 'basket', /\bnba\b/], ['WNBA', 'basket', /\bwnba\b/], ['Euroligue', 'basket', /\b(euroligue|euroleague)\b/], ['Betclic Élite', 'basket', /\bbetclic elite\b/], ['Starligue', 'handball', /\bstarligue\b/], ['NFL', 'football américain', /\bnfl\b/], ['NHL', 'hockey', /\bnhl\b/], ['MLB', 'baseball', /\bmlb\b/],
  ['Roland-Garros', 'tennis', /\broland garros\b/], ['Wimbledon', 'tennis', /\bwimbledon\b/], ['US Open', 'tennis', /\bus open\b/], ['Open d’Australie', 'tennis', /\b(open d australie|australian open)\b/], ['ATP', 'tennis', /\batp\b/], ['WTA', 'tennis', /\bwta\b/], ['Coupe Davis', 'tennis', /\b(coupe davis|davis cup)\b/],
];
const SPORTS = [['football américain', /\b(football americain|american football)\b/], ['basket', /\bbasket(ball)?\b/], ['tennis', /\btennis\b/], ['rugby', /\brugby\b/], ['handball', /\bhand(ball)?\b/], ['volley', /\bvolley(ball)?\b/], ['hockey', /\bhockey\b/], ['baseball', /\bbaseball\b/], ['football', /\b(foot|football|futbol|soccer|calcio|fussball)\b/]];
/** Noms courants d'une même équipe d'un guide à l'autre. Le premier est celui qu'on affiche. */
const EQUIPES = `Paris SG=psg,paris sg,paris saint germain,paris st germain,paris|Marseille=om,o marseille,olympique de marseille,olympique marseille,marseille|Lyon=ol,o lyon,olympique lyonnais,lyon|Monaco=as monaco,monaco,asm|Lille=losc,losc lille,lille|Nice=ogc nice,ogcn,nice|Lens=rc lens,racing club de lens,lens|Rennes=stade rennais,rennes,stade rennais fc|Strasbourg=rc strasbourg,racing club de strasbourg,strasbourg|Nantes=fc nantes,nantes|Brest=stade brestois,stade brestois 29,brest|Saint-Étienne=as saint etienne,asse,saint etienne|Montpellier=montpellier hsc,montpellier|Toulouse=toulouse fc,tfc,stade toulousain,toulouse|Bordeaux=girondins de bordeaux,girondins,bordeaux|Reims=stade de reims,reims|Metz=fc metz,metz|Lorient=fc lorient,lorient|Le Havre=le havre ac,hac,le havre|Auxerre=aj auxerre,auxerre|Angers=angers sco,sco angers,angers
Real Madrid=real madrid,r madrid|Barcelone=fc barcelona,fc barcelone,barca,barcelona,barcelone|Atlético Madrid=atletico madrid,atletico de madrid,atl madrid,atletico|Séville=sevilla,seville,fc seville,sevilla fc|Athletic Bilbao=athletic bilbao,athletic club,athletic|Real Sociedad=real sociedad,r sociedad|Betis=real betis,betis|Valence=valencia,valence,valencia cf|Villarreal=villarreal,villarreal cf
Manchester United=manchester united,manchester utd,man utd,man united,man u|Manchester City=manchester city,man city|Liverpool=liverpool,liverpool fc|Arsenal=arsenal,arsenal fc|Chelsea=chelsea,chelsea fc|Tottenham=tottenham,tottenham hotspur,spurs|Newcastle=newcastle,newcastle united,newcastle utd|Aston Villa=aston villa|West Ham=west ham,west ham united|Nottingham Forest=nottingham forest,nottm forest,nottingham|Wolverhampton=wolverhampton,wolves,wolverhampton wanderers|Brighton=brighton,brighton hove albion,brighton and hove albion|Leicester=leicester,leicester city|Everton=everton,everton fc
Bayern Munich=bayern munich,bayern munchen,fc bayern,bayern,fc bayern munchen|Dortmund=borussia dortmund,bvb,dortmund,bor dortmund|Leverkusen=bayer leverkusen,leverkusen,bayer 04 leverkusen|Leipzig=rb leipzig,leipzig|Mönchengladbach=borussia monchengladbach,monchengladbach,gladbach,bor monchengladbach|Francfort=eintracht frankfurt,eintracht francfort,francfort,frankfurt
Juventus=juventus,juventus turin,juve|Inter Milan=inter,inter milan,internazionale,inter de milan|AC Milan=ac milan,milan ac,milan|Naples=napoli,naples,ssc napoli|AS Rome=as roma,roma,as rome,rome|Lazio=lazio,lazio rome,ss lazio|Atalanta=atalanta,atalanta bergame,atalanta bergamo|Benfica=benfica,benfica lisbonne,sl benfica|Porto=fc porto,porto|Sporting=sporting,sporting cp,sporting clube de portugal,sporting clube portugal,sporting portugal,sporting lisbonne|Ajax=ajax,ajax amsterdam|PSV=psv,psv eindhoven|Bruges=club brugge,bruges,fc bruges,club bruges
France=france,francia,frankreich|Allemagne=allemagne,germany,alemania,deutschland,germania|Espagne=espagne,spain,espana,spanien,spagna|Angleterre=angleterre,england,inglaterra,inghilterra|Italie=italie,italy,italia,italien|Portugal=portugal|Belgique=belgique,belgium,belgica,belgien,belgio|Pays-Bas=pays bas,netherlands,holland,paises bajos,niederlande,olanda|Croatie=croatie,croatia,croacia|Suisse=suisse,switzerland,suiza,schweiz|Brésil=bresil,brazil,brasil|Argentine=argentine,argentina|Maroc=maroc,morocco,marruecos|Algérie=algerie,algeria,argelia|Sénégal=senegal|Côte d’Ivoire=cote d ivoire,ivory coast|Tunisie=tunisie,tunisia,tunez|États-Unis=etats unis,usa,united states,estados unidos|Écosse=ecosse,scotland,escocia|Irlande=irlande,ireland,irlanda|Pays de Galles=pays de galles,wales,gales|Afrique du Sud=afrique du sud,south africa,sudafrica|Nouvelle-Zélande=nouvelle zelande,new zealand,nueva zelanda|Australie=australie,australia|Turquie=turquie,turkey,turquia,turkiye|Pologne=pologne,poland,polonia
Racing 92=racing 92|Stade français=stade francais,stade francais paris|La Rochelle=stade rochelais,la rochelle|Clermont=asm clermont,clermont,asm clermont auvergne|Toulon=rc toulon,rct,toulon`;
const ALIAS = new Map(EQUIPES.split(/[|\n]/).flatMap(x => { const [nom, l] = x.split('='); return l.split(',').map(a => [a, nom]); }));
const RESUME = /\b(resumes?|highlights?|resumen|temps forts|best of|les buts|goals?|debrief|zusammenfassung|sintesi)\b/, REDIFF = /\b(rediff(usion)?|replay|encore|repeticion|repeat|retro|classics?|wiederholung|replica)\b/;
const MAG = /\b(journal|meteo|magazine|mag|avant match|apres match|pre match|post match|studio|multiplex|zapping|plateau|emission|talk|show|news|infos?|jt|etape|episode|saison|manche|essais libres|practice|semaine|teleachat|documentaire|histoire|legendes?|matinale|club house|conference de presse|tirage)\b/;
const BRUIT = /^(\d+|(les |la |le )?(quarts?|huitiemes?|seiziemes?|demi|petite)?( de)? ?finales?( (aller|retour))?|demi finales?|(\d+ ?e?|premiere|derniere) journee|journee \d+|j ?\d+|(match ?)?day \d+|jornada \d+|round (of )?\d+|\d+ ?(er|e|eme) tour|phase (de|a).*|play ?offs?|barrages?|groupe \w|group \w|aller|retour|en direct|direct|live|hd|fhd|4k|vf|vo|inedit|sports?|saison .*|20\d\d( 20\d\d)?|match \d+|game \d+|test match|amical)$/;
const CATEGORIE = [['jeunes', /\bu ?(1\d|2[0-3])\b|\b(espoirs|juniors?|youth|primavera)\b/], ['féminines', /\b(feminines?|women|wom|femenin[ao]|frauen|femminile|dames)\b/], ['réserve', /\b(reserves?|equipe b)\b/]];
/** Un score, ou un verbe qui raconte la fin. */
const SCORE = /(?<![\d:/h.])\d{1,3}\s?[-–]\s?\d{1,3}(?![\d:/h]|[.-]\d|\s?(e|eme|er|ere|re|nd|th|h|j)\b|\p{L})/iu;
const PARLANT = /\b(victoires?|vainqueurs?|gagne\w*|remporte\w*|bat|battu\w*|bate|s impose\w*|renvers\w+|arrach\w+|exploit|qualifi(?!cations?\b)\w+|scores?|elimin\w+|defaites?|sacres?|sacree?s?|championn?e?s? du monde|humili\w+|ecras\w+|corrige\w*|wins?|won|beats?|beaten|defeats?|gana|gano|vence\w*|remontada|tirs au but|prolongations?|penalties)\b/;
const parlant = t => SCORE.test(t) || PARLANT.test(fold(t));

const norm = s => fold(s).replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte');
const OUTILS = new Set('fc cf sc ac as afc ssc rc us sv vfl vfb tsg bk if fk nk sk cd ud rcd ogc club stade the le la les de du des el los'.split(' '));
/** Un camp : nom affiché, clé si l'équipe est connue, mots utiles sinon. */
function equipe(brut) {
  const n = norm(brut), nom = ALIAS.get(n) ?? ALIAS.get(n.split(' ').filter(m => !/^(fc|cf|sc|afc)$/.test(m)).join(' '));
  if (nom) return {brut, nom, connu: true, cle: norm(nom), mots: norm(nom).split(' ')};
  const tous = n.split(' ').filter(Boolean), utiles = tous.filter(m => !OUTILS.has(m)), mots = utiles.length ? utiles : tous;
  return {brut, nom: brut, connu: false, cle: mots.join(' '), mots};
}
const debarrasse = s => s.replace(/["«»“”]/g, ' ').replace(/\b(en direct|direct|live|replay|rediffusion|rediff|rediff\.|in[ée]dit|hd|uhd|4k)\b/gi, ' ').replace(/\b\d{1,2}\s?[h:]\s?\d{2}\b/g, ' ').replace(/\b(u ?(?:1\d|2[0-3])|f[ée]minines?|women|femenino|femenina|frauen)\b/gi, ' ').replace(/\s\d$/, ' ').replace(/^[\s\-–—.,/]+|[\s\-–—.,/]+$/g, '').replace(/\s+/g, ' ').trim();
const compet = f => COMPETITIONS.find(c => c[2].test(f));
const bruit = s => { const f = fold(s); if (!f || BRUIT.test(f)) return true; const reste = COMPETITIONS.reduce((r, c) => r.replace(c[2], ' '), SPORTS.reduce((r, x) => r.replace(x[1], ' '), f)).replace(/\b(masculin|messieurs|simple|championnat|de|d|du|la|le|uber eats|mcdonald s|mcdonalds|bkt|ea sports|uefa|direct|live|en)\b/g, ' ').trim(); return !reste || BRUIT.test(reste); };
const campOk = s => { const f = fold(s); return f.length >= 2 && s.length <= 42 && f.split(' ').length <= 6 && /[a-z]{2}/.test(f) && !MAG.test(f) && !bruit(s); };
const FORT = /\s+(?:vs|v|contre|x|@)\s+|\s*\/\s*|\s+\(?\d{1,3}\s?[-–]\s?\d{1,3}\)?\s+/i, FAIBLE = /\s+[-–—]\s+/;
/** Cherche « un camp contre un autre » dans un titre ou une première phrase. */
function camps(texte) {
  const t = String(texte).replace(/\bvs?\./gi, m => m.slice(0, -1)).replace(/\bSt\.\s/g, 'St ').replace(/[([][^)\]]*[)\]]/g, ' ');
  for (const bout of t.split(/\s*[|;•]\s*|\s*:\s+|\s+:\s*|(?<=[\p{L}\d]{3}|\d)\.\s+|,\s+|!\s*/u)) {
    const pieces = bout.split(FAIBLE).map(x => x.trim()).filter(Boolean);
    for (const p of pieces) { const c = p.split(FORT).map(debarrasse); if (c.length === 2 && c.every(campOk)) return {c, fort: true}; }
    const c = pieces.map(debarrasse).filter(x => !bruit(x)); if (c.length === 2 && c.every(campOk)) return {c, fort: false};
    const sigles = bout.trim().match(/^([A-ZÉ]{2,5})[-–]([A-ZÉ]{2,5})$/); if (sigles) return {c: [sigles[1], sigles[2]], fort: false};
  }
  return null;
}
/** Lit un programme. `null` : ce n'est pas une rencontre, ou c'est un résumé, qui raconterait le score.
 * `strict` : chaîne qui n'est pas de sport ; un film « X contre Y » n'y devient pas un match. */
function lire(p, ch, strict = false) {
  const duree = p.to - p.from; if (!(duree >= 2400 && duree <= 25200)) return null;
  const titre = String(p.t ?? ''), ft = fold(titre), resume = String(p.plot ?? '').slice(0, 220), tout = ft + ' ' + fold(resume);
  if (RESUME.test(ft) || /\b(avant|apres|pre|post) match\b/.test(ft)) return null;
  const comp = compet(ft) ?? compet(tout), sport = SPORTS.find(s => s[1].test(ft))?.[0] || comp?.[1] || SPORTS.find(s => s[1].test(tout))?.[0] || '';
  let r = camps(titre); if (!r && (compet(ft) || SPORTS.some(s => s[1].test(ft)))) r = camps(resume);
  if (!r) return null;
  const e = r.c.map(equipe), sur = comp || sport || e.every(x => x.connu) || (e.some(x => x.connu) && duree >= 4500);
  if ((!r.fort && !sur) || e[0].cle === e[1].cle) return null;
  if (strict && !comp && !sport && (!e.every(x => x.connu) || MAG.test(tout))) return null;
  // « Coup d'envoi à 21h » dans la description vaut mieux que l'heure du programme, qui compte l'avant-match.
  const ce = fold(resume).match(/coup d envoi (?:a |prevu a )?(\d{1,2})(?: ?h ?| )(\d\d)?/); let annonce = p.from, precis = false;
  if (ce) { const d = new Date(p.from * 1000); d.setHours(+ce[1], +(ce[2] ?? 0), 0, 0); const x = d.getTime() / 1000; if (x >= p.from && x <= p.from + 5400) { annonce = x; precis = true; } }
  return {uid: ch + '@' + p.from, ch, p, titre, de: p.from, a: p.to, annonce, precis, redif: REDIFF.test(ft), sport, comp: comp?.[0] ?? '', cat: CATEGORIE.find(c => c[1].test(ft))?.[0] ?? '', e};
}
/** 1 : même camp. Entre 0 et 1 : les noms se ressemblent, sans preuve. */
function proche(a, b, sport) {
  if (a.cle === b.cle) return 1; if (a.connu && b.connu) return 0;
  const x = a.mots, y = b.mots, nom = m => m.at(-1);
  if (sport === 'tennis' && nom(x) === nom(y)) { const i = x.length > 1 ? x[0][0] : '', j = y.length > 1 ? y[0][0] : ''; return !i || !j || i === j ? 1 : 0; }
  const pareil = (m, n) => m === n || (m.length >= 4 && n.length >= 4 && (m.startsWith(n) || n.startsWith(m))), c = x.filter(m => m.length > 1 && y.some(n => pareil(m, n))).length;
  return !c ? 0 : c === x.length && c === y.length ? .95 : .3 + .4 * c / Math.min(x.length, y.length);
}
function regard(a, b) { const s = a.sport || b.sport, d = [proche(a.e[0], b.e[0], s), proche(a.e[1], b.e[1], s)], c = [proche(a.e[0], b.e[1], s), proche(a.e[1], b.e[0], s)]; return Math.min(...c) > Math.min(...d) || (Math.min(...c) === Math.min(...d) && c[0] + c[1] > d[0] + d[1]) ? c : d; }
const heure = s => new Date(s * 1000).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
/** Trois indices : participants, compétition, horaire. Un doute n'est jamais fusionné tout seul. */
function comparer(a, b) {
  const non = {verdict: 'different', redif: false};
  if (b.de >= a.de + 2 * JOUR || a.de >= b.de + 2 * JOUR || a.cat !== b.cat || (a.sport && b.sport && a.sport !== b.sport) || (a.comp && b.comp && a.comp !== b.comp)) return non;
  const ecart = Math.abs(b.annonce - a.annonce), ensemble = a.de < b.a && b.de < a.a, redif = !ensemble && b.de >= a.a - 60;
  if ((!ensemble && !redif) || (a.precis && b.precis && ensemble && ecart > 900)) return non;
  const bas = Math.min(...regard(a, b)); if (!bas) return non;
  return {verdict: bas >= .9 && (redif ? b.redif || (a.comp && a.comp === b.comp) : ecart <= 5400) ? 'meme' : 'incertain', redif};
}
/** Le même jugement, en toutes lettres, seulement pour l'écran. */
function raisons(a, b) {
  const memes = Math.min(...regard(a, b)) >= .9, noms = b.e.map(x => x.brut).join(' / '), min = Math.round(Math.abs(b.annonce - a.annonce) / 60), redif = b.de >= a.a - 60;
  return [['Participants', memes ? 'Oui' : 'Proche', memes ? `« ${noms} » : les deux mêmes camps` : `« ${noms} » ressemble, sans certitude`], ['Compétition', a.comp && b.comp ? 'Oui' : 'Inconnu', a.comp && b.comp ? b.comp : 'Non précisée par une des deux chaînes'],
    redif ? ['Horaire', 'Rediffusion', `${heure(b.de)}, après la rencontre`] : ['Horaire', min <= 90 ? 'Oui' : 'Proche', min ? `${heure(b.de)}, ${min} min d’écart` : `${heure(b.de)}, même horaire`]];
}
const richesse = l => (l.redif ? 0 : 8) + (l.precis ? 4 : 0) + (l.comp ? 2 : 0) + l.e.filter(x => x.connu).length;
const cleDe = l => [...l.e.map(x => x.cle).sort(), l.cat, new Date(l.annonce * 1000).toLocaleDateString('fr-CA')].filter(Boolean).join('_').replace(/ /g, '-');
/** Le résultat ne dépend pas de l'ordre d'arrivée. `choix` : réponses données aux cas douteux. */
function regrouper(lectures, choix = {}) {
  const lus = [...lectures].sort((a, b) => a.redif - b.redif || a.de - b.de - (richesse(a) - richesse(b)) * 1e-3 || (a.uid < b.uid ? -1 : 1)), groupes = [], index = new Map();
  const ranger = (g, l) => { for (const m of l.e.flatMap(x => x.mots)) { const k = m.slice(0, 4), s = index.get(k); if (s) s.add(g); else index.set(k, new Set([g])); } };
  const voisins = l => { const s = new Set(); for (const m of l.e.flatMap(x => x.mots)) for (const g of index.get(m.slice(0, 4)) ?? []) s.add(g); return [...s]; };
  const ouvrir = l => { const g = {cle: cleDe(l), tete: l, membres: [l], redifs: [], doutes: [], confirmes: []}; groupes.push(g); ranger(g, l); return g; };
  const joindre = (g, l, c) => { (c.redif ? g.redifs : g.membres).push(l); ranger(g, l); if (!g.tete.comp && l.comp) g.comp = l.comp; };
  const reste = [];
  for (const l of lus) {
    // Compatible avec TOUS les membres : un maillon intermédiaire ne relie pas deux rencontres.
    const vus = []; for (const g of voisins(l)) { const c = comparer(g.tete, l); if (c.verdict === 'different') continue; const tous = g.membres.map(m => (m === g.tete ? c : comparer(m, l))); if (tous.every(x => x.verdict !== 'different')) vus.push({g, c, tous}); }
    const sur = vus.find(x => x.c.verdict === 'meme') ?? vus.find(x => x.tous.some(c => c.verdict === 'meme'));
    if (sur) joindre(sur.g, l, sur.c.verdict === 'meme' ? sur.c : sur.tous.find(c => c.verdict === 'meme')); else if (vus.length) reste.push(l); else ouvrir(l);
  }
  for (const l of reste) {
    const x = voisins(l).map(g => ({g, c: comparer(g.tete, l)})).find(x => x.c.verdict !== 'different'), dit = x && choix[l.uid + '>' + x.g.cle];
    if (x && (dit === 'oui' || x.c.verdict === 'meme')) { joindre(x.g, l, x.c); if (dit === 'oui') x.g.confirmes.push(l.uid); }
    else { ouvrir(l); if (x && dit !== 'non') x.g.doutes.push(l); }
  }
  for (const g of groupes) {
    const t = g.tete, precis = g.membres.find(m => m.precis), n = g.membres.map(m => m.e).flat();
    g.comp ??= t.comp; g.cat = t.cat; g.sport = g.membres.find(m => m.sport)?.sport ?? ''; g.e = t.e.map(x => (x.connu ? x : n.find(y => y.connu && proche(x, y, g.sport) >= .9) ?? x));
    g.debut = precis?.annonce ?? Math.max(...g.membres.map(m => m.annonce)); g.fin = Math.max(...g.membres.map(m => m.a));
    // Domicile en premier : l'ordre annoncé par la majorité des chaînes.
    if (g.membres.filter(m => proche(m.e[0], g.e[1], g.sport) > proche(m.e[0], g.e[0], g.sport)).length * 2 > g.membres.length) g.e = [g.e[1], g.e[0]];
    g.titre = g.e.map(x => x.nom).join(' – ');
  }
  return groupes.sort((a, b) => a.debut - b.debut || (a.cle < b.cle ? -1 : 1));
}
const titreSur = (l, sansSpoiler) => (sansSpoiler && parlant(l.titre) ? l.e.map(x => x.nom).join(' – ') + ' (titre masqué)' : l.titre);

/* --- Chaînes du catalogue --- */
const INTERTITRE = /^[^\p{L}\p{N}]*$|^\s*[#=*_~•●■◆★☆▬━─═►◄▶◀-]{2,}/u, ADULTE = /adult|xxx|\+\s*18|18\s*\+/i;
const SPORT = /\b(sports?|sportv|spor|foot|football|futbol|soccer|rugby|tennis|ligue [12]|champions league|premier league|la ?liga|bundesliga|serie a|dazn|eurosport|bein|nba|nfl|nhl|mlb|mls|basket|handball|canal foot|rmc sport|l equipe|espn|sky sports?|tnt sports?|deportes?)\b/;
const CODES = {FR: 'FR', VF: 'FR', VFF: 'FR', VFQ: 'FR', VFI: 'FR', QC: 'FR', EN: 'EN', UK: 'EN', US: 'EN', ES: 'ES', LAT: 'ES', DE: 'DE', IT: 'IT', PT: 'PT', NL: 'NL', AR: 'AR', TR: 'TR', PL: 'PL', BE: 'BE', CH: 'CH', CA: 'CA', RO: 'RO', RU: 'RU', MULTI: 'MULTI', VO: 'VO', VOST: 'VO', VOSTFR: 'VO'};
const PAYS = [['FR', /\b(france|francais|francaises?|french)\b/], ['EN', /\b(uk|usa?|united kingdom|england|english|anglais)\b/], ['ES', /\b(spain|espana|espagne|spanish|latino|deportes)\b/], ['DE', /\b(germany|allemagne|deutsch(land)?)\b/], ['IT', /\b(italy|italie|italia)\b/], ['PT', /\b(portugal|brazil|brasil|bresil)\b/], ['NL', /\b(netherlands?|pays bas|holland|nederland)\b/], ['AR', /\b(arab(ic|e|es)?)\b/], ['TR', /\b(turkey|turquie|turkiye|turkish)\b/], ['PL', /\b(poland|pologne|polska)\b/], ['BE', /\b(belgium|belgique|belgie)\b/], ['CH', /\b(switzerland|suisse|schweiz)\b/], ['CA', /\bcanada\b/], ['RO', /\b(romania|roumanie)\b/], ['RU', /\b(russia|russie)\b/]];
const langueCat = n => { const f = fold(n), m = f.split(' ')[0].toUpperCase(); return CODES[m] ?? PAYS.find(p => p[1].test(f))?.[0] ?? ''; };
const LANGUES = {FR: 'Français', EN: 'Anglais', ES: 'Espagnol', DE: 'Allemand', IT: 'Italien', PT: 'Portugais', NL: 'Néerlandais', AR: 'Arabe', TR: 'Turc', PL: 'Polonais', RO: 'Roumain', RU: 'Russe', BE: 'Belgique', CH: 'Suisse', CA: 'Canada', MULTI: 'Multilingue', VO: 'Version originale', '': 'Langue non précisée'};
const nomLangue = l => LANGUES[l] ?? l;
/** Ce que l'on sait vraiment : la langue annoncée par le nom de la chaîne ou de sa catégorie, pas celle du son. */
const CHAINES = {FR: 'française', EN: 'anglaise', ES: 'espagnole', DE: 'allemande', IT: 'italienne', PT: 'portugaise', NL: 'néerlandaise', AR: 'arabe', TR: 'turque', PL: 'polonaise', RO: 'roumaine', RU: 'russe', BE: 'belge', CH: 'suisse', CA: 'canadienne', MULTI: 'multilingue', VO: 'en version originale'};
const langueChaine = l => (!l ? 'chaîne de langue inconnue' : CHAINES[l] ? 'chaîne ' + CHAINES[l] : 'chaîne ' + l);
const estSport = n => SPORT.test(fold(n)) && !ADULTE.test(n);
/** Une chaîne par nom et par langue ; ses variantes (4K, FHD…) partagent le même programme. */
function chainesDe(groupes, cats, noms) {
  const m = new Map(), langues = new Map([...cats].map(c => [c, langueCat(noms.get(c) ?? '')]));
  for (const g of groupes) for (const i of g.all) {
    if (!cats.has(i.c) || i.adult || ADULTE.test(i.t) || ADULTE.test(noms.get(i.c) ?? '') || INTERTITRE.test(i.t)) continue;
    const l = CODES[String(i.l).toUpperCase()] ?? (i.l ? String(i.l).toUpperCase() : langues.get(i.c)), cle = g.f + '|' + l, c = m.get(cle);
    const sport = estSport(noms.get(i.c) ?? '') || estSport(g.main.t);
    if (c) { c.v.push(i); c.sport ||= sport; } else m.set(cle, {cle, g, nom: g.main.t, l, sport, v: [i]});
  }
  return m;
}

/* ================= Meilleure diffusion : langue, stabilité mesurée sur cet appareil, image ================= */
const PRIORITES = {
  equilibre: ['Équilibre', 'La langue d’abord, puis la stabilité et l’image', [45, 35, 20]],
  stable: ['Stabilité', 'Les chaînes qui ont le moins coupé chez vous', [35, 52, 13]],
  image: ['Qualité d’image', 'La meilleure définition, à langue égale', [40, 14, 46]],
};
const RANG = ['SD', '', 'HD', 'HEVC', 'FHD', '3D', 'HDR', '4K'];
const NETTETE = {'4K': 1, HDR: .95, FHD: .85, HEVC: .8, HD: .65, '3D': .6, '': .5, SD: .3};
/** De 0 à 1. Sans mesure : 0,7. Deux essais fictifs évitent qu'un seul échec condamne une chaîne. */
function stabilite(m) {
  if (!m?.n) return .7;
  return .5 * (m.ok + 1.4) / (m.n + 2) + .35 * Math.exp(-m.coup / (m.sec / 3600 + .5) / 3) + .15 * Math.max(0, 1 - (m.delai ?? 3) / 12);
}
/** Classement stable et explicable. `s` : {id, item, l, redif}. */
function classer(liste, {langue = 'FR', priorite = 'equilibre', max = '4K', mesures = {}, pannes = {}, t = sec()} = {}) {
  const [pl, ps, pi] = (PRIORITES[priorite] ?? PRIORITES.equilibre)[2];
  const note = s => {
    const l = s.l === langue ? 1 : s.l === 'MULTI' ? .8 : s.l === '' ? .5 : .2, trop = RANG.indexOf(s.item.q) > RANG.indexOf(max);
    return pl * l + ps * stabilite(mesures[s.item.id]) + pi * (trop ? .1 : NETTETE[s.item.q] ?? .5) - (pannes[s.item.id] > t - JOUR ? 30 : 0) - (s.redif ? 20 : 0);
  };
  return liste.map(s => [s, note(s)]).sort((a, b) => b[1] - a[1] || (a[0].id < b[0].id ? -1 : 1)).map(x => x[0]);
}
if (typeof module === 'object') { module.exports = {lire, comparer, regrouper, parlant, titreSur, chainesDe, classer, stabilite, langueCat, estSport, fold, camps, PRIORITES}; return; }

/* ================= Base à part : jamais dans « cstv-alpha ». Seuls les réglages partent sur le compte, dans leur propre document ================= */
let base = null, ecrit = Promise.resolve();
const ouvre = () => base ??= new Promise((ok, non) => { const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore('data'); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); base = null; }; ok(q.result); }; q.onerror = () => { base = null; non(q.error); }; });
const table = async (mode, f) => { const db = await ouvre(); return new Promise((ok, non) => { const t = db.transaction('data', mode), r = f(t.objectStore('data')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => non(t.error); }); };
/** Avant tout réglage, on ne crée même pas la base. */
const existe = async () => { try { return !!base || (await indexedDB.databases()).some(d => d.name === BASE); } catch { return true; } };
const lis = async k => ((await existe()) ? table('readonly', s => s.get(k)) : undefined);
const garde = (k, v) => { const x = JSON.parse(JSON.stringify(v)); return ecrit = ecrit.then(() => table('readwrite', s => s.put(x, k))).catch(() => {}); };

/* ================= Branchement sur l'application ================= */
let V, A, h;
/** `caches` : sports (« tennis ») et compétitions (« football|Ligue 2 ») que l'on ne veut pas voir. */
const NEUF = () => ({cats: null, langue: 'FR', priorite: 'equilibre', spoil: true, accueil: true, ouverture: 'chaines', suivis: {}, choix: {}, caches: []});
let tab, vue, prefs, now, tour, fiche, regle, filtre, question, S, lecteur, etat, reprises, pret, qualite;
let guide = {}, chaines, groupes, dispo, visibles, lues, logos, noms, suivies; const extra = new Map();
const app = {};
function init(outils, a) {
  V = outils; A = a; h = V.h; const {ref, shallowRef, computed, watch} = V;
  tab = ref(false); vue = ref(''); prefs = ref(NEUF()); now = ref(sec()); tour = ref(0); fiche = ref(null); regle = ref(false); filtre = ref(false); question = ref(null); S = shallowRef(null); lecteur = shallowRef(null);
  etat = ref({fait: 0, total: 0, marche: false, vides: 0}); reprises = ref({}); pret = ref(false); qualite = ref({mesures: {}, pannes: {}});
  sale = ref(false); soucis = ref('');
  noms = computed(() => new Map(A.cats().map(c => [c.id, c.n])));
  // Une catégorie masquée depuis dans CSTV n'est plus lue.
  lues = computed(() => { const on = new Set(A.shown().map(c => c.id)); return (prefs.value.cats ?? []).filter(id => on.has(id)); });
  chaines = computed(() => (prefs.value.cats ? chainesDe(A.groups(), new Set(lues.value), noms.value) : new Map()));
  suivies = computed(() => new Set(prefs.value.cats && prefs.value.spoil ? [...chaines.value.values()].flatMap(c => c.v.map(i => i.id)) : []));
  const lectures = computed(() => {
    tour.value; const out = [], m = chaines.value, vus = new Set();
    for (const [cle, c] of Object.entries(guide)) if (m.has(cle)) for (const l of c.lus ??= c.l.map(p => lire(p, cle, !m.get(cle).sport)).filter(Boolean)) { out.push(l); vus.add(l.uid); }
    for (const l of extra.values()) if (!vus.has(l.uid)) out.push(l);
    return out;
  });
  groupes = computed(() => { const t = sec(); return prefs.value.cats ? regrouper(lectures.value.filter(l => l.a > t - 4 * JOUR && l.de < t + 3 * JOUR), prefs.value.choix) : []; });
  logos = computed(() => { const m = new Map(), met = (k, u) => { const l = m.get(k); if (!l) m.set(k, [u]); else if (l.length < 4 && !l.includes(u)) l.push(u); }; for (const g of A.groups()) for (const i of g.all) if (i.img) { const k = fold(g.main.t); met(k + '|' + (CODES[String(i.l).toUpperCase()] ?? i.l), i.img); met(k, i.img); } return m; });
  dispo = computed(() => groupes.value.filter(g => g.fin > now.value || rejouable(g)));
  visibles = computed(() => dispo.value.filter(g => !cachee(g)));
  watch([A.ready, A.pid, compte], () => { if (A.ready.value) void charge(); }, {immediate: true});
  watch(A.route, r => { if (r[0] !== 'live') choisi = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && envoi) expedier(); });
  // La séance s'arrête avec le lecteur, ou dès qu'on part sur une chaîne étrangère au match.
  watch(A.playing, p => { const s = S.value; if (!p) { lecteur.value = null; S.value = null; now.value = sec(); } else if (s && !s.l.some(x => x.item.id === p.item.id || x.g.key === p.g.key)) S.value = null; });
  app.Page = V.define({name: 'SportPage', setup: Page}); app.Rail = V.define({name: 'SportRail', setup: () => Rail}); app.Reglages = V.define({name: 'SportReglages', setup: () => Reglages});
  app.Global = V.define({name: 'SportGlobal', setup: () => Global}); app.Panneau = V.define({name: 'SportPanneau', setup: () => Panneau});
  app.tab = tab; app.seance = S;
  setInterval(() => { if (prefs.value.cats && !document.hidden) now.value = sec(); }, 15000);
  setInterval(battement, 1000);
}
let charge_ = 0;
async function charge() {
  const n = ++charge_, id = A.pid.value;
  // Rien du profil précédent ne reste à l'écran pendant la lecture.
  pret.value = false; fiche.value = null; regle.value = false; filtre.value = false; vue.value = ''; prefs.value = NEUF(); reprises.value = {}; extra.clear(); marques = {}; sale.value = false; await ecrit;
  const [p, r, g, q] = await Promise.all([lis('prefs:' + id), lis('reprises:' + id), lis('guide'), lis('qualite')]).catch(() => []);
  if (n !== charge_) return;
  // Réglages d'avant la synchronisation : datés du début, pour que le compte l'emporte.
  if (p) { marques = p.marques ?? Object.fromEntries(Object.entries(aplatir({...NEUF(), ...p})).map(([k, v]) => [k, {v, at: 1}])); sale.value = p.sale ?? true; prefs.value = deplier(marques, p.choix); }
  reprises.value = r ?? {}; if (!Object.keys(guide).length) guide = g ?? {}; if (q) qualite.value = {mesures: {}, pannes: {}, ...q};
  now.value = sec(); tour.value++; pret.value = true; if (p && id && sale.value) programmer();
  if (A.route.value[0] === 'live' && enter(A.route.value) === 'guide') versGuide?.();
  if (tab.value) void lireGuides();
}
const ranger = () => garde('prefs:' + A.pid.value, {...prefs.value, marques, sale: sale.value});
function regler(o) {
  prefs.value = {...prefs.value, ...o}; const n = aplatir(prefs.value), autre = k => k.startsWith('cats:') && k !== 'cats:' + compte(), m = {...marques}; let change = false;
  for (const k of new Set([...Object.keys(m), ...Object.keys(n)])) if (!autre(k) && JSON.stringify(m[k]?.v ?? null) !== JSON.stringify(n[k] ?? null)) { m[k] = {v: n[k] ?? null, at: Math.max(Date.now(), (m[k]?.at || 0) + 1)}; change = true; }
  if (change) { marques = m; sale.value = true; } ranger(); if (change) programmer();
}

/* --- Réglages du profil, gardés sur le compte CSTV dans un document à part ---
   Une ligne par réglage, avec sa date : à la fusion, la plus récente l'emporte. Les autres applications ignorent ce document.
   Restent sur l'appareil : guide lu, positions de lecture, mesures de coupure et réponses « même match ». */
const DOC = 'poc-sport-preferences', VERSION = 1, OUVERTURES = [['chaines', 'Chaînes'], ['guide', 'Guide'], ['sport', 'Sport']];
const compte = () => A.vault.value?.account ?? '', texte = x => typeof x === 'string' && x.length <= 80;
const CHAMPS = {langue: texte, priorite: x => Object.hasOwn(PRIORITES, x), spoil: x => typeof x === 'boolean', accueil: x => typeof x === 'boolean', ouverture: x => OUVERTURES.some(o => o[0] === x)};
let marques = {}, sale, soucis, envoi = 0, file_ = Promise.resolve();
/** Les catégories dépendent du fournisseur : elles sont rangées sous le sien. */
function aplatir(p) {
  const o = {}, d = NEUF(); for (const k in CHAMPS) if (p[k] !== d[k]) o[k] = p[k];
  if (p.cats) o['cats:' + compte()] = [...p.cats]; for (const [k, nom] of Object.entries(p.suivis)) o['suivi:' + k] = nom; for (const k of p.caches) o['cache:' + k] = true; return o;
}
/** Relit des lignes venues du compte : ce qui n'a pas la forme attendue est ignoré, jamais effacé. */
function deplier(m, choix) {
  const p = {...NEUF(), choix: choix ?? {}};
  for (const [k, x] of Object.entries(m)) {
    const v = x?.v ?? null, i = k.indexOf(':'), genre = k.slice(0, i), cle = k.slice(i + 1); if (v === null) continue;
    if (i < 0) { if (Object.hasOwn(CHAMPS, k) && CHAMPS[k](v)) p[k] = v; }
    else if (genre === 'cats') { if (cle === compte() && Array.isArray(v)) p.cats = v.filter(texte); }
    else if (genre === 'suivi') { if (texte(v)) p.suivis[cle] = v; } else if (genre === 'cache' && v === true) p.caches.push(cle);
  }
  return p;
}
const dateDe = x => Number(x?.at) || 0;
const fusion = (ici, loin) => { const m = {...ici}; for (const [k, x] of Object.entries(loin ?? {})) if (!m[k] || dateDe(x) >= dateDe(m[k])) m[k] = x; return m; };
const memes = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => b[x] && dateDe(a[x]) === dateDe(b[x]) && JSON.stringify(a[x].v ?? null) === JSON.stringify(b[x].v ?? null)); };
const ouvertPour = id => pret.value && id === A.pid.value;
/** Lignes d'un profil, qu'il soit à l'écran ou non. */
async function marquesDe(id) { if (ouvertPour(id)) return marques; await ecrit; const p = await lis('prefs:' + id).catch(() => null); return p ? p.marques ?? (id === A.pid.value ? Object.fromEntries(Object.entries(aplatir({...NEUF(), ...p})).map(([k, v]) => [k, {v, at: 1}])) : {}) : {}; }
/** Fusionne des lignes reçues avec celles d'ici. `envoye` : ce que le compte contient désormais, s'il a répondu. */
async function poser(id, recu, envoye) {
  if (!ouvertPour(id)) { const avant = await marquesDe(id), m = fusion(avant, recu), p = await lis('prefs:' + id).catch(() => null); if (!ouvertPour(id)) { if (!Object.keys(m).length) return; await garde('prefs:' + id, {...deplier(m, p?.choix), marques: m, sale: !envoye || !memes(m, envoye)}); if (id === A.pid.value) await charge(); return; } }
  const m = fusion(marques, recu); if (!Object.keys(m).length) return;
  const neuf = !memes(m, marques), avant = prefs.value.cats; marques = m; sale.value = !envoye || !memes(m, envoye);
  if (neuf) { prefs.value = deplier(m, prefs.value.choix); if (tab.value && JSON.stringify(avant) !== JSON.stringify(prefs.value.cats)) void lireGuides(); } ranger();
}
async function synchro(id, index) {
  if (!id || A.connexion.value !== 'in') return;
  for (let n = 0; n < 4; n++) {
    const i = index ?? await A.cloud.index(id), ici = await marquesDe(id); index = null; if (!i.has(DOC) && !Object.keys(ici).length) return;
    const lu = i.has(DOC) ? await A.cloud.document(id, DOC, i.get(DOC)) : null; if (lu && lu.doc.schemaVersion !== VERSION) return;
    const loin = lu?.doc.objects ?? {}, m = fusion(ici, loin);
    try { if (!memes(m, loin)) await A.cloud.write(id, DOC, {schemaVersion: VERSION, namespace: DOC, objects: m}, lu?.etag ?? ''); }
    catch (e) { if ((e.status === 412 || e.status === 428) && n < 3) continue; throw e; }
    await poser(id, m, m); soucis.value = ''; return;
  }
}
const enfiler = (id, index) => file_ = file_.then(() => synchro(id, index)).catch(e => { soucis.value = String(e?.message ?? e); if (!(e?.status >= 400 && e.status < 500)) programmer(60000); });
function expedier() { clearTimeout(envoi); envoi = 0; if (A.pid.value) void enfiler(A.pid.value); }
function programmer(ms = 1500) { if (!A.pid.value || A.connexion.value !== 'in') return; clearTimeout(envoi); envoi = setTimeout(expedier, ms); }
/** L'app vient de lister les documents d'un profil : le nôtre suit, sans demande de plus s'il n'existe nulle part. */
const vu = (id, index) => { void enfiler(id, index); return index; };
/* Page en http : elle n'a pas accès au compte. Comme les favoris, les réglages font l'aller-retour par la page https. */
const attend = async () => { const p = await lis('prefs:' + A.pid.value).catch(() => null); return !!p && p.sale !== false; };
const part = async id => { const m = id ? await marquesDe(id) : {}; return Object.keys(m).length ? {sport: m} : {}; };
const depose = async e => { if (e?.profile && e.sport && typeof e.sport === 'object') { await poser(e.profile, e.sport); void enfiler(e.profile); } };
const rendu = async id => { if (!id) return; for (let f; f !== file_;) { f = file_; await f; } const m = await marquesDe(id); return Object.keys(m).length ? {id, m, ok: ouvertPour(id) ? !sale.value : (await lis('prefs:' + id))?.sale === false} : undefined; };
const recoit = async x => { if (x?.id && x.m && typeof x.m === 'object') await poser(x.id, x.m, x.ok ? x.m : undefined); };
/** « Tout effacer » dans CSTV efface aussi les réglages Sport. */
async function wipe() {
  arret = true; guide = {}; extra.clear(); clearTimeout(envoi); envoi = 0; marques = {}; sale.value = false; prefs.value = NEUF(); reprises.value = {}; qualite.value = {mesures: {}, pannes: {}}; tour.value++;
  if (await existe()) { ecrit = ecrit.then(() => table('readwrite', s => s.clear())).catch(() => {}); await ecrit; }
}

/* --- Lecture des programmes : seulement l'espace Sport ouvert, deux chaînes à la fois, jamais pendant une lecture --- */
const FRAIS = 3 * 3600; let arret = false, court = false;
const aLire = () => [...chaines.value.values()].filter(c => !(guide[c.cle]?.lu > sec() - FRAIS));
const lot_ = () => (A.direct.value ? 120 : 60);
const pause = ms => new Promise(r => setTimeout(r, ms));
async function lireGuides() {
  if (court || !pret.value || !prefs.value.cats || A.demo.value) return;
  const file = aLire().sort((a, b) => (b.l === prefs.value.langue) - (a.l === prefs.value.langue) || b.v.some(i => i.arch) - a.v.some(i => i.arch)); if (!file.length) return;
  court = true; arret = false; const lot = file.slice(0, lot_()), qui = A.pid.value; etat.value = {fait: 0, total: lot.length, marche: true, vides: 0};
  let depuis = 0;
  const un = async () => {
    for (let c; !arret && (c = lot.shift());) {
      while (!arret && (A.playing.value || document.hidden || !tab.value)) { if (!tab.value && !A.playing.value) arret = true; else await pause(700); }
      if (arret || A.pid.value !== qui) break;
      const v = [...c.v].sort((a, b) => (b.arch ?? 0) - (a.arch ?? 0)), l = await A.agenda(v[0].id).then(l => (l.length || !v[1] ? l : A.agenda(v[1].id))).catch(() => []), t = sec();
      const lus = l.filter(p => p.to > t - 4 * JOUR && p.from < t + 3 * JOUR).map(p => ({t: String(p.t).slice(0, 200), plot: String(p.plot ?? '').slice(0, 220), from: p.from, to: p.to, ...(p.arch && {arch: true})})).map(p => lire(p, c.cle, !c.sport)).filter(Boolean);
      guide[c.cle] = {lu: t, l: lus.map(x => x.p), lus}; etat.value = {...etat.value, fait: etat.value.fait + 1, vides: etat.value.vides + !l.length};
      if (Date.now() - depuis > 700) { depuis = Date.now(); tour.value++; }
      if (etat.value.fait % 25 === 0) sauver();
    }
  };
  await Promise.all([un(), un()]); court = false; now.value = sec(); tour.value++; if (prefs.value.cats) sauver(); etat.value = {...etat.value, marche: false};
}
const sauver = () => { const t = sec(); garde('guide', Object.fromEntries(Object.entries(guide).filter(([, c]) => c.lu > t - 2 * JOUR).map(([k, c]) => [k, {lu: c.lu, l: c.l}]))); };

/* --- Diffusions d'un match --- */
function sourcesDe(g) {
  const out = [], vus = new Set();
  for (const [liste, redif] of [[g.membres, false], [g.redifs, true]]) for (const l of liste) {
    const c = chaines.value.get(l.ch) ?? l.c; if (!c) continue; const lu = guide[l.ch]?.lu ?? 0;
    for (const item of c.v) {
      const id = item.id + '@' + l.de; if (vus.has(id)) continue; vus.add(id);
      // Un guide lu avant la fin du programme ne dit pas encore s'il est gardé en replay : on se fie à la chaîne.
      out.push({id, item, g: c.g, nom: c.nom, l: c.l, redif, lecture: l, prog: {...l.p, arch: l.p.arch || lu < l.a}});
    }
  }
  return out;
}
const depart = s => A.start(s.item, s.prog), garder = s => !!s.item.arch && depart(s) != null, enDirect = s => !s.redif && s.lecture.de <= sec() && s.lecture.a > sec();
const trier = l => classer(l, {langue: prefs.value.langue, priorite: prefs.value.priorite, max: A.settings.max, ...qualite.value});
/** Même instant de la rencontre sur une autre source. Une rediffusion est décalée d'autant. `null` : pas disponible. */
function instant(de, vers, pos) {
  const t = sec(), p = de && (de.redif || vers.redif) ? pos - de.lecture.de + vers.lecture.de : pos, x = Math.max(p, vers.lecture.de - MARGE);
  return !vers.item.arch || x < t - vers.item.arch * JOUR + 60 || x > Math.min(t - 20, vers.lecture.a + 600) || depart(vers) == null ? null : x;
}
const progSur = s => ({t: prefs.value.spoil ? s.lecture.e.map(x => x.nom).join(' – ') : s.prog.t, plot: '', from: s.prog.from, to: s.prog.to, arch: s.prog.arch});
const infoSource = s => [langueChaine(s.l), s.item.q === 'FHD' ? 'Full HD' : s.item.q].filter(Boolean).join(' · '), maj = t => t[0].toUpperCase() + t.slice(1);
const mesure = s => { const m = qualite.value.mesures[s.item.id]; return qualite.value.pannes[s.item.id] > sec() - JOUR ? 'a coupé récemment' : !m?.n ? 'jamais testée ici' : m.ok < m.n ? `${m.n - m.ok} échec${m.n - m.ok > 1 ? 's' : ''} sur ${m.n} lectures` : m.coup ? `${m.coup} coupure${m.coup > 1 ? 's' : ''} chez vous` : 'aucune coupure chez vous'; };

/** Lance le match. `quoi` : 'debut', 'reprise' ou 'direct'. */
function lancer(g, quoi, choisie, sur = false) {
  const l = sourcesDe(g), rep = reprises.value[g.cle];
  if (quoi === 'direct') {
    const s = choisie ?? trier(l.filter(enDirect))[0]; if (!s) return A.say('Ce match n’est pas en direct pour le moment.');
    if (prefs.value.spoil && !sur && sec() > g.debut + 300) return demander(g.debut, () => lancer(g, quoi, s, true));
    return partir(g, l, 'direct', () => A.launch(s.g, s.item, [], {cat: s.item.c}));
  }
  const bons = l.filter(garder), x = choisie ?? (quoi === 'reprise' && bons.find(y => y.item.id === rep?.id)) ?? null, s = x || trier(bons)[0];
  if (!s) return A.say('Aucune chaîne ne garde ce match en replay.');
  const pos = quoi === 'reprise' && rep ? instant(l.find(y => y.item.id === rep.id), s, rep.pos) ?? depart(s) : depart(s);
  partir(g, l, 'replay', () => A.replay(s.g, s.item, pos, progSur(s), s.item.c));
}
/** Le lecteur s'ouvre ; s'il l'était déjà, il change de flux. */
function partir(g, l, mode, lance) { const ouvert = A.playing.value && lecteur.value; fiche.value = null; S.value = {cle: g.cle, titre: g.titre, l, mode, coupees: new Set(), pertes: []}; lance(); if (ouvert) { ouvert.panel.value = ''; ouvert.open(); } }
const demander = (debut, oui) => { question.value = {debut, oui}; };

/* ================= Dans le lecteur ================= */
const enCours = () => { const s = S.value, p = A.playing.value; return s && p ? s.l.filter(x => x.item.id === p.item.id).sort((a, b) => a.redif - b.redif)[0] ?? s.l.find(x => x.g.key === p.g.key) : null; };
const cache = () => !!S.value && !!A.playing.value && prefs.value.spoil;
/** Titres sans spoiler. Pendant un match : partout. Sinon : seulement sur les chaînes des catégories sport choisies. */
const masque = (p, id) => {
  if (!p) return p; const seance = cache(); if (!seance && !suivies.value.has(id)) return p;
  const dit = parlant(p.t), l = dit ? lire(p, '') : null; if (!dit && !seance && !parlant(p.plot ?? '')) return p;
  return {...p, plot: '', t: dit ? (l ? l.e.map(x => x.nom).join(' – ') : 'Titre masqué') : p.t};
};
const veil = (l, id) => (cache() || suivies.value.has(id) ? l.map(p => masque(p, id)) : l);

/* --- Mesures : seulement une fois Sport réglé, et seulement pour les chaînes des catégories choisies --- */
const mesurable = id => !!prefs.value.cats && (S.value?.l.some(x => x.item.id === id) || [...chaines.value.values()].some(c => c.v.some(i => i.id === id)));
let essai = null, aEcrire = 0;
function compter(id, f) { const m = {n: 0, ok: 0, coup: 0, sec: 0, delai: null, ...qualite.value.mesures[id]}; f(m); m.vu = Math.floor(sec()); qualite.value = {...qualite.value, mesures: {...qualite.value.mesures, [id]: m}}; clearTimeout(aEcrire); aEcrire = setTimeout(ecrireQualite, 1500); }
const ecrireQualite = () => { const t = sec(), q = qualite.value; qualite.value = {pannes: Object.fromEntries(Object.entries(q.pannes).filter(([, x]) => x > t - JOUR)), mesures: Object.fromEntries(Object.entries(q.mesures).sort((a, b) => b[1].vu - a[1].vu).slice(0, 300))}; garde('qualite', qualite.value); };
const noter = s => { qualite.value = {...qualite.value, pannes: {...qualite.value.pannes, [s.item.id]: sec()}}; clearTimeout(aEcrire); aEcrire = setTimeout(ecrireQualite, 200); };
function player(api) {
  lecteur.value = api; if (S.value) S.value.depuis = 0; essai = null;
  V.watch([api.state, () => A.playing.value?.item.id], ([etat, id]) => {
    if (!id || !mesurable(id)) { essai = null; return; }
    if (etat === 'wait') { if (essai?.id !== id || essai.fini) essai = {id, t: Date.now()}; }
    else if (essai && essai.id === id && !essai.fini) { const d = (Date.now() - essai.t) / 1000, ok = etat === 'on'; essai.fini = true; compter(id, m => { m.n++; if (ok) { m.ok++; m.delai = m.delai == null ? d : m.delai * .7 + d * .3; } }); }
  }, {immediate: true});
  V.watch(api.stalled, on => { const id = A.playing.value?.item.id; if (on && api.state.value === 'on' && api.video()?.currentTime > 3 && !api.video().seeking && id && mesurable(id)) compter(id, m => { m.coup++; }); });
}
/** Passe sur une source au même moment du match. */
function passer(s, pos, pourquoi = '') {
  const api = lecteur.value, de = enCours(), seance = S.value; if (!api || !seance) return false;
  if (seance.mode === 'replay') {
    const t = instant(de, s, pos); if (t == null) return false; const flou = s.redif || de?.redif;
    A.say(`${pourquoi}${s.nom} (${infoSource(s)}), ${flou ? 'à peu près au même moment' : t > pos + 60 ? 'au début de sa diffusion' : 'au même moment'}.`); api.panel.value = ''; seance.depuis = 0; A.replay(s.g, s.item, t, progSur(s), s.item.c);
  } else { A.say(`${pourquoi}${s.nom} (${infoSource(s)}), en direct.`); api.panel.value = ''; seance.depuis = 0; A.launch(s.g, s.item, [], {cat: s.item.c}); }
  api.open(); return true;
}
/** Une source tombe : la suivante prend le relais au même moment. Jamais de passage au direct sans accord. */
function fail() {
  const seance = S.value, api = lecteur.value, de = enCours(); if (!seance || !api || !de) return false;
  const pos = api.at(); if (essai && !essai.fini && essai.id === de.item.id) { essai.fini = true; compter(de.item.id, m => { m.n++; }); }
  seance.coupees.add(de.item.id); noter(de);
  for (const s of trier(seance.l.filter(s => !seance.coupees.has(s.item.id) && (seance.mode === 'replay' ? instant(de, s, pos) != null : enDirect(s))))) if (passer(s, pos, `${de.nom} ne répond plus. Suite sur `)) return true;
  if (seance.mode !== 'replay') return false;
  api.why.value = 'Plus aucune chaîne à ce moment du match. Rien n’a été lancé en direct.'; api.stalled.value = false; api.state.value = 'failed'; return true;
}
/** Coupure en cours de replay : l'app rouvre d'abord la même chaîne ; à la deuxième en 90 s, on change de source. */
function lost() { const s = S.value; if (!s || s.mode !== 'replay') return false; const t = Date.now(); s.pertes = [...s.pertes.filter(x => t - x < 9e4), t]; if (s.pertes.length < 2) return false; s.pertes = []; return fail(); }
const short = fin => !!S.value && fin < sec() - 20 && fail();
/** `true` : on demande avant de rejoindre le direct. */
function guard(encore) { const s = S.value, api = lecteur.value; if (!cache() || s.mode !== 'replay' || sec() - api.at() < 90) { if (s) s.mode = 'direct'; return false; } demander(enCours()?.lecture.annonce ?? 0, () => { if (S.value) S.value.mode = 'direct'; encore(); }); return true; }
/** « Qualité » pendant un replay : l'app repartirait en direct ; ici on garde l'instant. */
function version(item) { const s = S.value, api = lecteur.value; if (!s || s.mode !== 'replay' || !api) return false; const x = s.l.find(y => y.item.id === item.id && !y.redif) ?? s.l.find(y => y.item.id === item.id); return !!x && passer(x, api.at()); }
const attente = ms => (S.value ? Math.min(ms, 12000) : ms);
/** Chaque seconde : temps regardé, position gardée, et image figée douze secondes = source tombée. */
function battement() {
  const p = A.playing.value, api = lecteur.value, v = p && api?.video(), s = S.value; if (!v || api.state.value !== 'on') { if (s) s.depuis = 0; return; }
  if (essai?.fini && !v.paused && ++essai.vu % 30 === 0) compter(p.item.id, m => { m.sec += 30; }); if (essai && !essai.vu) essai.vu = 1;
  if (!s) return;
  const fige = !v.paused && !v.ended && !v.seeking && !document.hidden && s.vu === v.currentTime; s.vu = v.currentTime;
  if (fige) { s.depuis ||= Date.now(); if (Date.now() - s.depuis > 12000) { s.depuis = 0; if (s.mode === 'replay' || !api.lower()) fail(); } } else s.depuis = 0;
  if (s.mode === 'replay' && !v.paused && Date.now() - (s.note ?? 0) > 10000) {
    s.note = Date.now(); reprises.value = Object.fromEntries([...Object.entries(reprises.value).filter(([k, r]) => k !== s.cle && r.vu > sec() - 7 * JOUR).slice(-30), [s.cle, {pos: Math.floor(api.at()), id: p.item.id, vu: Math.floor(sec())}]]); garde('reprises:' + A.pid.value, reprises.value);
  }
}

/* --- Depuis le guide et le lecteur : le match d'un programme --- */
const memeProg = (l, q, item) => Math.abs(l.de - q.from) < 60 && (chaines.value.get(l.ch) ?? l.c)?.v.some(i => i.id === item.id);
function connu(q, item) { if (!q || !prefs.value.cats || S.value) return null; for (const g of groupes.value) if ([...g.membres, ...g.redifs].some(l => memeProg(l, q, item))) return g; return null; }
const knows = (q, r) => !!prefs.value.cats && (!!connu(q, r.item) || !!lire(q, 'x', !estSport(r.g.main.t) && !estSport(noms.value.get(r.item.c) ?? '')));
function show(q, r) {
  let g = connu(q, r.item);
  if (!g) { const c = {cle: 'guide:' + r.item.id, g: r.g, nom: r.g.main.t, l: CODES[String(r.item.l).toUpperCase()] ?? langueCat(noms.value.get(r.item.c) ?? ''), v: r.g.all.filter(i => i.l === r.item.l)}, l = lire({...q}, c.cle); if (!l) return; l.c = c; extra.set(l.uid, l); tour.value++; g = groupes.value.find(x => [...x.membres, ...x.redifs].includes(l)); }
  if (g) fiche.value = g.cle;
}
/** Bouton du lecteur : le volet pendant une séance, sinon la fiche si le programme en cours est un match connu. */
const tag = (item, prog) => (S.value ? 'Ce match' : A.playing.value && connu(prog, item) ? 'Voir le match' : '');
const open = (item, prog) => { if (S.value) lecteur.value.panel.value = lecteur.value.panel.value === 'sport' ? '' : 'sport'; else { const g = connu(prog, item); if (g) { now.value = sec(); fiche.value = g.cle; } } };
/** Onglet touché à la main : il l'emporte sur l'onglet d'ouverture tant qu'on reste dans TV en direct. */
let choisi = null, versGuide = null;
/** L'espace Sport a une adresse, pour le retrouver après un rechargement. Sans onglet ni chaîne dans l'adresse, on suit le réglage. */
function enter(r, guide_) {
  if (guide_) versGuide = guide_; const [, p, id] = r, o = p === 'sport' || p === 'guide' ? p : p || id ? 'chaines' : choisi ?? (prefs.value.cats ? prefs.value.ouverture : 'chaines');
  tab.value = o === 'sport'; return o;
}
const onglet = o => { choisi = o; const on = o === 'sport'; tab.value = on; if (on) { if (location.hash !== '#/live/sport') A.swap('#/live/sport'); } else if (/^#\/live\/sport/.test(location.hash)) A.swap('#/live'); };

/* ================= Écrans : mêmes composants et mêmes classes que CSTV Web ================= */
const bouton = (cl, texte, onClick, plus = {}) => h('button', {type: 'button', class: cl, onClick, ...plus}, texte);
const icone = (n, size = 20, plus = {}) => h(A.icons[n], {size, 'aria-hidden': 'true', ...plus});
const bascule = (titre, aide, on, clic) => h('button', {type: 'button', class: 'set', role: 'switch', 'aria-checked': on, onClick: clic}, [h('span', {class: 'grow'}, [h('b', titre), h('small', aide)]), h('i', {class: ['tgl', {on}]})]);
const caseA = (on, titre, clic, key, fin) => h('button', {type: 'button', key, class: 'radio box', role: 'checkbox', 'aria-checked': on, onClick: clic}, [h('i'), h('span', {class: 'grow'}, [h('b', titre)]), fin ? h('small', fin) : null]);
const ligneSet = (titre, aide, valeur, clic) => h('button', {type: 'button', class: 'set', onClick: clic}, [h('span', {class: 'grow'}, [h('b', titre), h('small', aide)]), h('em', valeur), icone('next', 24)]);
const pluriel = (n, m) => `${n.toLocaleString('fr-FR')} ${m}${n > 1 ? 's' : ''}`;
const ouvert = g => g.debut <= now.value && g.fin > now.value;
const rejouable = g => g.debut <= now.value && sourcesDe(g).some(garder);
/** La diffusion proposée d'office, celle que lancera le bouton principal. */
const tete = g => { const l = sourcesDe(g), r = trier(l.filter(garder)), d = trier(l.filter(enDirect)); return g.debut > now.value ? trier(l)[0] : r[0] ?? d[0]; };
const sorte = g => maj([g.comp || g.sport, g.cat].filter(Boolean).join(' · ') || 'Rencontre');
const horaire = g => `${heure(g.debut)} – ${heure(g.fin)}`;
const jourLong = t => { const j = A.day(t, true), d = new Date(t * 1000).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}); return /^(Aujourd|Hier)/.test(j) ? j : j === 'Demain' ? `Demain, ${d}` : maj(d); };
/** Position gardée, sauf au tout début ou une fois le match fini. */
const reprise = g => { const r = reprises.value[g.cle]; return r && r.pos > g.debut + 60 && r.pos < g.fin - 300 ? r : null; };

/* --- Ce qui m'intéresse : un sport entier, ou une compétition --- */
const cleSport = s => s || '?', cleComp = g => cleSport(g.sport) + '|' + (g.comp ?? '');
const cachee = g => { const c = prefs.value.caches; return c.length > 0 && (c.includes(cleSport(g.sport)) || c.includes(cleComp(g))); };
const basculer = k => { const c = prefs.value.caches; regler({caches: c.includes(k) ? c.filter(x => x !== k) : [...c, k]}); };

/* --- Suivre une équipe, dans son sport (Toulouse au rugby n'est pas Toulouse au football), ou une compétition --- */
const cleEquipe = (x, sport) => Object.keys(prefs.value.suivis).find(k => { const [c, s = ''] = k.split('@'); return c === x.cle && (!s || !sport || s === sport); });
const suivi = g => Object.keys(prefs.value.suivis).length > 0 && (!!prefs.value.suivis['comp:' + cleComp(g)] || g.e.some(x => cleEquipe(x, g.sport)));
const suivre = (k, nom) => { const s = {...prefs.value.suivis}; if (s[k]) delete s[k]; else s[k] = nom; regler({suivis: s}); };
const suivreEquipe = (x, sport) => suivre(cleEquipe(x, sport) ?? x.cle + '@' + (sport ?? ''), x.nom);

/* --- Dessins : pas d'écusson, le guide n'en fournit pas. Un terrain par sport, le logo de la chaîne --- */
const TRAITS = {
  football: '<circle cx="12" cy="12" r="9"/><path d="M12 8l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 8V3.200M15.800 10.800l4.700-1.500M14.300 15.200l2.900 4M9.700 15.200l-2.900 4M8.200 10.800L3.500 9.300"/>',
  rugby: '<path d="M4 20C2 11 11 2 20 4c2 9-7 18-16 16z"/><path d="M8 16l8-8M9.500 11.500l3 3M11.500 9.500l3 3"/>',
  'football américain': '<path d="M4 20C2 11 11 2 20 4c2 9-7 18-16 16z"/><path d="M8 16l8-8M9.500 11.500l3 3M11.500 9.500l3 3"/>',
  basket: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.600 5.600c4 3.500 4 9.300 0 12.800M18.400 5.600c-4 3.500-4 9.300 0 12.800"/>',
  tennis: '<circle cx="12" cy="12" r="9"/><path d="M4.500 7c4.500 1 6 5.500 4.500 12.500M19.500 17c-4.500-1-6-5.500-4.500-12.500"/>',
  handball: '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 4 3 14 0 18M4 8c5 3 11 3 16 0M4 16c5-3 11-3 16 0"/>',
  volley: '<circle cx="12" cy="12" r="9"/><path d="M12 12c0-4 2-7 5-8M12 12c3.500 2 7 2 9 0M12 12c-3.500 2-5 5-4.500 8M12 12C8.500 10 5 10 3.500 12"/>',
  baseball: '<circle cx="12" cy="12" r="9"/><path d="M6 5.500c3 4 3 9 0 13M18 5.500c-3 4-3 9 0 13"/>',
  hockey: '<path d="M18 3l-6 14c-.6 1.500-1.600 2-3 2H4v-3.500h5M20 20h-4"/>',
  '': '<path d="M12 3.500l2.600 5.300 5.900.9-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800L3.500 9.700l5.900-.9z"/>',
};
const picto = (sport, size = 14) => h('svg', {class: 'sp-ic', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', innerHTML: TRAITS[sport] ?? TRAITS['']});
const SOLS = {football: ['#1c6b48', '#175c3d'], rugby: ['#2d6b35', '#265c2d'], 'football américain': ['#2a6440', '#235637'], baseball: ['#3a6a3a', '#315b31'], basket: ['#a3673a', '#98602f'], tennis: ['#b0573a', '#a54f33'], handball: ['#2f5f8f', '#295580'], volley: ['#b0703a', '#a56733'], hockey: ['#5d7f99', '#55768f'], '': ['#3a3266', '#332c5b']};
const LIGNES = {
  football: '<path d="M179 0V200M0 28H46V172H0M358 28H312V172H358"/><circle cx="179" cy="100" r="50"/>',
  rugby: '<path d="M179 0V200M36 0V200M322 0V200"/><path stroke-dasharray="12 10" d="M107 0V200M143 0V200M215 0V200M251 0V200"/>',
  'football américain': '<path d="M36 0V200M72 0V200M107 0V200M143 0V200M179 0V200M215 0V200M251 0V200M286 0V200M322 0V200"/>',
  baseball: '<path d="M179 190L89 100l90-90 90 90zM179 190L20 31M179 190L338 31"/>',
  basket: '<path d="M179 0V200M0 62H72V138H0M358 62H286V138H358"/><circle cx="179" cy="100" r="38"/>',
  tennis: '<path d="M179 0V200M36 34H322V166H36zM36 56H322M36 144H322M107 56V144M251 56V144M107 100H251"/>',
  handball: '<path d="M179 0V200M0 40a62 62 0 0 1 0 120M358 40a62 62 0 0 0 0 120"/>',
  volley: '<path d="M179 0V200M36 34H322V166H36zM131 34V166M227 34V166"/>',
  hockey: '<path d="M179 0V200M125 0V200M233 0V200"/><circle cx="179" cy="100" r="36"/><circle cx="62" cy="55" r="24"/><circle cx="62" cy="145" r="24"/><circle cx="296" cy="55" r="24"/><circle cx="296" cy="145" r="24"/>',
  '': '<circle cx="179" cy="100" r="60"/><circle cx="179" cy="100" r="110"/>',
};
const terrain = sport => { const [a, b] = SOLS[sport] ?? SOLS['']; return h('svg', {class: 'sp-f', viewBox: '0 0 358 200', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true', innerHTML: `<rect width="358" height="200" fill="${a}"/>${[0, 2, 4, 6].map(k => `<rect x="${k * 44.75}" width="44.75" height="200" fill="${b}"/>`).join('')}<g fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="2.500">${LIGNES[sport] ?? LIGNES['']}</g>`}); };
/** Logos essayés dans l'ordre : la variante choisie, les autres qualités, puis la même chaîne ailleurs dans le catalogue. Sinon, son nom. */
const logosDe = s => { if (!s) return []; const k = fold(s.nom); return [s.item.img, s.g.main.img, ...s.g.all.map(i => i.img), ...(logos.value.get(k + '|' + s.l) ?? []), ...(logos.value.get(k) ?? [])].filter(Boolean); };
const Logo = {name: 'SportLogo', props: ['s'], setup(p) {
  const perdu = V.ref(false), l = V.computed(() => [...new Set(logosDe(p.s))]); V.watch(() => l.value.join(' '), () => { perdu.value = false; });
  return () => (l.value.length && !perdu.value ? h(A.Poster, {src: l.value[0], spare: l.value.slice(1), title: p.s.nom, logo: true, width: 185, onLost: () => { perdu.value = true; }}) : h('span', {class: 'poster sp-lg'}, [h('span', p.s?.nom ?? '')]));
}};
const logo = s => h(Logo, {s});
const avance = (g, pos = now.value) => h('span', {class: 'bar'}, [h('i', {style: {width: Math.max(0, Math.min(100, (pos - g.debut) / (g.fin - g.debut) * 100)) + '%'}})]);
const voir = g => { fiche.value = g.cle; };

/** Une ligne de match. `infos` : ce qui suit la compétition ; `fin` : à droite. */
function ligne(g, {infos = '', fin = null, barre = null} = {}) {
  const s = tete(g), sous = [sorte(g), infos, g.doutes.length ? `${pluriel(g.doutes.length, 'diffusion')} à confirmer` : ''].filter(Boolean).join(' · ');
  return h('button', {type: 'button', key: g.cle, class: 'sp-m', 'aria-label': [g.titre, sous, s?.nom, typeof fin === 'string' ? fin : ''].filter(Boolean).join(', '), onClick: () => voir(g)}, [
    logo(s), h('span', {class: 'grow'}, [h('b', {class: 'clip'}, g.titre), h('small', [picto(g.sport), h('span', sous)])]), fin ? h('span', {class: typeof fin === 'string' ? 'sp-t1' : 'sp-t2'}, [fin]) : null, barre]);
}
const heureDe = g => ligne(g, {fin: heure(g.debut), infos: g.debut - now.value < 3600 ? `dans ${A.span(g.debut - now.value)}` : suivi(g) && vue.value !== 'equipes' ? 'suivi' : ''});
const enDirectDe = g => ligne(g, {infos: `depuis ${A.span(now.value - g.debut)}${rejouable(g) ? '' : ' · direct seulement'}`, barre: avance(g)});
const fleche = t => h('span', {class: 'row'}, [h(A.Replay, {size: 17}), t]);
function rejouer(g, date = false) {
  const r = reprise(g); if (r) return ligne(g, {infos: `arrêté à ${A.span(r.pos - g.debut)}`, fin: fleche('Reprendre'), barre: avance(g, r.pos)});
  const s = tete(g), reste = s ? s.lecture.de + (s.item.arch ?? 0) * JOUR - sec() : JOUR;
  return ligne(g, {infos: reste < 12 * 3600 ? `encore ${reste < 3600 ? 'moins d’1 h' : Math.floor(reste / 3600) + ' h'} pour le voir` : date ? `${A.day(g.debut, true).toLowerCase()} ${heure(g.debut)}` : heure(g.debut), fin: fleche('Revoir')});
}
/** Sections titrées, sans jamais dépasser `max` lignes en tout. `jours` : un intertitre par jour. */
const sections = (l, max) => { const out = []; let n = max; for (const [titre, liste, f, jours] of l) { if (!liste.length || n <= 0) continue; const x = liste.slice(0, n); n -= x.length; out.push(h('section', {key: titre, class: 'sp-s'}, [h('h2', titre), ...(jours ? parJour(x).flatMap(([j, y]) => [h('h3', {key: j}, j), h('div', {class: 'sp-g', key: j + '+'}, y.map(g => f(g)))]) : [h('div', {class: 'sp-g'}, x.map(g => f(g)))])])); } return out; };
const parJour = (l, f) => [...l.reduce((m, g) => { const k = jourLong(g.debut); m.has(k) ? m.get(k).push(g) : m.set(k, [g]); return m; }, new Map())].map(([k, x]) => [k, x, f]);

/** Match mis en avant : les deux noms en grand sur le terrain de son sport. */
function vedette(g) {
  const s = tete(g), l = sourcesDe(g), rep = l.some(garder), dir = l.some(enDirect), r = rep && reprise(g);
  return h('section', {key: 'vedette', class: 'sp-x', 'aria-label': g.titre}, [terrain(g.sport),
    h('button', {type: 'button', class: 'sp-xt', 'aria-label': `Voir la fiche : ${g.titre}`, onClick: () => voir(g)}, [h('span', {class: 'sp-k'}, [h('em', {class: 'onair'}, 'EN DIRECT'), h('span', {class: 'one'}, `${sorte(g)} · depuis ${A.span(now.value - g.debut)}`)]), ...g.e.map(x => h('b', {class: 'one', key: x.cle}, x.nom))]), logo(s),
    h('div', {class: 'sp-xa'}, [rep ? bouton('btn main', [h(A.Replay, {size: 18}), r ? 'Reprendre' : 'Depuis le début'], () => lancer(g, r ? 'reprise' : 'debut')) : null, dir ? bouton(['btn', {main: !rep}], rep ? 'Direct' : 'Regarder le direct', () => lancer(g, 'direct')) : null]),
    s ? h('p', {class: 'one'}, [s.nom, infoSource(s)].join(' · ')) : null]);
}
/** Rangée de l'accueil : tous les matchs, vos équipes en premier. Ce qui est déjà lu, sans rien demander au fournisseur. */
function Rail() {
  const p = prefs.value; if (!pret.value || !p.cats || !p.accueil) return null;
  const t = now.value, l = visibles.value.map(g => [g, suivi(g)]).filter(([g, s]) => g.debut < t + JOUR && (g.fin > t || (s && g.fin > t - JOUR))).sort(([a, x], [b, y]) => y - x || (b.fin > t) - (a.fin > t) || a.debut - b.debut).slice(0, 12);
  return l.length ? h('section', {class: 'sp-rail'}, [h('div', {class: 'head'}, [h('h2', 'Matchs'), h('a', {class: 'more', href: '#/live/sport', 'aria-label': 'Voir tout : Matchs'}, 'Voir tout')]), h('div', {class: 'scroll'}, l.map(([g, s]) => {
    const air = ouvert(g), fini = g.fin <= t, x = tete(g);
    return h('button', {type: 'button', key: g.cle, class: 'sp-v1', 'aria-label': `${g.titre}, ${sorte(g)}, ${air ? 'en direct' : fini ? 'à revoir' : `${A.day(g.debut, true)} ${heure(g.debut)}`}`, onClick: () => voir(g)}, [
      h('span', {class: 'sp-vi'}, [terrain(g.sport), air ? h('em', {class: 'onair'}, 'EN DIRECT') : h('em', {class: 'onair late'}, fini ? 'À REVOIR' : heure(g.debut)), h('span', {class: 'sp-vn'}, g.e.map(e => h('b', {class: 'one', key: e.cle}, e.nom))), logo(x), air ? avance(g) : null]),
      h('small', {class: 'one'}, `${sorte(g)} · ${air ? 'depuis ' + heure(g.debut) : `${A.day(g.debut, true).toLowerCase()}${fini ? ' ' + heure(g.debut) : ''}`}${s ? ' · suivi' : ''}`)]);
  }))]) : null;
}

/* --- Espace Sport --- */
const VUES = [['direct', 'En direct'], ['avenir', 'À venir'], ['replay', 'Replay'], ['equipes', 'Mes équipes']];
/** Équipes et compétitions connues même sans match cette semaine. */
const CLUBS = EQUIPES.split('\n').flatMap((l, i, t) => l.split('|').map(x => { const [nom, a] = x.split('='); return {nom, cle: norm(nom), alias: a.split(','), sport: i === t.length - 1 ? 'rugby' : i === t.length - 2 ? '' : 'football'}; }));
const debute = (t, m) => (' ' + fold(t)).includes(' ' + m);
function resultats(m) {
  const eq = new Map(), co = new Map(), voit = (o, k, v) => { const x = o.get(k); if (x) x.n++; else o.set(k, {...v, n: 1}); };
  for (const g of dispo.value) { for (const x of g.e) if (debute(x.nom, m) || debute(x.brut, m) || (x.connu && CLUBS.some(c => c.cle === x.cle && c.alias.some(a => debute(a, m))))) voit(eq, x.cle + '@' + g.sport, {x, nom: x.nom, sport: g.sport}); if (g.comp && debute(g.comp, m)) voit(co, cleComp(g), {nom: g.comp, sport: g.sport}); }
  for (const c of CLUBS) if ((debute(c.nom, m) || c.alias.some(a => debute(a, m))) && ![...eq.keys()].some(k => k.split('@')[0] === c.cle)) eq.set(c.cle + '@' + c.sport, {x: {cle: c.cle, nom: c.nom}, nom: c.nom, sport: c.sport, n: 0});
  for (const [nom, sport, re] of COMPETITIONS) if (sport && (debute(nom, m) || re.test(m)) && !co.has(sport + '|' + nom)) co.set(sport + '|' + nom, {nom, sport, n: 0});
  const tri = o => [...o].sort((a, b) => b[1].n - a[1].n || a[1].nom.localeCompare(b[1].nom, 'fr')).filter(([, x], i) => (x.n ? i < 6 : i < 3)), t = now.value, rang = g => (g.debut <= t && g.fin > t ? 0 : g.debut > t ? 1 : 2);
  const l = dispo.value.filter(g => debute(g.titre + ' ' + (g.comp ?? '') + ' ' + g.e.map(x => x.brut).join(' '), m) || g.e.some(x => eq.has(x.cle + '@' + g.sport))).sort((a, b) => rang(a) - rang(b) || (rang(a) === 2 ? b.debut - a.debut : a.debut - b.debut));
  return {eq: tri(eq), co: tri(co), l};
}
const trouve = (cle, sport, nom, n, on, clic) => h('div', {key: cle, class: 'sp-m sp-r1'}, [picto(sport, 21), h('span', {class: 'grow'}, [h('b', {class: 'one'}, nom), h('small', [sport ? maj(sport) + ' · ' : '', n ? `${pluriel(n, 'match')} dans le guide` : 'aucun match dans le guide'])]), bouton('sp-b', on ? 'Suivi' : 'Suivre', clic, {'aria-pressed': on, 'aria-label': `${on ? 'Ne plus suivre' : 'Suivre'} ${nom}`})]);
function Page() {
  const mot = V.ref(''), cherche = V.ref(false), plus = V.ref(40), jour = V.ref(''), champ = V.ref(null);
  V.onMounted(() => { now.value = sec(); void lireGuides(); }); V.watch(vue, () => { jour.value = ''; }); V.watch([vue, mot, jour], () => { plus.value = 40; });
  /** Puces des jours, communes à « À venir » et « Replay ». Rend le jour choisi et la rangée. */
  const parDate = l => { const jours = [...new Set(l.map(g => A.day(g.debut, true)))], j = jours.includes(jour.value) ? jour.value : ''; return [j, jours.length > 1 ? h('div', {class: 'scroll sp-j', role: 'group', 'aria-label': 'Jour'}, ['', ...jours].map(x => bouton(['chip', {on: x === j}], x ? maj(x) : 'Tous', () => { jour.value = x; }, {key: x, 'aria-pressed': x === j}))) : null, j ? l.filter(g => A.day(g.debut, true) === j) : l]; };
  const chercher = () => { cherche.value = true; mot.value = ''; setTimeout(() => champ.value?.focus(), 60); }, fermer = () => { cherche.value = false; mot.value = ''; };
  const recherche = () => {
    const m = fold(mot.value), r = m.length > 1 ? resultats(m) : null, t = now.value, caches = r?.l.filter(cachee).length ?? 0, lot = r?.l.filter(g => !cachee(g)) ?? [];
    return h('div', {class: 'sp sp-cherche'}, [
      h('div', {class: 'sp-o1'}, [bouton('icon', [icone('back', 24)], fermer, {'aria-label': 'Fermer la recherche'}), h('input', {ref: champ, class: 'sp-i', type: 'search', enterkeyhint: 'search', placeholder: 'Équipe ou compétition', 'aria-label': 'Équipe ou compétition', value: mot.value, onInput: x => { mot.value = x.target.value; }, onKeydown: x => { if (x.key === 'Escape') fermer(); }})]),
      !r ? h('p', {class: 'dim sp-n'}, 'Tapez au moins deux lettres : un club, un pays, un championnat.') : null,
      r?.eq.length ? h('section', {class: 'sp-s'}, [h('h2', 'Équipes'), h('div', {class: 'sp-g'}, r.eq.map(([k, x]) => trouve(k, x.sport, x.nom, x.n, !!cleEquipe(x.x, x.sport), () => suivreEquipe(x.x, x.sport))))]) : null,
      r?.co.length ? h('section', {class: 'sp-s'}, [h('h2', 'Compétitions'), h('div', {class: 'sp-g'}, r.co.map(([k, x]) => trouve(k, x.sport, x.nom, x.n, !!prefs.value.suivis['comp:' + k], () => suivre('comp:' + k, x.nom))))]) : null,
      ...sections([['Matchs', lot, g => (ouvert(g) ? enDirectDe(g) : g.debut > t ? ligne(g, {infos: A.day(g.debut, true).toLowerCase(), fin: heure(g.debut)}) : rejouer(g, true))]], plus.value),
      lot.length > plus.value ? bouton('btn wide', `Voir plus (${lot.length - plus.value})`, () => { plus.value += 40; }) : null,
      caches ? bouton('btn wide', `${pluriel(caches, 'match')} masqué${caches > 1 ? 's' : ''} par votre filtre`, () => { filtre.value = true; }) : null,
      r && !r.l.length && !r.eq.length && !r.co.length ? h('p', {class: 'dim sp-n'}, 'Aucune équipe ni compétition de ce nom dans les programmes lus.') : null]);
  };
  return () => {
    const p = prefs.value; if (!pret.value) return h('div', {class: 'sp'});
    if (!p.cats) return h('div', {class: 'sp sp-vide'}, [h('h2', 'Vos matchs, sans chercher la chaîne'), h('p', {class: 'dim'}, 'Choisissez un match : CSTV trouve sa meilleure chaîne, le reprend au début quand c’est possible et ne montre pas le score.'), h('p', {class: 'dim small'}, 'Rien n’est demandé à votre fournisseur avant votre choix.'), A.demo.value ? h('p', {class: 'dim'}, 'La démo n’a pas de vrai guide : ajoutez votre fournisseur pour voir des matchs.') : bouton('btn main', 'Choisir mes catégories', () => { regle.value = true; })]);
    if (cherche.value) return recherche();
    const t = now.value, tous = visibles.value, e = etat.value, direct = tous.filter(ouvert).map(g => [g, suivi(g) * 2 + rejouable(g)]).sort((a, b) => b[1] - a[1]).map(x => x[0]), avenir = tous.filter(g => g.debut > t), replay = tous.filter(g => g.fin <= t).reverse();
    const v = vue.value || (direct.length || !avenir.length ? 'direct' : 'avenir'), reste = aLire().length, n = p.caches.length, suivis = Object.entries(p.suivis); let corps = [], total = 0;
    if (v === 'direct') { total = direct.length; corps = [direct[0] ? vedette(direct[0]) : null, ...sections([['Aussi en direct', direct.slice(1), enDirectDe]], plus.value)]; }
    if (v === 'avenir') { const [, puces, l] = parDate(avenir); total = l.length; corps = [puces, ...sections(parJour(l, heureDe), plus.value)]; }
    if (v === 'replay') {
      const [j, puces, l] = parDate(replay), r = j ? [] : tous.filter(g => g.debut <= t && reprise(g) && rejouable(g)).sort((a, b) => reprise(b).vu - reprise(a).vu), reste = l.filter(g => !r.includes(g)); total = r.length + reste.length;
      corps = [puces, total && p.spoil ? h('p', {class: 'dim sp-n row'}, [icone('hide', 18), 'Scores masqués, titres du guide compris']) : null, ...sections([['Reprendre', r, rejouer], ...parJour(reste, g => rejouer(g))], plus.value)];
    }
    if (v === 'equipes') {
      const l = tous.filter(suivi); total = l.length;
      corps = [h('div', {class: 'sp-2 sp-e1'}, [...suivis.map(([k, nom]) => bouton('chip', [nom, icone('x', 15)], () => suivre(k), {key: k, 'aria-label': `Ne plus suivre ${nom}`})), bouton('chip on', [icone('plus', 17), 'Ajouter'], chercher, {key: '+'})]), ...sections([['En direct', l.filter(ouvert), enDirectDe], ['Prochains matchs', l.filter(g => g.debut > t), heureDe, true], ['À revoir', l.filter(g => g.fin <= t).reverse(), g => rejouer(g), true]], plus.value)];
    }
    const vide = {direct: 'Aucun match en direct pour le moment.', avenir: 'Aucun match annoncé dans le guide.', replay: 'Aucun match terminé n’est gardé en replay.', equipes: suivis.length ? 'Aucun match de vos équipes dans le guide.' : 'Ajoutez une équipe ou une compétition : ses matchs arrivent ici et passent en premier sur l’accueil.'}[v];
    return h('div', {class: 'sp'}, [
      h('div', {class: 'sp-o1'}, [bouton('sp-i sp-ib', [icone('search', 19), h('span', {class: 'one'}, 'Équipe ou compétition')], chercher), bouton(['sp-c1', {on: n}], [icone('filter'), n ? h('b', n) : null], () => { filtre.value = true; }, {'aria-label': n ? `Filtrer, ${n} masqué${n > 1 ? 's' : ''}` : 'Filtrer'}), h('a', {class: 'sp-c1', href: '#/settings/matchs', 'aria-label': 'Réglages des matchs'}, [icone('gear', 21)])]),
      h('div', {class: 'sp-v', role: 'tablist', 'aria-label': 'Matchs'}, VUES.map(([id, nom]) => h('button', {type: 'button', key: id, role: 'tab', 'aria-selected': v === id, onClick: () => { vue.value = id; }}, [nom, id === 'direct' && direct.length ? h('i', direct.length) : null]))),
      e.marche ? h('div', {class: 'sp-p', role: 'status'}, [h('span', {class: 'grow'}, `Lecture des programmes… ${e.fait} / ${e.total} chaînes`), bouton('btn', 'Arrêter', () => { arret = true; }), h('span', {class: 'bar'}, [h('i', {style: {width: e.fait / Math.max(1, e.total) * 100 + '%'}})])]) : null,
      ...corps,
      total || (e.marche && v !== 'equipes') ? null : h('p', {class: 'dim sp-n'}, !groupes.value.length && e.total && e.vides === e.fait && !e.marche ? 'Votre fournisseur n’a envoyé aucun programme pour ces chaînes.' : vide),
      !total && !e.marche && n && dispo.value.length > tous.length ? bouton('btn', 'Voir mon filtre', () => { filtre.value = true; }) : null,
      total > plus.value ? bouton('btn wide', `Voir plus (${total - plus.value})`, () => { plus.value += 40; }) : null,
      !e.marche && reste ? bouton('btn wide', `Lire le guide de ${pluriel(Math.min(reste, lot_()), 'chaîne')}`, () => void lireGuides()) : null]);
  };
}

/* --- Filtre : dans l'espace Sport, gardé d'une fois sur l'autre --- */
const Filtre = {name: 'SportFiltre', setup() {
  const bilan = V.computed(() => {
    const m = new Map(), dans = (s, c) => { const k = cleSport(s); if (!m.has(k)) m.set(k, {k, nom: s ? maj(s) : 'Sport non reconnu', sport: s, n: 0, comps: new Map()}); const x = m.get(k); if (c != null && !x.comps.has(c)) x.comps.set(c, 0); return x; };
    for (const g of dispo.value) { const x = dans(g.sport, g.comp ?? ''); x.n++; x.comps.set(g.comp ?? '', x.comps.get(g.comp ?? '') + 1); }
    for (const c of prefs.value.caches) { const [s, comp] = c.split('|'); dans(s === '?' ? '' : s, comp); }
    return [...m.values()].sort((a, b) => !a.sport - !b.sport || b.n - a.n);
  }), deplie = V.ref(bilan.value[0]?.k);
  return () => {
    const c = prefs.value.caches, n = visibles.value.length;
    return h(A.Sheet, {title: 'Ce qui m’intéresse', big: true, help: 'Le reste disparaît de tout l’espace Sport et de l’accueil.', onClose: () => { filtre.value = false; }}, {default: () => [
      ...bilan.value.map(s => {
        const on = !c.includes(s.k), comps = [...s.comps].sort((a, b) => !a[0] - !b[0] || b[1] - a[1] || a[0].localeCompare(b[0], 'fr')), gardees = comps.filter(([x]) => !c.includes(s.k + '|' + x)).length, plie = deplie.value !== s.k || !on;
        return h('div', {key: s.k, class: ['sp-w1', {off: !on}]}, [h('div', {class: 'sp-w2'}, [
          h('button', {type: 'button', class: 'grow', disabled: !on, 'aria-expanded': !plie, onClick: () => { deplie.value = plie ? s.k : ''; }}, [picto(s.sport, 22), h('span', {class: 'grow'}, [h('b', s.nom), h('small', !on ? 'Masqué' : gardees === comps.length ? `Tout · ${pluriel(s.n, "match")}` : `${gardees} compétition${gardees > 1 ? 's' : ''} sur ${comps.length}`)]), on ? icone('down', 20, {class: plie ? '' : 'sp-up'}) : null]),
          h('button', {type: 'button', class: 'sp-sw', role: 'switch', 'aria-checked': on, 'aria-label': s.nom, onClick: () => basculer(s.k)}, [h('i', {class: ['tgl', {on}]})])]),
          plie ? null : h('div', {class: 'sp-w3'}, comps.map(([x, k]) => caseA(!c.includes(s.k + '|' + x), x || 'Compétition non reconnue', () => basculer(s.k + '|' + x), x || '?', k ? pluriel(k, 'match') : 'aucun')))]);
      }),
      bilan.value.length ? null : h('p', {class: 'dim small'}, 'Les sports et les compétitions s’affichent ici dès que des matchs ont été lus.'),
      c.length ? bouton('btn txt wide', 'Tout réafficher', () => regler({caches: []})) : null,
      bouton('btn main wide sp-go', `Voir ${pluriel(n, 'match')}`, () => { filtre.value = false; })]});
  };
}};

/* --- Catégories : le sport d'abord, puis toutes les autres ; jamais celles masquées dans CSTV --- */
const Regle = {name: 'SportRegle', setup() {
  const toutes = A.shown().filter(c => !ADULTE.test(c.n)), sport = toutes.filter(c => estSport(c.n)), autres = toutes.filter(c => !estSport(c.n)), fr = sport.filter(c => langueCat(c.n) === 'FR'), masquees = A.all().filter(c => c.off).length;
  const nb = new Map(); for (const g of A.groups()) for (const c of new Set(g.all.map(i => i.c))) nb.set(c, (nb.get(c) ?? 0) + 1);
  const choix = V.ref(new Set(prefs.value.cats ? lues.value : (fr.length ? fr : sport.slice(0, 3)).map(c => c.id))), mot = V.ref(''), max = V.ref(60), n = V.computed(() => chainesDe(A.groups(), choix.value, noms.value).size);
  const flip = id => { const s = new Set(choix.value); s.has(id) ? s.delete(id) : s.add(id); choix.value = s; };
  // Les catégories déjà choisies parmi « les autres » restent en tête de leur liste.
  const debut = new Set(choix.value), rangees = [...autres.filter(c => debut.has(c.id)), ...autres.filter(c => !debut.has(c.id))];
  return () => {
    const m = fold(mot.value), f = l => (m ? l.filter(c => fold(c.n).includes(m)) : l), a = f(sport), b = f(rangees), liste = l => h('div', {class: 'sp-g un'}, l.map(c => caseA(choix.value.has(c.id), c.n, () => flip(c.id), c.id, pluriel(nb.get(c.id) ?? 0, 'chaîne'))));
    return h(A.Sheet, {title: 'Catégories lues', big: true, help: 'CSTV cherche les matchs dans le guide de ces chaînes, deux à la fois, quand l’espace Sport est ouvert.', onClose: () => { regle.value = false; }}, {default: () => [
      h('input', {class: 'sp-i', type: 'search', placeholder: `Chercher parmi ${pluriel(toutes.length, 'catégorie')}`, 'aria-label': 'Chercher une catégorie', value: mot.value, onInput: x => { mot.value = x.target.value; }}),
      a.length || !m ? h('h3', {class: 'sp-h'}, ['Reconnues comme sport', h('i', a.length)]) : null, a.length ? liste(a) : !m ? h('p', {class: 'dim small'}, 'Aucune : choisissez parmi les autres celles qui contiennent des chaînes de sport.') : null,
      b.length ? h('h3', {class: 'sp-h'}, ['Toutes les autres', h('i', b.length)]) : null, b.length ? liste(b.slice(0, max.value)) : null,
      b.length > max.value ? bouton('btn wide', `Voir plus (${b.length - max.value})`, () => { max.value += 100; }) : null,
      m && !a.length && !b.length ? h('p', {class: 'dim small'}, 'Aucune catégorie ne correspond.') : null,
      masquees ? h('p', {class: 'dim small'}, masquees > 1 ? `Vos ${masquees} catégories masquées ne sont pas proposées.` : 'Votre catégorie masquée n’est pas proposée.') : null,
      bouton('btn main wide sp-go', choix.value.size ? `Lire ${pluriel(n.value, 'chaîne')}` : 'Choisissez au moins une catégorie', () => { regler({cats: [...choix.value]}); regle.value = false; if (tab.value) void lireGuides(); }, {disabled: !choix.value.size})]});
  };
}};

/* --- Paramètres › TV en direct & matchs --- */
/** Où vivent ces réglages, et ce qu'il reste à envoyer. */
function lieu() {
  const v = A.vault.value; if (!v) return h('p', {class: 'dim sp-n'}, 'Ces réglages restent sur cet appareil. Connectez votre compte CSTV pour les retrouver ailleurs.');
  const ici = A.connexion.value === 'in';
  return h('div', {class: 'sp-n sp-lieu', role: 'status'}, [h('p', {class: 'dim'}, [`Enregistrés dans le profil ${v.name}. `, !sale.value ? 'À jour sur votre compte CSTV.' : !ici ? 'Vos derniers changements partiront à la prochaine synchronisation.' : soucis.value ? 'Pas encore envoyés : ' + soucis.value : 'Envoi…']),
    sale.value && (!ici || soucis.value) ? bouton('btn', 'Synchroniser maintenant', () => (ici ? expedier() : void A.synchroniser())) : null]);
}
const hub = t => (prefs.value.cats ? t : Object.fromEntries(Object.entries(t).filter(([k]) => k !== 'matchs')));
function Reglages() {
  const p = prefs.value; if (!pret.value) return null;
  if (!p.cats) return h('div', {class: 'cards'}, [h('p', {class: 'dim'}, 'Rien n’est réglé pour ce profil.'), h('a', {class: 'btn main', href: '#/live/sport'}, 'Ouvrir l’espace Sport')]);
  const langues = [...new Set([p.langue, 'FR', ...[...chaines.value.values()].map(c => c.l)])].filter(Boolean).sort((a, b) => (b === 'FR') - (a === 'FR') || nomLangue(a).localeCompare(nomLangue(b), 'fr')).map(x => [x, nomLangue(x)]), n = p.caches.length;
  return h('div', {class: 'cards sp-reg'}, [lieu(),
    h(A.Choice, {modelValue: p.ouverture, 'onUpdate:modelValue': x => regler({ouverture: x}), title: 'TV en direct s’ouvre sur', help: 'L’onglet affiché en arrivant dans TV en direct.', options: OUVERTURES}),
    h('h2', {class: 'sp-reg2'}, 'Matchs'),
    ligneSet('Catégories lues', 'Où CSTV cherche les matchs', `${lues.value.length} sur ${A.shown().filter(c => !ADULTE.test(c.n)).length}`, () => { regle.value = true; }),
    h('section', {class: 'sec'}, [h('div', [h('h3', 'Choix de la chaîne'), h('p', 'Quand un match passe sur plusieurs chaînes.')]), h('div', {class: 'radios', role: 'radiogroup', 'aria-label': 'Choix de la chaîne'}, Object.entries(PRIORITES).map(([k, x]) => h('button', {type: 'button', key: k, class: 'radio', role: 'radio', 'aria-checked': p.priorite === k, onClick: () => regler({priorite: k})}, [h('i'), h('span', {class: 'grow'}, [h('b', x[0]), h('small', x[1])])])))]),
    h(A.Choice, {modelValue: p.langue, 'onUpdate:modelValue': x => regler({langue: x}), title: 'Langue des chaînes', help: 'D’après leur nom ou leur catégorie, pas d’après le son.', options: langues}),
    bascule('Sans spoiler', 'Masque les titres qui racontent la fin et confirme avant le direct', p.spoil, () => regler({spoil: !p.spoil})),
    bascule('Matchs sur l’accueil', 'Vos équipes en premier, puis les autres matchs', p.accueil, () => regler({accueil: !p.accueil})),
    ligneSet('Sports et compétitions', 'Le même choix que le bouton Filtrer', n ? `${n} masqué${n > 1 ? 's' : ''}` : 'Tout', () => { filtre.value = true; }),
    bouton('btn warn wide', 'Ne plus utiliser les matchs', () => { arret = true; regler({cats: null, ouverture: 'chaines'}); location.hash = '#/settings'; }),
    h('p', {class: 'dim sp-n'}, 'Les matchs viennent des titres du guide de votre fournisseur. CSTV n’affiche ni score ni statistique.')]);
}

/** Fiche d'un match. */
function Fiche(g) {
  const l = sourcesDe(g), t = now.value, direct = trier(l.filter(enDirect)), replays = trier(l.filter(garder)), commence = l.some(s => s.lecture.de <= t), rep = replays.length ? reprise(g) : null, sp = prefs.value.spoil;
  const vues = trier([...l.reduce((m, s) => { const k = s.nom + '|' + s.l + '|' + s.item.q + '|' + s.lecture.de, o = m.get(k); if (!o || (!o.item.arch && s.item.arch)) m.set(k, s); return m; }, new Map()).values()]);
  const s0 = replays[0] ?? direct[0] ?? vues[0], ordre = [...vues.filter(s => s.id === s0?.id), ...vues.filter(s => s.id !== s0?.id)], jouable = ordre.filter(s => garder(s) || enDirect(s)).length;
  const etatDe = s => (s === s0 && jouable ? 'Choisie' : s.lecture.de > t ? `À ${heure(s.lecture.de)}` : garder(s) ? 'Depuis le début' : enDirect(s) ? 'Direct seulement' : 'Sans replay'), chaine = x => (chaines.value.get(x.ch) ?? x.c)?.nom ?? '';
  const pourquoi = x => h('ul', raisons(g.tete, x).map(r => h('li', [h('b', `${r[0]} : ${r[1]}. `), r[2]]))), choixDe = (x, rep) => regler({choix: {...prefs.value.choix, [x.uid + '>' + g.cle]: rep}});
  const suit = (k, nom, on, clic) => bouton(['chip', {on}], nom, clic, {key: k, 'aria-pressed': on, 'aria-label': `${on ? 'Ne plus suivre' : 'Suivre'} ${nom}`});
  return h(A.Sheet, {key: 'fiche', title: g.titre, over: `${ouvert(g) ? 'En direct · ' : g.debut > t || g.fin < t ? A.day(g.debut, true) + ' · ' : ''}${sorte(g)} · ${horaire(g)}`, big: true, onClose: () => { fiche.value = null; }}, {default: () => [
    h('div', {class: 'sp-a'}, [
      rep ? bouton('btn main wide', `Reprendre à ${A.span(rep.pos - g.debut)} de match`, () => lancer(g, 'reprise')) : null,
      replays.length ? bouton(['btn wide', {main: !rep}], [h(A.Replay, {size: 18}), 'Depuis le début'], () => lancer(g, 'debut')) : null,
      direct.length ? bouton(['btn wide', {main: !replays.length}], replays.length ? 'Rejoindre le direct' : 'Regarder le direct', () => lancer(g, 'direct')) : null,
      !commence ? h('p', {class: 'dim'}, `Commence ${A.day(g.debut, true).toLowerCase()} à ${heure(g.debut)}.`) : !replays.length ? h('p', {class: 'dim small'}, direct.length ? 'Le début n’est pas disponible : aucune de ces chaînes ne propose de replay.' : 'Aucune chaîne ne garde ce match en replay.') : direct.length && sp ? h('p', {class: 'dim small'}, 'Le direct peut montrer le score tout de suite.') : null]),
    h('h3', {class: 'sp-h'}, ['Chaînes', ordre.length > 1 ? h('i', 'la meilleure en premier') : null]),
    h('div', {class: 'sp-g un'}, ordre.map(s => { const e = etatDe(s), clic = garder(s) ? () => lancer(g, 'debut', s) : enDirect(s) ? () => lancer(g, 'direct', s) : null; return h(clic ? 'button' : 'div', {key: s.id, class: ['sp-c', {on: e === 'Choisie'}], ...(clic && {type: 'button', onClick: clic})}, [logo(s), h('span', {class: 'grow'}, [h('b', {class: 'one'}, s.nom), h('small', [maj(infoSource(s)), s.redif ? `rediffusion ${A.day(s.lecture.de, true).toLowerCase()} ${heure(s.lecture.de)}` : ''].filter(Boolean).join(' · ')), h('small', {class: qualite.value.pannes[s.item.id] > sec() - JOUR ? 'sp-d' : ''}, maj(mesure(s)))]), h('span', {class: ['sp-e', {can: clic}]}, e)]); })),
    jouable > 1 ? h('p', {class: 'dim small'}, replays.length > 1 ? `Si ${s0.nom} coupe, la suivante reprend au même moment.` : `Si ${s0.nom} coupe, CSTV propose la suivante.`) : null,
    h('h3', {class: 'sp-h'}, 'Suivre'),
    h('div', {class: 'sp-2'}, [...g.e.map(x => suit(x.cle, x.nom, !!cleEquipe(x, g.sport), () => suivreEquipe(x, g.sport))), g.comp ? suit('comp', g.comp, !!prefs.value.suivis['comp:' + cleComp(g)], () => suivre('comp:' + cleComp(g), g.comp)) : null]),
    ...g.doutes.map(x => h('div', {key: x.uid, class: 'sp-q'}, [h('b', 'Est-ce le même match ?'), h('p', `${chaine(x)} · ${heure(x.de)} · ${titreSur(x, sp)}`), pourquoi(x), h('div', {class: 'sp-2'}, [bouton('btn', 'Autre match', () => choixDe(x, 'non')), bouton('btn main', 'C’est ce match', () => choixDe(x, 'oui'))])])),
    g.membres.length + g.redifs.length > 1 ? h('details', {class: 'sp-w'}, [h('summary', 'Pourquoi ces chaînes ensemble ?'), h('p', `Référence : ${chaine(g.tete)}, ${heure(g.tete.de)}, « ${titreSur(g.tete, sp)} ».`), ...[...g.membres, ...g.redifs].filter(x => x !== g.tete).map(x => h('div', {key: x.uid}, [h('p', [h('b', chaine(x)), ` · « ${titreSur(x, sp)} »${g.confirmes.includes(x.uid) ? ' · confirmé par vous' : ''}`]), pourquoi(x), g.confirmes.includes(x.uid) ? bouton('btn', 'Séparer', () => { const c = {...prefs.value.choix}; delete c[x.uid + '>' + g.cle]; regler({choix: c}); }) : null]))]) : null]});
}
function Global() {
  const g = fiche.value && groupes.value.find(x => x.cle === fiche.value), q = question.value;
  return [g ? Fiche(g) : null, filtre.value ? h(Filtre, {key: 'filtre'}) : null, regle.value ? h(Regle, {key: 'regle'}) : null,
    q ? h(A.Sheet, {key: 'question', title: 'Rejoindre le direct ?', center: true, onClose: () => { question.value = null; }}, {default: () => h('p', `Le match a commencé à ${heure(q.debut)}. L’image du direct peut montrer le score tout de suite.`), actions: () => [bouton('btn', 'Annuler', () => { question.value = null; }), bouton('btn main', 'Voir le direct', () => { question.value = null; q.oui(); })]}) : null];
}
/** Volet « Ce match » du lecteur. */
function Panneau() {
  const s = S.value, api = lecteur.value, ici = enCours(); if (!s || !api) return null;
  const replay = s.mode === 'replay', pos = api.at(), l = trier(s.l.filter(x => x === ici || (replay ? instant(ici, x, pos) != null : enDirect(x))));
  return h('div', {class: 'sp-l', 'data-scroll': ''}, [h('p', {class: 'dim small'}, replay ? 'Une autre chaîne reprend au même moment du match.' : 'Autres chaînes en direct pour ce match.'),
    ...l.map(x => h('button', {type: 'button', key: x.id, class: ['sp-c', {on: x === ici}], 'aria-current': x === ici ? 'true' : null, onClick: () => { if (x === ici) api.panel.value = ''; else if (!passer(x, api.at())) A.say('Ce moment n’est pas disponible sur cette chaîne.'); }}, [logo(x), h('span', {class: 'grow'}, [h('b', {class: 'one'}, x.nom), h('small', maj(infoSource(x)) + (x.redif ? ' · rediffusion' : '')), s.coupees.has(x.item.id) ? h('small', {class: 'sp-d'}, 'A coupé pendant cette lecture') : null]), h('span', {class: ['sp-e', {can: x !== ici}]}, x === ici ? 'En cours' : 'Passer ici')])),
    l.length < 2 ? h('p', {class: 'dim small'}, 'Aucune autre chaîne ne propose ce moment.') : null]);
}
Object.assign(app, {init, wipe, enter, onglet, player, fail, lost, short, guard, version, attente, veil, one: masque, tag, open, knows, show, hub, vu, attend, part, depose, rendu, recoit});
window.SPORT = app;
})();
