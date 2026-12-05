/**
 * /sitemap.xml : la carte du site pour les moteurs.
 *
 * Elle est engendrée par le Worker plutôt que posée en fichier dans public/,
 * pour une raison simple : un fichier figé ment dès la première page ajoutée,
 * et personne ne pense à le rouvrir. Ici la liste des chemins vit dans le même
 * dépôt que le routage, et les dossiers d'étude viennent directement de
 * CHEMINS_ETUDE, donc un dossier neuf entre dans la carte sans qu'on y touche.
 *
 * Le site existe en trois langues sur le même chemin (/x, /en/x, /he/x). Google
 * demande, pour ce cas, que CHAQUE version ait sa propre entrée <url>, et que
 * chacune porte la liste complète des alternates, y compris elle-même. C'est
 * ce que fait ce fichier : quinze chemins, trois langues, quarante-cinq
 * entrées, quatre alternates chacune.
 */

import { LANGS, SITE, href } from "./i18n";
import { CHEMINS_ETUDE } from "./etude";

/** Les pages publiques et indexables, dans l'ordre où elles comptent.
 *
 *  /retour en est absente volontairement : elle porte un meta robots noindex,
 *  et l'annoncer à Google en la lui interdisant par ailleurs serait se
 *  contredire. /stats, /health, /mcp et /api/ en sont absents pour la même
 *  raison de fond, ils ne sont pas des pages.
 *
 *  Les pages de fêtes (/hanouka, /roch-hachana, /kippour, /miel) y restent
 *  toute l'année. Elles répondent toute l'année, elles disent d'elles-mêmes
 *  où l'on en est dans le calendrier, et une page qui entre et sort de la
 *  carte au fil des saisons apprend surtout à Google à s'en méfier.
 */
const PAGES: readonly string[] = [
  "/",
  "/chabbat",
  "/chiourim",
  ...CHEMINS_ETUDE,
  "/daily",
  "/question",
  "/daf",
  "/outils",
  "/hanouka",
  "/roch-hachana",
  "/kippour",
  "/miel",
  "/install",
  "/privacy",
];

/** Les pages recalculées chaque jour depuis des données vivantes.
 *
 *  Elles seules portent un <lastmod>, daté du jour, parce que c'est vrai :
 *  l'accueil montre le chiour de la semaine, /chabbat le message courant,
 *  /chiourim le flux de la chaîne, /daily l'étude du jour, /hanouka le soir
 *  qu'on allume. Les autres pages n'en portent aucun, faute de savoir quand
 *  elles ont changé pour de bon. Google ignore les lastmod d'un site qui les
 *  invente, donc n'en donner aucun vaut mieux que d'en donner un faux.
 *
 *  changefreq et priority sont absents de tout le fichier : Google a dit
 *  publiquement qu'il ne les lit pas.
 */
const VOLATILES = new Set<string>(["/", "/chabbat", "/chiourim", "/daily", "/hanouka"]);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const url = (path: string, lang: (typeof LANGS)[number]) => `${SITE}${href(lang, path)}`;

/** Une entrée <url>, avec ses quatre alternates.
 *
 *  x-default pointe sur la version française, qui est celle de la racine :
 *  c'est la langue du rav, de son public et de l'essentiel du contenu.
 */
function entree(path: string, lang: (typeof LANGS)[number], jour: string): string {
  const alternates = LANGS.map(
    (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${esc(url(path, l))}"/>`,
  ).join("\n");
  const lastmod = VOLATILES.has(path) ? `\n    <lastmod>${jour}</lastmod>` : "";
  return `  <url>
    <loc>${esc(url(path, lang))}</loc>${lastmod}
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(`${SITE}${path}`)}"/>
  </url>`;
}

export function sitemapXml(now: Date = new Date()): string {
  const jour = now.toISOString().slice(0, 10);
  const entrees = PAGES.flatMap((p) => LANGS.map((l) => entree(p, l, jour))).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entrees}
</urlset>
`;
}

/** Le préambule des « content signals » de Cloudflare, repris mot pour mot.
 *
 *  Il était seul dans le robots.txt que Cloudflare servait avant que le Worker
 *  ne réponde à ce chemin. Relevé le 5 décembre 2026 : vingt-quatre lignes,
 *  toutes en commentaire, sans une seule directive. Aucun signal n'y est donc
 *  posé, et le texte dit lui-même qu'en l'absence de signal l'exploitant
 *  n'accorde ni ne restreint rien.
 *
 *  Il est conservé parce qu'il n'appartient pas à ce fichier de retirer d'un
 *  site une réserve de droits, fût-elle sans effet en l'état. Pour la rendre
 *  effective il faudrait y ajouter une ligne de la forme
 *  « Content-Signal: search=yes, ai-input=no, ai-train=no », et c'est une
 *  décision qui revient à Jonathan, pas à ce code.
 */
const PREAMBULE_CLOUDFLARE = `# As a condition of accessing this website, you agree to abide by the following
# content signals:

# (a)  If a content-signal = yes, you may collect content for the corresponding
#      use.
# (b)  If a content-signal = no, you may not collect content for the
#      corresponding use.
# (c)  If the website operator does not include a content signal for a
#      corresponding use, the website operator neither grants nor restricts
#      permission via content signal with respect to the corresponding use.

# The content signals and their meanings are:

# search:   building a search index and providing search results (e.g., returning
#           hyperlinks and short excerpts from your website's contents). Search does not
#           include providing AI-generated search summaries.
# ai-input: inputting content into one or more AI models (e.g., retrieval
#           augmented generation, grounding, or other real-time taking of content for
#           generative AI search answers).
# ai-train: training or fine-tuning AI models.

# ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF
# RIGHTS UNDER ARTICLE 4 OF THE EUROPEAN UNION DIRECTIVE 2019/790 ON COPYRIGHT
# AND RELATED RIGHTS IN THE DIGITAL SINGLE MARKET.`;

/** robots.txt, servi par le Worker pour qu'il porte la ligne Sitemap.
 *
 *  Cloudflare n'en servait aucun qui l'indique, et sans elle un explorateur
 *  doit deviner l'existence de la carte. Rien n'est interdit ici : les pages
 *  qui ne doivent pas être indexées le disent elles-mêmes par un meta robots
 *  noindex, ce qui vaut mieux qu'un Disallow, lequel empêche la lecture sans
 *  empêcher l'indexation.
 */
export function robotsTxt(): string {
  return `${PREAMBULE_CLOUDFLARE}

User-agent: *
Allow: /

Sitemap: ${SITE}/sitemap.xml
`;
}
