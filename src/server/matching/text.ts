/** Lowercase, diacritics-free text for keyword matching. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export const KNOWN_CITIES = [
  "București",
  "Cluj-Napoca",
  "Timișoara",
  "Iași",
  "Brașov",
  "Constanța",
  "Sibiu",
  "Oradea",
  "Craiova",
  "Galați",
  "Ploiești",
  "Arad",
  "Pitești",
  "Bacău",
  "Târgu Mureș",
  "Baia Mare",
  "Suceava",
  "Sinaia",
];

const CITY_ALIASES: Record<string, string> = { cluj: "Cluj-Napoca", bucuresti: "București", "targu mures": "Târgu Mureș" };

export function detectCity(text: string): string | null {
  const n = normalizeText(text);
  for (const [alias, city] of Object.entries(CITY_ALIASES)) if (n.includes(alias)) return city;
  for (const city of KNOWN_CITIES) if (n.includes(normalizeText(city))) return city;
  return null;
}

/** Extracts a RON amount like "2.000 lei", "1500 ron", "buget 3000". Returns major units. */
export function detectBudgetRon(text: string): number | null {
  const n = normalizeText(text);
  const m =
    n.match(/(\d{1,3}(?:[.\s]\d{3})+|\d+)\s*(?:de\s*)?(?:lei|ron)\b/) ??
    n.match(/buget(?:ul)?\s*(?:de|maxim|total|pana la|sub)?\s*(?:de\s*)?(\d{1,3}(?:[.\s]\d{3})+|\d+)/);
  if (!m?.[1]) return null;
  const value = Number(m[1].replace(/[.\s]/g, ""));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Keyword stems → taxonomy slugs (subcategories or genres). Used by deterministic fallbacks. */
export const KEYWORD_SLUGS: [RegExp, string[]][] = [
  [/\btrup[ae]\b|\bband\b|formati/, ["bands"]],
  [/\bdj\b|\bdj-?i\b/, ["djs"]],
  [/cantaret|cantareat|solist|\bvoce\b|vocal/, ["singers"]],
  [/chitar/, ["guitarists"]],
  [/pian/, ["pianists"]],
  [/vioar|violin|cvartet|clasic|orchestr/, ["classical-musicians"]],
  [/saxofon|instrument/, ["instrumentalists"]],
  [/fotograf.*nunt|nunt.*fotograf/, ["wedding-photography"]],
  [/fotograf.*concert|concert.*fotograf/, ["concert-photography"]],
  [/portret/, ["portrait-photography"]],
  [/fotograf|\bpoze\b|\bfoto\b/, ["event-photography"]],
  [/videograf|filmar|\bvideo\b|cameraman/, ["videographers"]],
  [/montaj|editare video|editor video/, ["video-editors"]],
  [/regizor/, ["directors"]],
  [/pictor live|pictura live|live paint/, ["live-painters"]],
  [/pictor|pictur/, ["painters"]],
  [/ilustra/, ["illustrators"]],
  [/caricatur/, ["caricature-artists"]],
  [/sculpt/, ["sculptors"]],
  [/coregraf/, ["choreographers"]],
  [/dans/, ["dancers"]],
  [/voice|voce off|dublaj/, ["voice-actors"]],
  [/actor|actrit/, ["actors"]],
  [/improviz/, ["improv-performers"]],
  [/magician|magie/, ["magicians"]],
  [/jongl/, ["jugglers"]],
  [/acrobat/, ["acrobats"]],
  [/artist stradal|street/, ["street-performers"]],
  [/stand-?up|comedian|umor/, ["stand-up-comedians"]],
  [/prezentator|gazd|\bmc\b|moderator/, ["event-hosts"]],
  [/producator muzical|productie muzicala|beat/, ["music-producers"]],
  [/mixaj|mixing/, ["mixing-engineers"]],
  [/master/, ["mastering-engineers"]],
  [/compozit/, ["composers"]],
  [/\b3d\b/, ["3d-artists"]],
  [/animat/, ["animators"]],
  [/concept art/, ["concept-artists"]],
  [/lumini|lighting/, ["lighting-designers"]],
  [/inginer de sunet|sonorizar/, ["sound-engineers"]],
  [/scenograf/, ["scenographers"]],
  [/\bugc\b/, ["ugc-creators"]],
  [/tiktok|reels|short/, ["short-video-creators"]],
  // genres
  [/jazz/, ["genre-jazz"]],
  [/\bpop\b/, ["genre-pop"]],
  [/\brock\b/, ["genre-rock"]],
  [/\bsoul\b/, ["genre-soul"]],
  [/blues/, ["genre-blues"]],
  [/electronic|techno|house/, ["genre-electronic"]],
  [/\bfolk\b|popular/, ["genre-folk"]],
  [/hip-?hop|\brap\b/, ["genre-hip-hop"]],
  [/alternativ/, ["genre-alternative"]],
  [/\bindie\b/, ["genre-indie"]],
  [/acustic/, ["genre-acoustic"]],
];

export function detectSlugs(text: string): string[] {
  const n = normalizeText(text);
  const out = new Set<string>();
  for (const [re, slugs] of KEYWORD_SLUGS) if (re.test(n)) slugs.forEach((s) => out.add(s));
  // Specific photography subtypes supersede the generic one.
  if (out.has("wedding-photography") || out.has("concert-photography") || out.has("portrait-photography")) out.delete("event-photography");
  if (out.has("live-painters")) out.delete("painters");
  return [...out];
}

export function detectRecurrence(text: string): string | null {
  const n = normalizeText(text);
  const days: [RegExp, string][] = [
    [/vineri/, "vinerea"],
    [/sambat/, "sâmbăta"],
    [/duminic/, "duminica"],
    [/joi\b|joia/, "joia"],
  ];
  if (/fiecare|saptamanal|in fiecare|weekly|recurent|lunar/.test(n)) {
    const day = days.find(([re]) => re.test(n));
    if (/lunar/.test(n)) return "Lunar";
    return day ? `Săptămânal, ${day[1]}` : "Săptămânal";
  }
  return null;
}

export function detectRemote(text: string): boolean {
  return /remote|la distanta|online|de acasa/.test(normalizeText(text));
}

/** Significant words for free-text matching (drops short/common Romanian words). */
const STOP = new Set(
  "pentru care este sunt avem caut cautam vrem dorim doresc noastra nostru noi eu tu sau din cu la de pe si in un o al ale ai unei unui mai foarte cat buget lei ron seara zi ora ore pana sub peste vineri sambata duminica fiecare cauta cautam nevoie avem".split(
    " ",
  ),
);
export function keywords(text: string, max = 8): string[] {
  return [...new Set(normalizeText(text).split(/[^a-z0-9-]+/).filter((w) => w.length > 3 && !STOP.has(w)))].slice(0, max);
}
