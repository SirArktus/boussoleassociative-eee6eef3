// Journalisation des parties jouées vers un Google Sheet (via un Web App
// Google Apps Script, voir tools/google-apps-script/logger.gs). Best-effort:
// ne doit jamais bloquer ni casser le jeu si l'endpoint est absent ou injoignable.

const PLAYER_ID_KEY = "boussole_player_id";
const PLAY_COUNT_KEY = "boussole_play_count";

export type AnalyticsSource = "site" | "widget";

let source: AnalyticsSource = "site";

export function setAnalyticsSource(next: AnalyticsSource) {
  source = next;
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

// Clé anonyme persistée par navigateur/site — permet de relier entre elles
// les parties rejouées par la même personne, sans compte ni donnée perso.
function getPlayerId(): string {
  const storage = safeLocalStorage();
  const existing = storage?.getItem(PLAYER_ID_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  storage?.setItem(PLAYER_ID_KEY, id);
  return id;
}

function nextIteration(): number {
  const storage = safeLocalStorage();
  const current = Number(storage?.getItem(PLAY_COUNT_KEY) ?? "0");
  const next = current + 1;
  storage?.setItem(PLAY_COUNT_KEY, String(next));
  return next;
}

type Selections = Record<"love" | "hate" | "future" | "feel", string[]>;

export function logPlaythrough(params: {
  selections: Selections;
  fullResults: { nom: string; score: number }[];
  top5: { nom: string }[];
}) {
  const endpoint = import.meta.env.VITE_LOG_ENDPOINT as string | undefined;
  if (!endpoint) {
    console.warn("[analytics] VITE_LOG_ENDPOINT non configuré, log ignoré.");
    return;
  }

  const scores: Record<string, number> = {};
  for (const r of params.fullResults) {
    scores[r.nom] = Math.round(r.score * 100) / 100;
  }

  const payload = {
    timestamp: new Date().toISOString(),
    player_id: getPlayerId(),
    iteration: nextIteration(),
    session_id: crypto.randomUUID(),
    source,
    page_url: typeof window !== "undefined" ? window.location.href : "",
    cards_love: params.selections.love.join(","),
    cards_hate: params.selections.hate.join(","),
    cards_future: params.selections.future.join(","),
    cards_feel: params.selections.feel.join(","),
    top5: params.top5.map((r) => r.nom).join(" | "),
    scores_json: JSON.stringify(scores),
    user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "",
  };

  try {
    // mode: "no-cors" + Content-Type text/plain évite le préflight CORS
    // (que les Web Apps Apps Script gèrent mal) ; on n'a pas besoin de lire
    // la réponse, juste d'envoyer la ligne.
    fetch(endpoint, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    // Best-effort: le jeu ne doit jamais échouer à cause du logging.
  }
}
