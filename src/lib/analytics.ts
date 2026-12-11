// Historique anonyme des parties (voir supabase/historique.sql) : ni identifiant de
// joueur, ni appareil, ni adresse de page. Best-effort : ne bloque jamais le jeu.
import { hasRest, rest } from "@/lib/supabase-rest";
import type { PickKey } from "@/lib/game-store";

export type AnalyticsSource = "site" | "widget";

let source: AnalyticsSource = "site";

export function getAnalyticsSource(): AnalyticsSource {
  return source;
}

export function setAnalyticsSource(next: AnalyticsSource) {
  source = next;
}

function send(fn: string, body: unknown) {
  if (!hasRest) return;
  rest(`rpc/${fn}`, body).catch(() => {});
}

type Selections = Record<PickKey, string[]>;

export function logPlaythrough(params: { selections: Selections; top5: { nom: string }[] }) {
  send("enregistrer_partie", {
    p: { source, ...params.selections, top5: params.top5.map((r) => r.nom) },
  });
}

export function logChoice(association: string, decision: "like" | "pass") {
  send("enregistrer_choix", { p_association: association, p_decision: decision });
}
