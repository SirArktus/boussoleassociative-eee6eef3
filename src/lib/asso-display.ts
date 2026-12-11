// Presentation helpers for the Causa-style screens (swipe card, results,
// catalogue, detail sheet). Boussole's association data only has a name, a
// stand, a category, links and 25 criteria scores — everything shown here is
// derived from those fields; nothing is invented.
import nouvellesData from "@/data/nouvelles.json";
import { allAssociations, cardsHate, type Association, type Criterion } from "@/lib/game-data";

export type Gradient = "warm" | "magenta" | "sunset";

type CategoryStyle = { label: string; emoji: string; gradient: Gradient };

const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  SPORT: { label: "Sport", emoji: "🏅", gradient: "magenta" },
  LOISIRS: { label: "Loisirs", emoji: "🎲", gradient: "warm" },
  CULTURE: { label: "Culture", emoji: "🎭", gradient: "sunset" },
  "SANTÉ / SOCIAL": { label: "Santé / Social", emoji: "🤝", gradient: "warm" },
  "ÉCONOMIE / CITOYENNETÉ": {
    label: "Économie / Citoyenneté",
    emoji: "🏛️",
    gradient: "magenta",
  },
  INTERNATIONAL: { label: "International", emoji: "🌍", gradient: "sunset" },
  ENVIRONNEMENT: { label: "Environnement", emoji: "🌱", gradient: "warm" },
  ÉDUCATION: { label: "Éducation", emoji: "📚", gradient: "sunset" },
};

const FALLBACK_STYLE: CategoryStyle = {
  label: "Association",
  emoji: "✨",
  gradient: "warm",
};

// What an association offers, per criterion (higher score = more of it).
export const OFFER_LABEL: Record<Criterion, string> = {
  rencontrer: "Rencontrer des gens",
  utile: "Être utile",
  depasser: "Se dépasser",
  creer: "Créer",
  amuser: "S'amuser",
  comprendre: "Comprendre",
  performer: "Performer",
  confiance: "Prendre confiance en soi",
  force: "Se défendre",
  art: "Pratique artistique",
  orga: "Organiser des événements",
  cardio: "Cardio / endurance",
  records: "Battre des records",
  fierte: "Fierté",
  serenite: "Sérénité",
  fun: "Du fun",
  gratitude: "Gratitude",
  energie: "De l'énergie",
  emu: "Émotion",
  // Réponses de « Dans un an » (pas encore de notes par association).
  salle: "Parler devant une salle",
  amis: "Se faire de vrais amis",
  evenement: "Participer à un événement marquant",
  mains: "Créer de ses mains",
  difference: "Faire une différence concrète",
  apprendre: "Apprendre un truc nouveau",
  reunions: "Des réunions",
  // Inverted criteria: a high score means more of the thing some people hate.
  patience: "Demande de la patience",
  lire: "Beaucoup de lecture",
  transpirer: "On transpire",
  parler: "Parler en public",
  foule: "Beaucoup de monde",
  interieur: "En intérieur",
};

const DIRECT: Criterion[] = [
  "rencontrer",
  "utile",
  "depasser",
  "creer",
  "amuser",
  "comprendre",
  "performer",
  "confiance",
  "force",
  "art",
  "orga",
  "cardio",
  "records",
  "fierte",
  "serenite",
  "fun",
  "gratitude",
  "energie",
  "emu",
];
const INVERSE: Criterion[] = ["patience", "lire", "transpirer", "parler", "foule", "interieur"];

export type Highlight = { criterion: Criterion; label: string; score: number };

export type AssoView = {
  /** The association's name — unique across the dataset, used as its id. */
  id: string;
  name: string;
  stand?: string;
  category: CategoryStyle;
  /** Short line built from the 3 strongest criteria. */
  tagline: string;
  /** Strongest direct criteria (score >= 3, at most 6). */
  highlights: Highlight[];
  /** Inverse criteria that are strongly present (score >= 4). */
  cautions: string[];
  site?: string;
  facebook?: string;
  instagram?: string;
  scores: Association["scores"];
};

function clean(url?: string) {
  return url && url.trim() ? url.trim() : undefined;
}

function buildView(asso: Association): AssoView {
  const ranked = DIRECT.map((c) => ({
    criterion: c,
    label: OFFER_LABEL[c],
    score: asso.scores[c] ?? 0,
  })).sort((a, b) => b.score - a.score);

  const strong = ranked.filter((h) => h.score >= 3).slice(0, 6);
  const highlights = strong.length > 0 ? strong : ranked.slice(0, 3);

  return {
    id: asso.nom,
    name: asso.nom,
    stand: asso.stand && asso.stand.trim() ? asso.stand.trim() : undefined,
    category: (asso.categorie && CATEGORY_STYLES[asso.categorie]) || FALLBACK_STYLE,
    tagline: ranked
      .slice(0, 3)
      .map((h) => h.label)
      .join(" · "),
    highlights,
    cautions: INVERSE.filter((c) => (asso.scores[c] ?? 0) >= 4).map((c) => OFFER_LABEL[c]),
    site: clean(asso.site),
    facebook: clean(asso.facebook),
    instagram: clean(asso.instagram),
    scores: asso.scores,
  };
}

// Associations ajoutées après le Forum : visibles dans « Toutes les associations »
// seulement, pas dans le jeu (pas de notes, donc exclues du classement).
const nouvelles = nouvellesData as unknown as Association[];
export const nouvellesIds = new Set(nouvelles.map((a) => a.nom));

const VIEWS = new Map<string, AssoView>(
  [...allAssociations, ...nouvelles].map((a) => [a.nom, buildView(a)]),
);

export const allViews: AssoView[] = [...allAssociations, ...nouvelles].map(
  (a) => VIEWS.get(a.nom) as AssoView,
);

export function getView(id: string | null | undefined): AssoView | undefined {
  return id ? VIEWS.get(id) : undefined;
}

export const categoryLabels: string[] = Array.from(new Set(allViews.map((v) => v.category.label)));

/** Why this association fits what the player picked (max 3 short lines). */
export function matchReasons(
  view: AssoView,
  directs: Criterion[],
  detestes: Criterion[],
): string[] {
  const reasons: string[] = [];

  const wanted = Array.from(new Set(directs))
    .map((c) => ({ c, s: view.scores[c] ?? 0 }))
    .filter((x) => x.s >= 4)
    .sort((a, b) => b.s - a.s);
  for (const { c } of wanted.slice(0, 2)) {
    reasons.push(`Pour ton envie : ${OFFER_LABEL[c].toLowerCase()}`);
  }

  // Pas de note pour ce critère (ex. « Les réunions ») : on n'affirme rien.
  const avoided = Array.from(new Set(detestes)).filter(
    (c) => view.scores[c] !== undefined && view.scores[c] <= 1,
  );
  for (const c of avoided.slice(0, 3 - reasons.length)) {
    const card = cardsHate.find((x) => x.criterion === c);
    if (card) reasons.push(`Évite ce que tu détestes : ${card.label.toLowerCase()}`);
  }

  return reasons.slice(0, 3);
}

export const gradientClass = (g: Gradient) =>
  g === "warm"
    ? "bg-gradient-warm"
    : g === "magenta"
      ? "bg-gradient-magenta"
      : "bg-gradient-sunset";

export const rankLabel = (rank: number) =>
  rank === 1 ? "🥇 N° 1" : rank === 2 ? "🥈 N° 2" : rank === 3 ? "🥉 N° 3" : `N° ${rank}`;
