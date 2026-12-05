/**
 * /hanouka : la fête, ses sources, et une hanoukia qu'on allume à l'écran.
 *
 * Les branches sont DROITES, en diagonale, et non arrondies. Ce n'est pas un
 * parti graphique : Rachi sur Chemot 25, 32 écrit que les branches sortent
 * « לְכָאן וּלְכָאן בַּאֲלַכְסוֹן, נִמְשָׁכִים וְעוֹלִין », de part et d'autre en diagonale,
 * tirées et montantes jusqu'à la hauteur de la branche centrale, la plus basse
 * étant la plus longue. Le dessin suit cette description.
 *
 * Toutes les sources citées ici ont été ouvertes et lues sur Sefaria le
 * 5 décembre 2026 : Chabbat 21b, Rambam Hilkhot Meguila veHanouka 3 et 4,
 * Choulhan Aroukh Orah Hayim 672, Rachi sur Chemot 25, et les bénédictions
 * dans leur vocalisation du sidour.
 */

import { type Lang, altLinks, htmlAttrs, href, langSwitcher, colophon, t, retourTab, suivre } from "./i18n";

/** Premier soir de Hanouka, par année civile.
 *
 *  Calculé depuis Hebcal le 5 décembre 2026, calendrier de diaspora. La fête
 *  court de ce soir-là jusqu'à la tombée de la nuit huit jours plus tard. Le
 *  tableau s'arrête en 2036 : au-delà, la page cesse simplement de se parer,
 *  elle ne se trompe pas.
 */
const PREMIERS_SOIRS = [
  "2026-12-04", "2027-12-24", "2028-12-12", "2029-12-01", "2030-12-20",
  "2031-12-09", "2032-11-27", "2033-12-16", "2034-12-06", "2035-12-25",
  "2036-12-13",
] as const;

const JOUR = 86_400_000;

/** Le rang du jour civil dans la fête : 1 le jour du premier allumage, 9 le
 *  huitième jour, 0 hors de la fête.
 *
 *  Le calcul se fait de date à date, et non d'heure à heure, et c'est voulu.
 *  Un visiteur du 5 décembre au matin veut savoir ce qu'il allumera CE SOIR,
 *  pas ce qui brûlait hier. La page annonce donc le soir qui vient dès le
 *  matin, comme le fait un calendrier. L'heure exacte de l'allumage dépend du
 *  coucher du soleil et ne se devine pas depuis un serveur.
 */
/** Le fuseau qui fait foi pour compter les soirs.
 *
 *  Le Worker tourne en UTC, et compter les jours en UTC faisait retarder la
 *  page d'un soir entre minuit et une heure du matin, heure française : le
 *  6 décembre 2026 à 00 h 10 à Paris, elle annonçait encore le deuxième soir
 *  alors que le troisième venait. Une heure de faux par nuit, sur huit nuits,
 *  et précisément à l'heure où l'on rentre de l'allumage.
 *
 *  Paris plutôt que Jérusalem parce que le rav est à Marseille et que le
 *  public de ce site est francophone. Un visiteur en Israël verra le compte
 *  basculer une heure après sa propre minuit, ce qui est le moindre des deux
 *  décalages possibles.
 */
const FUSEAU = "Europe/Paris";

/** La date civile dans ce fuseau, en YYYY-MM-DD.
 *
 *  en-CA est le raccourci habituel pour obtenir ce format d'Intl sans
 *  recoller les morceaux à la main.
 */
function jourCivil(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSEAU,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function rangDuJour(now: Date = new Date()): number {
  const jour = Date.parse(`${jourCivil(now)}T00:00:00Z`);
  for (const d of PREMIERS_SOIRS) {
    const n = Math.round((jour - Date.parse(`${d}T00:00:00Z`)) / JOUR) + 1;
    if (n >= 1 && n <= 9) return n;
  }
  return 0;
}

/** Le soir qu'on allume aujourd'hui, de 1 à 8, ou null.
 *
 *  Nul le huitième jour : les lumières de la veille ont brûlé, on n'allume
 *  plus. La fête, elle, court encore.
 */
export function soirDeHanouka(now = new Date()): number | null {
  const n = rangDuJour(now);
  return n >= 1 && n <= 8 ? n : null;
}

/** La fête est-elle en cours ? Pour la parure du site. Le huitième jour en
 *  fait partie, même si l'on n'y allume plus. */
export const saisonHanouka = (now = new Date()): boolean => rangDuJour(now) > 0;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---------------------------------------------------------------------------
// La hanoukia
// ---------------------------------------------------------------------------

/** Le dessin, en SVG, branches droites.
 *
 *  Huit lumières à la même hauteur, le chamach plus haut au centre. Chaque
 *  branche part du fût central en ligne droite : la plus basse est la plus
 *  longue, comme l'écrit Rachi. Les positions sont numérotées de 1 à 8 en
 *  partant de la DROITE, car c'est l'ordre dans lequel on pose les lumières.
 */
function hanoukia(): string {
  const CX = 450, SOL = 470, HAUT = 182, CHAMACH = 108;
  const ecart = 62;
  const bras: string[] = [];
  const godets: string[] = [];
  const flammes: string[] = [];

  for (let k = 1; k <= 4; k++) {
    const attache = 268 + k * 44;              // plus la branche est basse, plus elle est longue
    for (const signe of [1, -1]) {
      const x = CX + signe * ecart * k;
      bras.push(`<line x1="${CX}" y1="${attache}" x2="${x}" y2="${HAUT}" />`);
      // Les lumières se numérotent de 1 à 8 en partant de l'extrémité DROITE,
      // car c'est là qu'on pose la première. k mesure l'éloignement du fût :
      // à droite, le plus éloigné est le premier ; à gauche, on continue.
      const pos = signe === 1 ? 5 - k : 4 + k;
      godets.push(godet(x, HAUT, pos));
      flammes.push(flamme(x, HAUT, pos));
    }
  }

  return `<svg class="hano" viewBox="0 0 900 520" role="img" aria-labelledby="hano-t">
  <title id="hano-t">Hanoukia à branches droites</title>
  <g class="fut">
    <line x1="${CX}" y1="${SOL}" x2="${CX}" y2="${CHAMACH + 26}" />
    ${bras.join("\n    ")}
    <path d="M ${CX - 96} ${SOL} L ${CX + 96} ${SOL} L ${CX + 64} ${SOL - 34} L ${CX - 64} ${SOL - 34} Z" class="pied" />
    <rect x="${CX - 120}" y="${SOL}" width="240" height="16" class="pied" />
  </g>
  ${godets.join("\n  ")}
  ${godet(CX, CHAMACH + 26, 0)}
  ${flammes.join("\n  ")}
  ${flamme(CX, CHAMACH + 26, 0)}
</svg>`;
}

function godet(x: number, y: number, pos: number): string {
  return `<g class="godet" data-pos="${pos}">
    <path d="M ${x - 17} ${y} L ${x + 17} ${y} L ${x + 11} ${y + 22} L ${x - 11} ${y + 22} Z" />
  </g>`;
}

function flamme(x: number, y: number, pos: number): string {
  return `<g class="flamme" data-pos="${pos}" aria-hidden="true">
    <ellipse cx="${x}" cy="${y - 26}" rx="13" ry="22" class="halo" />
    <path d="M ${x} ${y - 48} C ${x + 11} ${y - 33} ${x + 9} ${y - 18} ${x} ${y - 8}
             C ${x - 9} ${y - 18} ${x - 11} ${y - 33} ${x} ${y - 48} Z" class="feu" />
    <path d="M ${x} ${y - 32} C ${x + 5} ${y - 24} ${x + 4} ${y - 15} ${x} ${y - 10}
             C ${x - 4} ${y - 15} ${x - 5} ${y - 24} ${x} ${y - 32} Z" class="coeur" />
  </g>`;
}

// ---------------------------------------------------------------------------
// Les textes
// ---------------------------------------------------------------------------

const BENEDICTIONS = [
  {
    he: "בָּרוּךְ אַתָּה יְהֹוָה אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר חֲנֻכָּה",
    ph: "Baroukh ata Ado-naï, Elo-hénou mélekh haolam, acher kidechanou bemitsvotav vetsivanou lehadlik ner Hanouka.",
    fr: "Béni sois-tu, Éternel notre Dieu, Roi de l'univers, qui nous a sanctifiés par ses commandements et nous a ordonné d'allumer la lumière de Hanouka.",
    en: "Blessed are You, Lord our God, King of the universe, who sanctified us with His commandments and commanded us to kindle the light of Hanukkah.",
    quand: { fr: "Les huit soirs", en: "All eight nights", he: "בכל שמונת הלילות" },
  },
  {
    he: "בָּרוּךְ אַתָּה יְהֹוָה אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, שֶׁעָשָׂה נִסִּים לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה",
    ph: "Baroukh ata Ado-naï, Elo-hénou mélekh haolam, chéassa nissim laavoténou bayamim hahem bazman hazé.",
    fr: "Béni sois-tu, Éternel notre Dieu, Roi de l'univers, qui a fait des miracles pour nos pères, en ces jours-là, à cette époque.",
    en: "Blessed are You, Lord our God, King of the universe, who performed miracles for our fathers in those days, at this season.",
    quand: { fr: "Les huit soirs", en: "All eight nights", he: "בכל שמונת הלילות" },
  },
  {
    he: "בָּרוּךְ אַתָּה יְהֹוָה אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם, שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לַזְּמַן הַזֶּה",
    ph: "Baroukh ata Ado-naï, Elo-hénou mélekh haolam, chéhé'héyanou vekiyemanou vehigianou lazman hazé.",
    fr: "Béni sois-tu, Éternel notre Dieu, Roi de l'univers, qui nous a fait vivre, qui nous a maintenus et qui nous a fait parvenir à cette époque.",
    en: "Blessed are You, Lord our God, King of the universe, who has kept us alive, sustained us, and brought us to this season.",
    quand: { fr: "Le premier soir seulement", en: "First night only", he: "בלילה הראשון בלבד" },
  },
] as const;

/** Le chiour du rav sur la fête.
 *
 *  Un seul cours de la chaîne porte sur Hanouka. Son identifiant, son titre,
 *  son auteur et sa durée ont été relus auprès de YouTube (oEmbed) le
 *  5 décembre 2026 : « Hanouka, résister par la lumière », rav Meir Attal,
 *  683 secondes. Rien ici ne vient de ma mémoire.
 *
 *  Il est défini ici plutôt qu'importé de chiourim.ts, qui importe déjà ce
 *  module : un cycle d'import pour une ligne ne vaut pas la fragilité.
 */
const COURS = { id: "Gh0OFLHuDdU", min: 11 } as const;

/** Les mots mêmes du Choulhan Aroukh, cités sans vocalisation.
 *
 *  Le sidour est vocalisé, le Choulhan Aroukh ne l'est pas. Les versets et les
 *  bénédictions de cette page portent donc leur nikoud, et ces citations-ci
 *  n'en portent aucun : y en ajouter reviendrait à l'inventer. Les abréviations
 *  de l'imprimé sont gardées telles quelles (ואפי׳, וי״א, מצו׳), parce que
 *  c'est ainsi que le texte se présente à qui l'ouvre.
 *
 *  Lues sur Sefaria le 5 décembre 2026, édition Maginei Eretz, Lemberg 1893.
 */
const CITATIONS = {
  quiHabad: "וי\"א דכל אחד מבני הבית ידליק",
  quiSef: "ואפי' אם רבים בני הבית לא ידליקו יותר",
  ou: "מצו' להניחו בטפח הסמוך לפתח משמאל כדי שתהא מזוז' מימין ונר חנוכ' משמאל",
  vendredi: "בערב שבת מדליקין נר חנוכה תחלה ואח\"כ נר שבת",
  samedi: "מדליקין נר חנוכה בבית הכנסת קודם ההבדלה",
} as const;

/** Une colonne d'usage : ce qu'on fait, puis le texte qui le porte. */
interface Usage { clair: string; he?: string; tr?: string }

/** Une colonne de la comparaison des coutumes.
 *
 *  Le rav Meir Attal nous a demandé le 5 décembre 2026 que la page distingue
 *  Habad et Séfarade au lieu de donner une règle unique, parce que sur
 *  l'allumage les deux usages diffèrent pour de bon. L'étiquette porte donc le
 *  nom de la coutume, lisible d'un coup d'œil.
 */
function colonne(tag: string, u: Usage, cls: string): string {
  return `<article class="col ${cls}">
    <span class="tag">${esc(tag)}</span>
    <p class="cl">${esc(u.clair)}</p>
    ${u.he ? `<p class="qhe" lang="he" dir="rtl">${esc(u.he)}</p>` : ""}
    ${u.tr ? `<p class="qtr">${esc(u.tr)}</p>` : ""}
  </article>`;
}

const T = {
  fr: {
    title: "Hanouka · Mamash IA",
    desc: "Hanouka : la fève d'huile, les huit soirs, l'ordre d'allumage, les bénédictions, et une hanoukia à branches droites qu'on allume à l'écran. Sources ouvertes et citées.",
    h1: "<strong>Hanouka</strong>, huit soirs.",
    lead: "Ce qu'il faut savoir pour allumer, et pourquoi. Chaque règle vient d'un texte, ouvert et cité.",
    soirEnCours: "Ce soir",
    soirN: (n: number) => `${n}<sup>e</sup> soir`,
    premier: "1<sup>er</sup> soir",
    horsFete: "Hanouka n'a pas commencé, ou vient de s'achever. La hanoukia ci-dessous s'allume quand même, pour apprendre l'ordre.",
    huitieme: "Huitième jour. Les huit lumières ont brûlé cette nuit, on n'allume plus.",
    allumer: "Allumer",
    eteindre: "Tout éteindre",
    consigneHano: "On pose les lumières de droite à gauche, et on les allume de gauche à droite, en commençant par la plus récente. Cliquez une lumière, ou laissez le bouton faire.",
    branches: "Pourquoi les branches sont droites",
    branchesTexte: "La ménora du Temple est presque toujours dessinée avec des branches arrondies. Rachi, lui, décrit tout autre chose. Sur le verset « six branches sortiront de ses côtés », il écrit qu'elles sortent <em>de part et d'autre en diagonale, tirées et montantes</em> jusqu'à la hauteur de la branche centrale, la plus basse étant la plus longue. Des droites, donc, et non des arcs. Le Rambam a dessiné de sa main une ménora aux branches droites dans son commentaire sur la Michna, et c'est la forme que suit cette hanoukia.",
    branchesSource: "Rachi sur Chemot 25, 32",
    histoire: "Ce qui s'est passé",
    histoireTexte: "Le Rambam raconte en trois temps. Les rois de Grèce décrètent contre Israël, abolissent sa loi, l'empêchent d'étudier et de pratiquer, entrent dans le Sanctuaire et rendent impur ce qui était pur. Puis les Hasmonéens l'emportent et rendent la souveraineté à Israël pour plus de deux cents ans. Et le vingt-cinq Kislev, entrés dans le Sanctuaire, ils n'y trouvent qu'une seule fiole d'huile pure, de quoi éclairer un jour, et elle brûle huit jours, le temps de presser des olives et d'en tirer de l'huile pure.",
    histoireSource: "Rambam, Hilkhot Meguila veHanouka 3, 1 à 3",
    combien: "Combien de lumières",
    combienTexte: "La Guemara pose trois degrés. La mitsva, c'est une lumière par maison. Ceux qui tiennent à bien faire allument une lumière par personne. Et ceux qui tiennent à bien faire parmi ceux qui tiennent à bien faire ajoutent une lumière chaque soir. Là-dessus, Chammaï dit de commencer à huit et de décroître, Hillel dit de commencer à une et de croître. La loi suit Hillel, et la raison donnée est celle-ci : on monte en sainteté, on ne descend pas.",
    combienSource: "Chabbat 21b",
    quand: "À quelle heure",
    quandTexte: "On n'allume pas avant le coucher du soleil, mais à la fin de celui-ci, ni plus tard ni plus tôt. Qui est empêché peut allumer dès le plag haminha, à condition de mettre assez d'huile pour que la flamme tienne jusqu'à ce que le dernier passant ait quitté le marché.",
    quandSource: "Choulhan Aroukh, Orah Hayim 672, 1",
    bened: "Les bénédictions",
    benedNote: "On allume après avoir dit les bénédictions. Le chamach sert à allumer les autres et ne compte pas parmi les huit.",
    nerot: "Haneroth halalou",
    nerotTexte: "Ces lumières que nous allumons, c'est pour les miracles, les prodiges, les délivrances et les combats que tu as faits pour nos pères, en ces jours-là, à cette époque, par tes prêtres saints. Et pendant les huit jours de Hanouka, ces lumières sont saintes.",
    nerotHe: "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין עַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת וְעַל הַתְּשׁוּעוֹת וְעַל הַמִּלְחָמוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים. וְכָל מִצְוַת שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם",
    nerotSource: "Sidour, service de Hanouka",
    cours: "Le cours du rav",
    coursNote: "Rav Meir Attal, onze minutes sur la fête. La vidéo est hébergée par YouTube et lue au clic seulement, par youtube-nocookie : rien ne part avant que vous ne cliquiez.",
    coursTitre: "Hanouka, résister par la lumière",
    coursLire: "Lire",
    coursMin: "min",
    coursPlus: "Tous les chiourim",
    coursPrivacy: "Vie privée",
    tagHabad: "Habad",
    tagSef: "Séfarade",
    qui: "Qui allume",
    quiIntro: "Les coutumes se séparent ici, et le Choulhan Aroukh porte les deux avis dans un seul paragraphe.",
    quiHabadClair: "Le père et chaque garçon, chacun sa hanoukia.",
    quiHabadTr: "Le Rama, au nom du Rambam : certains disent que chacun des gens de la maison allume, et telle est la coutume répandue. Il ajoute qu'on posera les lumières de chacun à un endroit distinct, pour qu'on voie combien chacun allume.",
    quiSefClair: "Une seule hanoukia, et le chef de famille allume pour toute la maison.",
    quiSefTr: "Le Mehaber : même si les gens de la maison sont nombreux, ils n'allument pas davantage.",
    quiSource: "Choulhan Aroukh, Orah Hayim 671, 2",
    ou: "Où la poser",
    ouTr: "Il est prescrit de la poser dans le téfah proche de l'entrée, à gauche, pour que la mezouza soit à droite et la lumière de Hanouka à gauche. S'il n'y a pas de mezouza à cette porte, on la pose à droite.",
    ouHauteur: "Plus haut que trois téfahim, et c'est une mitsva de la poser plus bas que dix, ce que la fiche du rav rend par « moins de quatre-vingts centimètres environ ». Elle signale aussi l'autre usage, à la fenêtre donnant sur la rue.",
    ouSource: "Choulhan Aroukh, Orah Hayim 671, 7 et 671, 6",
    quandHabad: "Juste après le coucher du soleil.",
    quandSef: "À la sortie des étoiles.",
    quandDuree: "Dans les deux cas, il faut assez d'huile pour une demi-heure. Le Choulhan Aroukh demande que la flamme tienne jusqu'à ce que le dernier passant ait quitté le marché, « ce qui fait environ une demi-heure », et donc qu'on y mette cette mesure d'huile.",
    quandDureeSource: "Choulhan Aroukh, Orah Hayim 672, 2",
    chab: "Vendredi et samedi soir",
    chabIntro: "Deux fois au moins, la fête rencontre Chabbat, et l'ordre des gestes change.",
    chabVend: "Le vendredi, avant Chabbat",
    chabVendTr: "La veille de Chabbat, on allume d'abord la lumière de Hanouka, et ensuite celle de Chabbat. Le Rama ajoute qu'on dit les bénédictions comme en semaine, bien qu'on allume alors qu'il fait encore grand jour.",
    chabVendSource: "Choulhan Aroukh, Orah Hayim 679, 1",
    chabVendHuile: "La Michna Beroura précise qu'on allume après le plag haminha, qu'il faut assez d'huile pour tenir une demi-heure après la sortie des étoiles, et que si l'on n'en a pas pour toutes les lumières, l'une d'elles au moins doit tenir cette mesure. Elle ajoute qu'il convient de prier Minha avant d'allumer.",
    chabVendHuileSource: "Michna Beroura 679, 2",
    chabSam: "Le samedi soir, à la sortie de Chabbat",
    chabSamTr: "À la synagogue, on allume la lumière de Hanouka avant la havdala.",
    chabSamSource: "Choulhan Aroukh, Orah Hayim 681, 2",
    chabSamMb: "Pour la maison, la Michna Beroura rapporte que le Taz et plusieurs aharonim tiennent l'inverse, la havdala d'abord, parce qu'elle revient plus souvent. Elle conclut qu'à la synagogue on ne change pas l'usage reçu, et qu'à la maison celui qui fait comme l'un a bien fait, celui qui fait comme l'autre a bien fait.",
    chabSamMbSource: "Michna Beroura 681, 3",
    chabSamFiche: "La fiche du rav tranche pour sa communauté, et pour Habad comme pour les Séfarades : à la synagogue, la hanoukia puis la havdala ; à la maison, la havdala puis la hanoukia.",
    fiche: "Les usages pratiques de cette page viennent de la fiche de Rav Meir Attal, synagogue Ahavat Hinam, Or Torah Marseille. Les textes, eux, ont été ouverts et lus sur Sefaria.",
    nav: { etude: "L'étude", chiourim: "Chiourim", question: "Une question", install: "Installer le MCP" },
    uneQuestion: "Une question sur Hanouka ?",
    uneQuestionGo: "Posez-la",
  },
  en: {
    title: "Hanukkah · Mamash IA",
    desc: "Hanukkah: the cruse of oil, the eight nights, the order of kindling, the blessings, and a straight-branched hanukkiah you light on screen. Sources opened and cited.",
    h1: "<strong>Hanukkah</strong>, eight nights.",
    lead: "What you need in order to light, and why. Every rule comes from a text, opened and quoted.",
    soirEnCours: "Tonight",
    soirN: (n: number) => `Night ${n}`,
    premier: "First night",
    horsFete: "Hanukkah has not begun, or has just ended. The hanukkiah below still lights, so you can learn the order.",
    huitieme: "Eighth day. The eight lights burned last night; there is no more kindling.",
    allumer: "Light",
    eteindre: "Put out",
    consigneHano: "The lights are set from right to left, and kindled from left to right, starting with the newest one. Click a light, or let the button do it.",
    branches: "Why the branches are straight",
    branchesTexte: "The Temple menorah is almost always drawn with rounded branches. Rashi describes something else entirely. On the verse “six branches shall go out of its sides”, he writes that they go out <em>on each side slantwise, drawn out and rising</em> to the height of the central branch, the lowest being the longest. Straight lines, then, not arcs. The Rambam drew a straight-branched menorah by his own hand in his commentary on the Mishnah, and that is the shape this hanukkiah follows.",
    branchesSource: "Rashi on Exodus 25:32",
    histoire: "What happened",
    histoireTexte: "The Rambam tells it in three movements. The Greek kings decreed against Israel, nullified its law, kept it from study and from the commandments, entered the Sanctuary and made impure what was pure. Then the Hasmoneans prevailed and returned sovereignty to Israel for more than two hundred years. And on the twenty-fifth of Kislev, entering the Sanctuary, they found only one cruse of pure oil, enough for a single day, and it burned for eight, the time needed to crush olives and draw pure oil.",
    histoireSource: "Rambam, Laws of the Scroll and Hanukkah 3:1-3",
    combien: "How many lights",
    combienTexte: "The Gemara sets out three degrees. The mitzvah is one light per household. Those meticulous in mitzvot light one for each person. And the most meticulous of the meticulous add a light each night. On that, Shammai says start at eight and go down, Hillel says start at one and go up. The law follows Hillel, and the reason given is this: one rises in holiness, one does not come down.",
    combienSource: "Shabbat 21b",
    quand: "At what hour",
    quandTexte: "One does not light before sunset, but at the end of it, neither later nor earlier. Whoever is prevented may light from plag haminha onward, provided there is enough oil for the flame to hold until the last passer-by has left the marketplace.",
    quandSource: "Shulchan Arukh, Orach Chayim 672:1",
    bened: "The blessings",
    benedNote: "One lights after saying the blessings. The shamash serves to light the others and does not count among the eight.",
    nerot: "Hanerot halalu",
    nerotTexte: "These lights we kindle are for the miracles, the wonders, the deliverances and the battles You performed for our fathers, in those days, at this season, through Your holy priests. And throughout the eight days of Hanukkah, these lights are holy.",
    nerotHe: "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין עַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת וְעַל הַתְּשׁוּעוֹת וְעַל הַמִּלְחָמוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים. וְכָל מִצְוַת שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם",
    nerotSource: "Siddur, Hanukkah service",
    cours: "The rav's lesson",
    coursNote: "Rav Meir Attal, eleven minutes on the festival, in French. The video is hosted by YouTube and plays on click only, through youtube-nocookie: nothing leaves before you click.",
    coursTitre: "Hanouka, résister par la lumière",
    coursLire: "Play",
    coursMin: "min",
    coursPlus: "All the shiurim",
    coursPrivacy: "Privacy",
    tagHabad: "Chabad",
    tagSef: "Sephardi",
    qui: "Who lights",
    quiIntro: "The customs part company here, and the Shulchan Arukh carries both rulings in a single paragraph.",
    quiHabadClair: "The father and each son, every one his own hanukkiah.",
    quiHabadTr: "The Rema, in the name of the Rambam: some say that every one of the household members kindles, and such is the widespread custom. He adds that each should place his lights in a distinct spot, so that it is apparent how many each one is kindling.",
    quiSefClair: "A single hanukkiah, and the head of the household lights for everyone.",
    quiSefTr: "The Mechaber: even if the household members are many, they do not kindle more.",
    quiSource: "Shulchan Arukh, Orach Chayim 671:2",
    ou: "Where to place it",
    ouTr: "It is a mitzvah to place it in the handsbreadth closest to the entrance, on the left, so that the mezuzah is on the right and the Hanukkah light on the left. If that doorway has no mezuzah, it goes on the right.",
    ouHauteur: "Higher than three handsbreadths, and it is a mitzvah to place it lower than ten, which the rav's sheet renders as under about eighty centimetres. It also notes the other custom, at the window facing the street.",
    ouSource: "Shulchan Arukh, Orach Chayim 671:7 and 671:6",
    quandHabad: "Just after sunset.",
    quandSef: "At the emergence of the stars.",
    quandDuree: "Either way, there must be oil enough for half an hour. The Shulchan Arukh requires that the flame hold until the last passer-by has left the marketplace, which is about half an hour, and that one therefore put in that measure of oil.",
    quandDureeSource: "Shulchan Arukh, Orach Chayim 672:2",
    chab: "Friday and Saturday night",
    chabIntro: "At least twice, the festival meets Shabbat, and the order of the acts changes.",
    chabVend: "On Friday, before Shabbat",
    chabVendTr: "On the eve of Shabbat one kindles the Hanukkah light first, and the Shabbat light after it. The Rema adds that the blessings are said as on a weekday, even though one kindles while it is still broad daylight.",
    chabVendSource: "Shulchan Arukh, Orach Chayim 679:1",
    chabVendHuile: "The Mishnah Berurah specifies that one kindles after plag haminha, that there must be oil enough to burn half an hour past nightfall, and that if there is not enough for all the lights, at least one of them must hold that measure. It adds that it is fitting to pray Minha before kindling.",
    chabVendHuileSource: "Mishnah Berurah 679:2",
    chabSam: "On Saturday night, as Shabbat goes out",
    chabSamTr: "In the synagogue, the Hanukkah light is kindled before havdalah.",
    chabSamSource: "Shulchan Arukh, Orach Chayim 681:2",
    chabSamMb: "For the home, the Mishnah Berurah reports that the Taz and several later authorities hold the reverse, havdalah first, because it is the more frequent mitzvah. It concludes that in the synagogue the received custom is not changed, and that at home whoever does as the one master has done well, and whoever does as the other has done well.",
    chabSamMbSource: "Mishnah Berurah 681:3",
    chabSamFiche: "The rav's sheet rules for his community, for Chabad and Sephardim alike: in the synagogue, the hanukkiah then havdalah; at home, havdalah then the hanukkiah.",
    fiche: "The practical customs on this page come from the sheet by Rav Meir Attal, Ahavat Hinam synagogue, Or Torah Marseille. The texts themselves were opened and read on Sefaria.",
    nav: { etude: "The study", chiourim: "Shiurim", question: "Ask a question", install: "Install the MCP" },
    uneQuestion: "A question about Hanukkah?",
    uneQuestionGo: "Ask it",
  },
  he: {
    title: "חנוכה · Mamash IA",
    desc: "חנוכה: פך השמן, שמונת הלילות, סדר ההדלקה, הברכות, וחנוכייה בעלת קנים ישרים שמדליקים על המסך. מקורות שנפתחו וצוטטו.",
    h1: "<strong>חנוכה</strong>, שמונה לילות.",
    lead: "מה שצריך כדי להדליק, ולמה. כל הלכה באה ממקור שנפתח וצוטט.",
    soirEnCours: "הערב",
    soirN: (n: number) => `ליל ${n}`,
    premier: "הלילה הראשון",
    horsFete: "חנוכה טרם החל, או שזה עתה הסתיים. החנוכייה שלמטה נדלקת בכל זאת, כדי ללמוד את הסדר.",
    huitieme: "היום השמיני. שמונת הנרות דלקו הלילה, ואין מדליקין עוד.",
    allumer: "להדליק",
    eteindre: "לכבות",
    consigneHano: "מניחים את הנרות מימין לשמאל, ומדליקים משמאל לימין, החל בנר החדש. לחצו על נר, או תנו לכפתור לעשות זאת.",
    branches: "מדוע הקנים ישרים",
    branchesTexte: "מנורת המקדש מצוירת כמעט תמיד בקנים מעוגלים. רש״י מתאר דבר אחר לגמרי. על הפסוק ״ושישה קנים יוצאים מצידיה״ הוא כותב שהם יוצאים <em>לכאן ולכאן באלכסון, נמשכים ועולין</em> עד כנגד גובהה של מנורה, והתחתון ארוך ביותר. קווים ישרים, אם כן, ולא קשתות. הרמב״ם צייר במו ידיו מנורה בעלת קנים ישרים בפירושו למשנה, וזו הצורה שחנוכייה זו הולכת לפיה.",
    branchesSource: "רש״י על שמות כ״ה, ל״ב",
    histoire: "מה קרה",
    histoireTexte: "הרמב״ם מספר בשלושה שלבים. מלכי יוון גזרו גזרות על ישראל, ביטלו את דתם, לא הניחו להם לעסוק בתורה ובמצוות, נכנסו להיכל וטימאו את הטהרות. אחר כך גברו בני חשמונאי והחזירו מלכות לישראל יותר ממאתיים שנה. ובכ״ה בכסלו, משנכנסו להיכל, לא מצאו שמן טהור אלא פך אחד, ולא היה בו להדליק אלא יום אחד, והוא דלק שמונה ימים, עד שכתשו זיתים והוציאו שמן טהור.",
    histoireSource: "רמב״ם, הלכות מגילה וחנוכה ג, א-ג",
    combien: "כמה נרות",
    combienTexte: "הגמרא מציבה שלוש מדרגות. המצווה היא נר איש וביתו. המהדרין מדליקים נר לכל אחד ואחד. והמהדרין מן המהדרין מוסיפים נר בכל לילה. על כך בית שמאי אומרים להתחיל בשמונה ולפחות, ובית הלל אומרים להתחיל באחד ולהוסיף. ההלכה כבית הלל, והטעם שניתן הוא: מעלין בקודש ואין מורידין.",
    combienSource: "שבת כא ע״ב",
    quand: "באיזו שעה",
    quandTexte: "אין מדליקין קודם שתשקע החמה אלא עם סוף שקיעתה, לא מאחרים ולא מקדימים. ומי שטרוד יכול להדליק מפלג המנחה ולמעלה, ובלבד שייתן בה שמן עד שתכלה רגל מן השוק.",
    quandSource: "שולחן ערוך, אורח חיים תרע״ב, א",
    bened: "הברכות",
    benedNote: "מדליקים לאחר אמירת הברכות. השמש משמש להדליק את השאר ואינו נמנה בשמונה.",
    nerot: "הנרות הללו",
    nerotTexte: "הנרות הללו אנו מדליקין על הניסים ועל הנפלאות ועל התשועות ועל המלחמות שעשית לאבותינו בימים ההם בזמן הזה, על ידי כוהניך הקדושים. וכל שמונת ימי חנוכה הנרות הללו קודש הם.",
    nerotHe: "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין עַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת וְעַל הַתְּשׁוּעוֹת וְעַל הַמִּלְחָמוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים. וְכָל מִצְוַת שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם",
    nerotSource: "סידור, סדר הדלקת נר חנוכה",
    cours: "השיעור של הרב",
    coursNote: "הרב מאיר אטל, אחת עשרה דקות על החג, בצרפתית. הסרטון מתארח ביוטיוב ומתנגן בלחיצה בלבד, דרך youtube-nocookie: דבר אינו נשלח לפני שתלחצו.",
    coursTitre: "Hanouka, résister par la lumière",
    coursLire: "לצפייה",
    coursMin: "דק׳",
    coursPlus: "כל השיעורים",
    coursPrivacy: "פרטיות",
    tagHabad: "חב״ד",
    tagSef: "ספרד",
    qui: "מי מדליק",
    quiIntro: "כאן נחלקים המנהגים, והשולחן ערוך מביא את שתי הדעות בסעיף אחד.",
    quiHabadClair: "האב וכל בן, כל אחד חנוכייה משלו.",
    quiHabadTr: "הרמ״א, בשם הרמב״ם: ויש אומרים שכל אחד מבני הבית מדליק, וכן המנהג פשוט. והוא מוסיף שייתן כל אחד נרותיו במקום מיוחד, כדי שיהיה היכר כמה נרות מדליקין.",
    quiSefClair: "חנוכייה אחת, ובעל הבית מדליק עבור כל בני הבית.",
    quiSefTr: "המחבר: ואפילו אם רבים בני הבית, לא ידליקו יותר.",
    quiSource: "שולחן ערוך, אורח חיים תרע״א, ב",
    ou: "היכן מניחים",
    ouTr: "מצווה להניחו בטפח הסמוך לפתח משמאל, כדי שתהא מזוזה מימין ונר חנוכה משמאל. ואם אין מזוזה באותו פתח, מניחו מימין.",
    ouHauteur: "למעלה משלושה טפחים, ומצווה להניחו למטה מעשרה, מה שהדף של הרב מתרגם לפחות משמונים סנטימטר בערך. הוא מציין גם את המנהג האחר, בחלון הפונה לרחוב.",
    ouSource: "שולחן ערוך, אורח חיים תרע״א, ז ותרע״א, ו",
    quandHabad: "מיד לאחר שקיעת החמה.",
    quandSef: "בצאת הכוכבים.",
    quandDuree: "בשני המנהגים צריך שמן לחצי שעה. השולחן ערוך דורש שתדלק עד שתכלה רגל מן השוק, שהוא כמו חצי שעה, ולכן ייתן בה שיעור זה של שמן.",
    quandDureeSource: "שולחן ערוך, אורח חיים תרע״ב, ב",
    chab: "ערב שבת ומוצאי שבת",
    chabIntro: "פעמיים לפחות פוגש החג את השבת, וסדר המעשים משתנה.",
    chabVend: "בערב שבת",
    chabVendTr: "בערב שבת מדליקין נר חנוכה תחילה ואחר כך נר שבת. הרמ״א מוסיף שמברכים עליהם כמו בחול, אף על פי שמדליקין בעוד היום גדול.",
    chabVendSource: "שולחן ערוך, אורח חיים תרע״ט, א",
    chabVendHuile: "המשנה ברורה מדייקת שמדליקין לאחר פלג המנחה, שצריך שמן שידלק חצי שעה אחר צאת הכוכבים, ושאם אין די לכל הנרות, אחת מהן לפחות תדלק שיעור זה. ומוסיפה שנכון לכתחילה להתפלל מנחה תחילה ואחר כך להדליק.",
    chabVendHuileSource: "משנה ברורה תרע״ט, ב",
    chabSam: "במוצאי שבת",
    chabSamTr: "בבית הכנסת מדליקין נר חנוכה קודם ההבדלה.",
    chabSamSource: "שולחן ערוך, אורח חיים תרפ״א, ב",
    chabSamMb: "לעניין הבית, המשנה ברורה מביאה שהט״ז וכמה אחרונים סוברים להפך, הבדלה תחילה, משום שהיא תדירה. ומסקנתה שבבית הכנסת אין לשנות את המנהג, ובבית דעביד כמר עביד ודעביד כמר עביד.",
    chabSamMbSource: "משנה ברורה תרפ״א, ג",
    chabSamFiche: "הדף של הרב מכריע עבור קהילתו, לחב״ד ולספרדים כאחד: בבית הכנסת, חנוכייה ואחר כך הבדלה; בבית, הבדלה ואחר כך חנוכייה.",
    fiche: "המנהגים המעשיים בדף זה באים מהדף של הרב מאיר אטל, בית הכנסת אהבת חינם, אור תורה מרסיי. המקורות עצמם נפתחו ונקראו בספריא.",
    nav: { etude: "הלימוד", chiourim: "שיעורים", question: "שאלה", install: "התקנת ה-MCP" },
    uneQuestion: "שאלה על חנוכה?",
    uneQuestionGo: "לשאול",
  },
} as const;

// ---------------------------------------------------------------------------
// La parure du site pendant la fête
// ---------------------------------------------------------------------------

/** Le ruban discret posé en tête des pages pendant les huit soirs.
 *
 *  Styles compris, pour qu'il tienne seul quelle que soit la feuille de style
 *  de la page qui l'appelle, comme le composant Instagram.
 */
export function rubanHanouka(lang: Lang, now = new Date()): string {
  const rang = rangDuJour(now);
  if (rang === 0) return "";
  const n = soirDeHanouka(now);
  const s = T[lang];
  const mot = t(lang, { fr: "Hanouka", en: "Hanukkah", he: "חנוכה" });
  const soir = n === null ? s.huitieme : n === 1 ? s.premier : s.soirN(n);
  const allumees = n ?? 8;
  const lampes = Array.from({ length: 8 }, (_, i) =>
    `<i class="hl${i < allumees ? " on" : ""}"></i>`).join("");
  return `<style>
  .hruban { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap;
    margin:.2rem 0 1.1rem; padding:.5rem .8rem; background:rgba(8,42,153,.055);
    border-inline-start:3px solid #ffd23f; font-size:.86rem; color:#082a99; }
  .hruban a { color:inherit; text-decoration:none; border-bottom:1px solid rgba(8,42,153,.28); }
  .hruban a:hover { border-bottom-color:#ffd23f; }
  .hruban b { font-weight:700; }
  .hlampes { display:inline-flex; gap:5px; align-items:flex-end; }
  .hruban .hl { display:block; width:5px; height:15px; background:rgba(8,42,153,.17); border-radius:1px; }
  .hruban .hl.on { background:#ffd23f; box-shadow:0 0 7px rgba(255,210,63,.95); height:19px; }
  @media print { .hruban { display:none; } }
</style>
<p class="hruban"><span class="hlampes">${lampes}</span>
  <span><b>${esc(mot)}</b>, ${soir}${n === null ? "" : "."}</span>
  <a href="${href(lang, "/hanouka")}">${t(lang, {
    fr: "Les sources, et la hanoukia à allumer",
    en: "The sources, and the hanukkiah to light",
    he: "המקורות, והחנוכייה להדלקה",
  })}</a></p>`;
}

// ---------------------------------------------------------------------------
// La page
// ---------------------------------------------------------------------------

export function hanoukaHtml(lang: Lang, now = new Date()): string {
  const s = T[lang];
  const n = soirDeHanouka(now);
  const rang = rangDuJour(now);
  const soirTitre = n === null ? "" : (n === 1 ? s.premier : s.soirN(n));

  const bened = BENEDICTIONS.map((b, i) => `<article class="ben${i === 2 ? " ben1" : ""}">
    <span class="bquand">${esc(b.quand[lang])}</span>
    <p class="bhe" lang="he" dir="rtl">${b.he}</p>
    <p class="bph">${esc(b.ph)}</p>
    <p class="btr">${esc(lang === "en" ? b.en : lang === "he" ? "" : b.fr)}</p>
  </article>`).join("\n");

  const duo = (habad: Usage, sefarade: Usage) => `<div class="duo">
    ${colonne(s.tagHabad, habad, "habad")}
    ${colonne(s.tagSef, sefarade, "sef")}
  </div>`;

  const section = (titre: string, texte: string, source: string) => `<section class="bloc">
    <h2>${esc(titre)}</h2>
    <p>${texte}</p>
    <p class="src">${esc(source)}</p>
  </section>`;

  return `<!doctype html>
<html ${htmlAttrs(lang)}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.title)}</title>
<meta name="description" content="${esc(s.desc)}">
${altLinks(lang, "/hanouka")}
<link rel="icon" href="/icon.png" type="image/png">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.desc)}">
<meta property="og:image" content="https://mamash-ia.com/og.png?v=2">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-NG6P5HPH9K"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-NG6P5HPH9K');
</script>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600;7..72,700&family=Fraunces:opsz,wght@9..144,300;9..144,600&family=Frank+Ruhl+Libre:wght@400;700&family=Rubik:wght@900&display=swap');
  :root { --paper:#f7f6f1; --ink:#082a99; --pop:#ffd23f; --ink-15:rgba(8,42,153,.14); --muted:rgba(8,42,153,.65); --ease:cubic-bezier(0.16,1,0.3,1); }
  * { box-sizing:border-box; margin:0; }
  body { background:var(--paper); color:var(--ink); font:17px/1.7 "Literata","Frank Ruhl Libre",Georgia,serif; padding:0 4vw 5rem; }
  ::selection { background:var(--pop); color:var(--ink); }
  main { max-width:980px; margin:0 auto; }
  a { color:var(--ink); }
  nav { display:flex; justify-content:space-between; align-items:baseline; padding:1.1rem 0; font-size:.92rem; }
  nav .wm { font-family:"Rubik","Arial Black",sans-serif; font-weight:900; font-size:.92rem; text-transform:uppercase; letter-spacing:.05em; text-decoration:none; direction:ltr; }
  nav .wm b { font-weight:inherit; border-bottom:3px solid var(--pop); padding-bottom:1px; }
  nav .wm img { width:34px; height:34px; border-radius:50%; vertical-align:-11px; margin-inline-end:.55rem; }
  nav .r { display:flex; gap:1.1rem; align-items:center; }
  nav .r a { font-family:"Rubik","Arial Black",sans-serif; font-weight:900; font-size:.7rem; letter-spacing:.09em; text-transform:uppercase; text-decoration:none; }
  nav .r a:hover { text-decoration:underline; }
  [dir="rtl"] nav .r a { font-size:.8rem; letter-spacing:.02em; }
  nav .r a strong { background:var(--pop); color:var(--ink); padding:.2rem .55rem .24rem; font-weight:inherit; }
  nav .r a:hover strong { background:var(--ink); color:var(--pop); }
  h1 { font-family:"Fraunces","Frank Ruhl Libre",Georgia,serif; font-weight:300; font-size:clamp(2.2rem,6vw,3.8rem); line-height:1.06; letter-spacing:-.02em; margin:.8rem 0 .5rem; }
  h1 strong { font-weight:600; }
  .lead { color:var(--muted); max-width:60ch; }

  /* ---- la hanoukia ---- */
  .scene { margin:2.2rem 0 0; background:var(--ink); padding:1.6rem 1.2rem 1.2rem; }
  .hano { display:block; width:100%; height:auto; max-height:52vh; }
  .hano .fut line { stroke:var(--pop); stroke-width:9; stroke-linecap:round; }
  .hano .pied { fill:var(--pop); }
  .hano .godet path { fill:var(--pop); }
  .hano .flamme { opacity:0; transition:opacity .45s var(--ease); }
  .hano .flamme.on { opacity:1; }
  .hano .halo { fill:#ffd23f; opacity:.20; }
  .hano .feu { fill:#ffd23f; }
  .hano .coeur { fill:#fff8dd; }
  .hano .flamme.on .feu { animation:vacille 2.4s ease-in-out infinite; transform-origin:center bottom; }
  .hano .godet { cursor:pointer; }
  .hano .godet:hover path { fill:#fff8dd; }
  @keyframes vacille { 0%,100% { transform:scaleY(1) } 42% { transform:scaleY(.9) translateX(.6px) } 68% { transform:scaleY(1.06) } }
  @media (prefers-reduced-motion:reduce) { .hano .flamme.on .feu { animation:none } }
  .cmds { display:flex; gap:.7rem; align-items:center; flex-wrap:wrap; margin-top:1rem; }
  .cmds button { font:900 .68rem/1 "Rubik","Arial Black",sans-serif; letter-spacing:.09em; text-transform:uppercase; border:0; cursor:pointer; padding:.7rem .95rem .74rem; background:var(--pop); color:var(--ink); transition:background .3s var(--ease), color .3s var(--ease); }
  .cmds button:hover { background:#fff8dd; }
  .cmds .eteins { background:transparent; color:var(--pop); border:1px solid rgba(255,210,63,.45); }
  .cmds .eteins:hover { background:rgba(255,210,63,.14); }
  .cmds .soir { color:#fff8dd; font-size:.9rem; margin-inline-start:auto; }
  .consigne { color:rgba(255,248,221,.78); font-size:.88rem; margin-top:.8rem; max-width:62ch; }

  /* ---- le corps ---- */
  .bloc { margin:2.6rem 0 0; max-width:66ch; }
  .bloc h2 { font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1.5rem; margin:0 0 .6rem; }
  .bloc p { margin:0 0 .5rem; }
  .src { font-size:.84rem; color:var(--muted); border-inline-start:3px solid var(--pop); padding-inline-start:.6rem; }
  .bened { margin:2.6rem 0 0; }
  .bened h2 { font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1.5rem; margin:0 0 .3rem; }
  .bnote { color:var(--muted); font-size:.92rem; margin-bottom:1.1rem; max-width:62ch; }
  .ben { border-top:1px solid var(--ink-15); padding:1.1rem 0; }
  .ben:last-child { border-bottom:1px solid var(--ink-15); }
  .bquand { font:900 .62rem/1 "Rubik","Arial Black",sans-serif; letter-spacing:.11em; text-transform:uppercase; color:var(--ink); background:var(--pop); padding:.3rem .5rem .34rem; display:inline-block; }
  .ben1 .bquand { background:var(--ink-15); color:var(--muted); }
  .bhe { font-family:"Frank Ruhl Libre",serif; font-size:1.35rem; line-height:1.85; margin:.7rem 0 .3rem; }
  .bph { font-style:italic; color:var(--muted); margin:0 0 .3rem; }
  .btr { margin:0; }
  .nerot { margin:2.6rem 0 0; background:rgba(8,42,153,.05); padding:1.3rem 1.2rem; max-width:70ch; }
  .nerot h2 { font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1.3rem; margin:0 0 .6rem; }
  .nerot .bhe { font-size:1.2rem; }
  /* ---- les deux coutumes, côte à côte ---- */
  .duo { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:1rem; margin:1.1rem 0 1.1rem; }
  @media (max-width:640px) { .duo { grid-template-columns:1fr; } }
  .col { border:1.5px solid var(--ink-15); padding:1rem 1.05rem 1.05rem; }
  .col .tag { font:900 .62rem/1 "Rubik","Arial Black",sans-serif; letter-spacing:.11em; text-transform:uppercase; padding:.3rem .5rem .34rem; display:inline-block; margin:0 0 .7rem; }
  [dir="rtl"] .col .tag { font-family:"Frank Ruhl Libre",serif; font-weight:700; font-size:.76rem; letter-spacing:.02em; }
  .col.habad .tag { background:var(--pop); color:var(--ink); }
  .col.sef .tag { background:var(--ink); color:var(--pop); }
  .col .cl { font-weight:600; margin:0; }
  .col .qtr { margin:0; font-size:.92rem; color:var(--muted); }
  .qhe { font-family:"Frank Ruhl Libre",serif; font-size:1.12rem; line-height:1.8; margin:.55rem 0; }
  .bloc h3 { font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1.14rem; margin:1.7rem 0 .4rem; }
  [dir="rtl"] .bloc h3 { font-family:"Frank Ruhl Libre",Georgia,serif; font-weight:700; }
  .fichetr { border-inline-start:3px solid var(--ink); padding-inline-start:.6rem; margin:.9rem 0 0; font-size:.93rem; }
  .fiche { margin:2.2rem 0 0; max-width:66ch; border-top:1px solid var(--ink-15); padding-top:.9rem; font-size:.86rem; color:var(--muted); }
  /* ---- le chiour du rav : lecture au clic, rien avant ---- */
  .cours { margin:3rem 0 0; max-width:66ch; }
  .cours h2 { font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1.5rem; margin:0 0 .5rem; }
  .cnote { color:var(--muted); font-size:.92rem; margin:0 0 1.1rem; max-width:58ch; }
  .cours .v { cursor:pointer; margin:0; max-width:34rem; }
  .cours .th { position:relative; display:block; aspect-ratio:16/9; overflow:hidden; border:1.5px solid var(--ink-15); background:var(--ink-15); transition:border-color .3s var(--ease); }
  .cours .v:hover .th { border-color:var(--ink); }
  .cours .th img { width:100%; height:100%; object-fit:cover; display:block; }
  .cours .th iframe { position:absolute; inset:0; width:100%; height:100%; border:0; }
  .cours .pl { position:absolute; inset-inline-start:.7rem; bottom:.55rem; font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1rem; color:#fff; text-shadow:0 1px 4px rgba(0,0,0,.55); }
  [dir="rtl"] .cours .pl { font-family:"Frank Ruhl Libre",Georgia,serif; font-weight:700; }
  .cours .v:hover .pl::before { content:"→ "; }
  [dir="rtl"] .cours .v:hover .pl::before { content:"← "; }
  .cours figcaption { padding:.55rem .1rem 0; display:flex; gap:.8rem; align-items:baseline; }
  .cours .vt { font-size:.95rem; line-height:1.45; flex:1; min-width:0; overflow-wrap:anywhere; }
  .cours .vd { font-size:.78rem; letter-spacing:.1em; opacity:.55; white-space:nowrap; font-variant-numeric:tabular-nums; }
  .cplus { margin:.9rem 0 0; font-size:.86rem; color:var(--muted); }
  .cplus a { color:var(--muted); text-decoration:none; border-bottom:1px solid var(--ink-15); }
  .cplus a:hover { color:var(--ink); border-bottom-color:var(--pop); }
  .pose { margin:3rem 0 0; border-top:3px solid var(--pop); padding-top:1.3rem; }
  .pose h2 { font-family:"Fraunces",Georgia,serif; font-weight:600; font-size:1.3rem; margin:0 0 .7rem; }
  .pose a { display:inline-block; font:900 .66rem/1 "Rubik","Arial Black",sans-serif; letter-spacing:.09em; text-transform:uppercase; text-decoration:none; background:var(--ink); color:var(--pop); padding:.68rem .9rem .72rem; }
  .pose a:hover { background:var(--pop); color:var(--ink); }
  footer { margin-top:3.5rem; border-top:1px solid var(--ink-15); padding-top:1.1rem; font-size:.82rem; color:var(--muted); }
</style>
</head>
<body>
<main>
  <nav>
    <a class="wm" href="${href(lang, "/")}"><img src="/icon.png" alt="" width="34" height="34"><b>Mamash</b>&nbsp;IA</a>
    <span class="r"><a href="${href(lang, "/etude")}">${s.nav.etude}</a><a href="${href(lang, "/chiourim")}">${s.nav.chiourim}</a><a href="${href(lang, "/question")}">${s.nav.question}</a><a href="${href(lang, "/install")}"><strong>${s.nav.install}</strong></a>${langSwitcher(lang, "/hanouka")}</span>
  </nav>

  <h1>${s.h1}</h1>
  <p class="lead">${esc(s.lead)}</p>

  <div class="scene">
    ${hanoukia()}
    <div class="cmds">
      <button type="button" id="allume">${esc(s.allumer)}</button>
      <button type="button" class="eteins" id="eteins">${esc(s.eteindre)}</button>
      <span class="soir">${n === null ? esc(rang === 9 ? s.huitieme : s.horsFete) : `${esc(s.soirEnCours)} : ${soirTitre}`}</span>
    </div>
    <p class="consigne">${esc(s.consigneHano)}</p>
  </div>

  ${section(s.branches, s.branchesTexte, s.branchesSource)}
  ${section(s.histoire, esc(s.histoireTexte), s.histoireSource)}
  ${section(s.combien, esc(s.combienTexte), s.combienSource)}

  <section class="bloc">
    <h2>${esc(s.qui)}</h2>
    <p>${esc(s.quiIntro)}</p>
    ${duo(
      { clair: s.quiHabadClair, he: CITATIONS.quiHabad, tr: s.quiHabadTr },
      { clair: s.quiSefClair, he: CITATIONS.quiSef, tr: s.quiSefTr },
    )}
    <p class="src">${esc(s.quiSource)}</p>
  </section>

  <section class="bloc">
    <h2>${esc(s.quand)}</h2>
    ${duo({ clair: s.quandHabad }, { clair: s.quandSef })}
    <p>${esc(s.quandTexte)}</p>
    <p class="src">${esc(s.quandSource)}</p>
    <p>${esc(s.quandDuree)}</p>
    <p class="src">${esc(s.quandDureeSource)}</p>
  </section>

  <section class="bloc">
    <h2>${esc(s.ou)}</h2>
    <p class="qhe" lang="he" dir="rtl">${esc(CITATIONS.ou)}</p>
    <p>${esc(s.ouTr)}</p>
    <p>${esc(s.ouHauteur)}</p>
    <p class="src">${esc(s.ouSource)}</p>
  </section>

  <section class="bloc">
    <h2>${esc(s.chab)}</h2>
    <p>${esc(s.chabIntro)}</p>

    <h3>${esc(s.chabVend)}</h3>
    <p class="qhe" lang="he" dir="rtl">${esc(CITATIONS.vendredi)}</p>
    <p>${esc(s.chabVendTr)}</p>
    <p class="src">${esc(s.chabVendSource)}</p>
    <p>${esc(s.chabVendHuile)}</p>
    <p class="src">${esc(s.chabVendHuileSource)}</p>

    <h3>${esc(s.chabSam)}</h3>
    <p class="qhe" lang="he" dir="rtl">${esc(CITATIONS.samedi)}</p>
    <p>${esc(s.chabSamTr)}</p>
    <p class="src">${esc(s.chabSamSource)}</p>
    <p>${esc(s.chabSamMb)}</p>
    <p class="src">${esc(s.chabSamMbSource)}</p>
    <p class="fichetr">${esc(s.chabSamFiche)}</p>
  </section>

  <p class="fiche">${esc(s.fiche)}</p>

  <section class="cours">
    <h2>${esc(s.cours)}</h2>
    <p class="cnote">${esc(s.coursNote)}</p>
    <figure class="v" data-id="${COURS.id}">
      <span class="th"><img loading="lazy" width="480" height="360" src="https://i.ytimg.com/vi/${COURS.id}/hqdefault.jpg" alt=""><span class="pl">[ ${esc(s.coursLire)} ]</span></span>
      <figcaption><span class="vt">${esc(s.coursTitre)}</span><span class="vd">${COURS.min} ${esc(s.coursMin)}</span></figcaption>
    </figure>
    <p class="cplus"><a href="${href(lang, "/chiourim")}">${esc(s.coursPlus)}</a> · <a href="${href(lang, "/privacy")}">${esc(s.coursPrivacy)}</a></p>
  </section>

  <section class="bened">
    <h2>${esc(s.bened)}</h2>
    <p class="bnote">${esc(s.benedNote)}</p>
    ${bened}
  </section>

  <section class="nerot">
    <h2>${esc(s.nerot)}</h2>
    <p class="bhe" lang="he" dir="rtl">${s.nerotHe}</p>
    <p>${esc(s.nerotTexte)}</p>
    <p class="src">${esc(s.nerotSource)}</p>
  </section>

  <section class="pose">
    <h2>${esc(s.uneQuestion)}</h2>
    <a href="${href(lang, "/question")}">${esc(s.uneQuestionGo)}</a>
  </section>

  <footer>${colophon(lang)}${suivre(lang)}</footer>
</main>
${retourTab(lang, "/hanouka")}
<div class="rcale"></div>
<script>
(function () {
  var SOIR = ${n === null ? 0 : n};
  // Les lumières sont numérotées de 1 à 8 depuis la DROITE, dans l'ordre où on
  // les pose. On les allume dans l'ordre inverse, en commençant par la plus
  // récente, c'est-à-dire celle du soir en cours.
  function flamme(p) { return document.querySelector('.flamme[data-pos="' + p + '"]'); }
  function allumee(p) { var f = flamme(p); return f && f.classList.contains("on"); }
  function basculer(p) { var f = flamme(p); if (f) f.classList.toggle("on"); }

  document.querySelectorAll(".godet").forEach(function (g) {
    g.addEventListener("click", function () { basculer(+g.getAttribute("data-pos")); });
  });

  document.getElementById("allume").addEventListener("click", function () {
    var n = SOIR || 1;
    flamme(0).classList.add("on");          // le chamach d'abord
    var k = 0;
    (function suite() {
      if (k >= n) return;
      basculerVers(n - k, true);            // la plus récente d'abord
      k += 1;
      setTimeout(suite, 420);
    })();
  });

  function basculerVers(p, on) {
    var f = flamme(p);
    if (f) f.classList[on ? "add" : "remove"]("on");
  }

  document.getElementById("eteins").addEventListener("click", function () {
    document.querySelectorAll(".flamme").forEach(function (f) { f.classList.remove("on"); });
  });

  // À l'arrivée, la hanoukia du soir est déjà allumée : c'est ce qu'on vient voir.
  if (SOIR) {
    flamme(0).classList.add("on");
    for (var i = 1; i <= SOIR; i++) basculerVers(i, true);
  }
})();

// Le chiour : on ne demande rien à YouTube avant le clic. La vignette vient
// d'i.ytimg (une image), et le lecteur n'est créé qu'au clic.
(function () {
  var fig = document.querySelector(".cours .v");
  if (!fig) return;
  fig.addEventListener("click", function () {
    var id = fig.getAttribute("data-id");
    var th = fig.querySelector(".th");
    if (!id || !th || th.querySelector("iframe")) return;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1";
    f.allow = "autoplay; encrypted-media; picture-in-picture";
    f.allowFullscreen = true;
    th.innerHTML = "";
    th.appendChild(f);
  });
})();
</script>
</body>
</html>`;
}
