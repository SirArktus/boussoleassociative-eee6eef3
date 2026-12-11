// Retours des testeurs, page par page (voir supabase/retours_pages.sql).
// Anonyme : numéro de page, avis, commentaire ; la date et l'heure sont posées par la base.
import { hasRest, rest } from "@/lib/supabase-rest";
import type { Step } from "@/lib/game-store";

// Numéro de page = ordre du parcours. L'écran de lancement (boussole) n'a pas de retour.
export const PAGE_NUMBERS: Partial<Record<Step, number>> = {
  intro: 1,
  love: 2,
  hate: 3,
  dispo: 4,
  future: 5,
  public: 6,
  ambiance: 7,
  feel: 8,
  swipe: 9,
  results: 10,
  browse: 11,
};

export type Avis = "aime" | "a_retravailler" | "a_retirer";

export const MAX_COMMENTAIRE = 1000;

type Retour =
  | { type: "vote"; avis: Avis }
  | { type: "commentaire"; commentaire: string; avis?: Avis | null };

// Renvoie true si le retour est bien parti (la base a répondu OK).
export async function sendFeedback(
  step: Step,
  source: "site" | "widget",
  retour: Retour,
): Promise<boolean> {
  const page_numero = PAGE_NUMBERS[step];
  if (!hasRest || !page_numero) return false;
  try {
    const res = await rest("rpc/enregistrer_retour", {
      p: { source, page_numero, page_nom: step, ...retour },
    });
    return res.ok;
  } catch {
    return false;
  }
}
