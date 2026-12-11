import associations from "@/data/associations.json";
import profilsData from "@/data/profils.json";

export type Criterion =
  | "rencontrer"
  | "utile"
  | "depasser"
  | "creer"
  | "amuser"
  | "comprendre"
  | "performer"
  | "patience"
  | "lire"
  | "transpirer"
  | "parler"
  | "foule"
  | "interieur"
  | "confiance"
  | "force"
  | "art"
  | "orga"
  | "cardio"
  | "records"
  | "fierte"
  | "serenite"
  | "fun"
  | "gratitude"
  | "energie"
  | "emu"
  // Un point par réponse de « Dans un an » et « Les réunions » : pas encore de
  // notes par association (neutre au classement tant qu'elles ne sont pas faites).
  | "reunions"
  | "salle"
  | "amis"
  | "evenement"
  | "mains"
  | "difference"
  | "apprendre";

export type Association = {
  nom: string;
  stand: string;
  categorie?: string;
  site?: string;
  facebook?: string;
  instagram?: string;
  scores: Record<Criterion, number>;
};

// Profil provisoire de chaque association pour les questions « Quand ? », « Pour qui ? »,
// « Quelle ambiance ? » et les nouvelles cartes (notes déduites des anciennes notes).
// Une liste vide veut dire « on ne sait pas » : neutre dans le classement.
// À remplacer par les réponses des associations (leur fiche) au fur et à mesure.
export type Profil = {
  dispo: string[];
  public: string[];
  ambiance: string[];
  notes: Partial<Record<Criterion, number>>;
};
const profils = profilsData as Record<string, Profil>;
export const profilDe = (nom: string): Profil | undefined => profils[nom];

export const allAssociations: Association[] = (associations as Association[]).map((a) => ({
  ...a,
  scores: { ...a.scores, ...profils[a.nom]?.notes },
}));

// Carte sans critère de score (questions qui ne comptent pas dans le classement).
export type SimpleCard = { id: string; label: string; emoji: string };

export type Card = {
  id: string;
  label: string;
  emoji: string;
  criterion: Criterion;
};

// Écran 3 — J'adore…
export const cardsLove: Card[] = [
  { id: "love-rencontrer", label: "Rencontrer des gens", emoji: "🤝", criterion: "rencontrer" },
  { id: "love-utile", label: "Être utile", emoji: "🌱", criterion: "utile" },
  { id: "love-depasser", label: "Me dépasser", emoji: "🔥", criterion: "depasser" },
  { id: "love-creer", label: "Créer", emoji: "🎨", criterion: "creer" },
  { id: "love-amuser", label: "M'amuser", emoji: "🎉", criterion: "amuser" },
  { id: "love-comprendre", label: "Comprendre", emoji: "🔍", criterion: "comprendre" },
];

// Écran 4 — Je déteste… (critères inversés)
export const cardsHate: Card[] = [
  { id: "hate-reunions", label: "Les réunions", emoji: "🗓️", criterion: "reunions" },
  { id: "hate-lire", label: "Lire", emoji: "📚", criterion: "lire" },
  { id: "hate-transpirer", label: "Transpirer", emoji: "💦", criterion: "transpirer" },
  { id: "hate-parler", label: "Parler en public", emoji: "🎤", criterion: "parler" },
  { id: "hate-foule", label: "Les foules", emoji: "👥", criterion: "foule" },
  { id: "hate-interieur", label: "Être en intérieur", emoji: "🏠", criterion: "interieur" },
];

// Écran 5 — Dans un an, j'aimerais…
export const cardsFuture: Card[] = [
  { id: "fut-salle", label: "Avoir parlé devant une salle", emoji: "🎤", criterion: "salle" },
  { id: "fut-amis", label: "Avoir de vrais nouveaux amis", emoji: "🤝", criterion: "amis" },
  { id: "fut-evenement", label: "Avoir participé à un événement marquant", emoji: "🌍", criterion: "evenement" },
  { id: "fut-mains", label: "Avoir créé quelque chose de mes mains", emoji: "🛠", criterion: "mains" },
  { id: "fut-difference", label: "Avoir fait une différence concrète", emoji: "🌱", criterion: "difference" },
  { id: "fut-apprendre", label: "Avoir appris un truc que je ne savais pas faire", emoji: "🎹", criterion: "apprendre" },
];

// Écran 6 — À la fin d'une activité, je veux ressentir…
export const cardsFeel: Card[] = [
  { id: "feel-fierte", label: "De la fierté", emoji: "🌟", criterion: "fierte" },
  { id: "feel-serenite", label: "De la sérénité", emoji: "🍃", criterion: "serenite" },
  { id: "feel-fun", label: "Du plaisir", emoji: "😄", criterion: "fun" },
  { id: "feel-gratitude", label: "De la gratitude", emoji: "🙏", criterion: "gratitude" },
  { id: "feel-energie", label: "De l'énergie", emoji: "⚡", criterion: "energie" },
  { id: "feel-emu", label: "D'être ému", emoji: "🥹", criterion: "emu" },
];

export type Option = { id: string; label: string; hint?: string };

// Questions à choix multiples qui ne comptent pas (encore) dans le classement :
// les associations n'ont pas encore les champs correspondants. Les réponses sont
// gardées dans l'état du jeu et dans l'historique anonyme.
export const questionDispo = {
  title: "Quand peut-on compter sur toi ?",
  cards: [
    { id: "dispo-jour", label: "En semaine, en journée", emoji: "☀️" },
    { id: "dispo-soir", label: "En semaine, en soirée", emoji: "🌙" },
    { id: "dispo-weekend", label: "Le week-end", emoji: "🏖️" },
  ] as SimpleCard[],
};

export const questionPublic = {
  title: "Pour qui as-tu envie d'agir ?",
  options: [
    { id: "pub-enfants", label: "Enfants (jusqu'à 10 ans)" },
    { id: "pub-ados", label: "Ados (11 à 17 ans)" },
    { id: "pub-jeunes", label: "Jeunes adultes (18 à 34 ans)" },
    { id: "pub-adultes", label: "Adultes (35 à 64 ans)" },
    { id: "pub-seniors", label: "Seniors (65 ans et plus)" },
    { id: "pub-fragiles", label: "Personnes fragiles" },
    { id: "pub-voisins", label: "Mes voisins" },
    { id: "pub-nature", label: "La nature et les animaux" },
  ] as Option[],
};

// Cartes (même format que les autres questions). Ne comptent pas dans le classement.
export const questionAmbiance = {
  title: "Quelle ambiance te donne envie de revenir ?",
  cards: [
    { id: "amb-conviviale", label: "Conviviale et festive", emoji: "🎉" },
    { id: "amb-calme", label: "Calme et posée", emoji: "🍃" },
    { id: "amb-serieuse", label: "Sérieuse et organisée", emoji: "📋" },
    { id: "amb-familiale", label: "Familiale", emoji: "👨‍👩‍👧" },
    { id: "amb-creative", label: "Créative", emoji: "🎨" },
    { id: "amb-militante", label: "Militante", emoji: "✊" },
  ] as SimpleCard[],
};

// Seuls les critères qu'une carte peut sélectionner : un critère sans carte
// serait compté « non choisi » pour tout le monde et fausserait le classement
// (performer, force, art, cardio, records, confiance et orga n'ont plus de carte).
export const CRITERES_DIRECTS: Criterion[] = [
  "rencontrer",
  "utile",
  "depasser",
  "creer",
  "amuser",
  "comprendre",
  "salle",
  "amis",
  "evenement",
  "mains",
  "difference",
  "apprendre",
  "fierte",
  "serenite",
  "fun",
  "gratitude",
  "energie",
  "emu",
];

export const CRITERES_INVERSES: Criterion[] = [
  "reunions",
  "lire",
  "transpirer",
  "parler",
  "foule",
  "interieur",
];

export type Result = {
  nom: string;
  stand: string;
  score: number;
  site?: string;
  facebook?: string;
  instagram?: string;
  categorie?: string;
};

// Scores de toutes les associations (pas seulement le top N) — utilisé pour
// l'affichage (slice côté appelant) et pour le logging à des fins d'analyse.
// Poids de chaque question à choix multiples (≈ deux cartes). Question passée :
// aucun effet. Association qui n'a pas renseigné la réponse : au milieu (neutre).
const POIDS_QUESTION = 5;

export type Choix = { dispo: string[]; public: string[]; ambiance: string[] };

function bonusQuestion(choisis: string[], proposes: string[] | undefined): number {
  if (choisis.length === 0) return 0;
  if (!proposes || proposes.length === 0) return POIDS_QUESTION * 0.5;
  const communs = choisis.filter((c) => proposes.includes(c)).length;
  if (communs === 0) return 0;
  return POIDS_QUESTION * (0.7 + 0.3 * (communs / choisis.length));
}

// Évite un haut de classement tout dans la même catégorie (ex. que du sport) :
// au plus 2 d'une catégorie dans les 5 premières, et dans les 15 premières au plus
// 5 (3 pour le sport, qui profite de la formule quand on ne déteste pas transpirer).
// L'ordre reste celui des scores ; on saute seulement celles qui dépassent.
function diversifier(classees: Result[]): Result[] {
  const reste = [...classees];
  const choisies: Result[] = [];
  const cat = (r: Result) => r.categorie ?? "";
  const max15 = (c: string) => (c === "SPORT" ? 3 : 5);
  while (reste.length > 0 && choisies.length < 15) {
    const rang = choisies.length;
    const i = reste.findIndex((r) => {
      const c = cat(r);
      const dans15 = choisies.filter((x) => cat(x) === c).length;
      const dans5 = choisies.slice(0, 5).filter((x) => cat(x) === c).length;
      return dans15 < max15(c) && (rang >= 5 || dans5 < 2);
    });
    choisies.push(...reste.splice(i === -1 ? 0 : i, 1));
  }
  return [...choisies, ...reste];
}

export function calculerTousLesScores(
  directs: Criterion[],
  detestes: Criterion[],
  choix: Choix = { dispo: [], public: [], ambiance: [] },
): Result[] {
  const dSet = new Set(directs);
  const hSet = new Set(detestes);
  const classees = allAssociations
    .map((asso) => {
      let total = 0;
      for (const critere of CRITERES_DIRECTS) {
        const score = asso.scores[critere] ?? 2.5;
        total += dSet.has(critere) ? score : (5 - score) / 2;
      }
      for (const critere of CRITERES_INVERSES) {
        const score = asso.scores[critere] ?? 2.5;
        total += hSet.has(critere) ? (5 - score) / 2 : score / 2;
      }
      const p = profils[asso.nom];
      total += bonusQuestion(choix.dispo, p?.dispo);
      total += bonusQuestion(choix.public, p?.public);
      total += bonusQuestion(choix.ambiance, p?.ambiance);
      return {
        nom: asso.nom,
        stand: asso.stand,
        score: total,
        site: asso.site,
        facebook: asso.facebook,
        instagram: asso.instagram,
        categorie: asso.categorie,
      };
    })
    .sort((a, b) => b.score - a.score);
  return diversifier(classees);
}

export function calculerScores(
  directs: Criterion[],
  detestes: Criterion[],
  top = 5,
  choix?: Choix,
): Result[] {
  return calculerTousLesScores(directs, detestes, choix).slice(0, top);
}
