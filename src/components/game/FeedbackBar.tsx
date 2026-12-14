import { useState } from "react";
import { useGame } from "@/lib/game-store";
import { getAnalyticsSource } from "@/lib/analytics";
import { MAX_COMMENTAIRE, PAGE_NUMBERS, sendFeedback, type Avis } from "@/lib/feedback";

// Libellé sur 2 lignes à côté de l'émoji : les 3 boutons tiennent sur une ligne en mobile.
const AVIS: { id: Avis; emoji: string; lines: [string, string] }[] = [
  { id: "aime", emoji: "👍", lines: ["J'aime", "cette page"] },
  { id: "a_retravailler", emoji: "🛠️", lines: ["Page à", "retravailler"] },
  { id: "a_retirer", emoji: "🗑️", lines: ["Page", "à retirer"] },
];

// Bandeau de retours pour la phase de test : en bas de chaque page (sauf le lancement).
export function FeedbackBar() {
  const step = useGame((s) => s.step);
  if (!PAGE_NUMBERS[step]) return null;
  // Une fois par page : l'avis et le commentaire repartent à zéro quand on change de page.
  return <FeedbackForm key={step} step={step} />;
}

function FeedbackForm({ step }: { step: keyof typeof PAGE_NUMBERS }) {
  const [avis, setAvis] = useState<Avis | null>(null);
  const [texte, setTexte] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const source = getAnalyticsSource();

  const voter = async (a: Avis) => {
    if (a === avis) return;
    setAvis(a);
    const ok = await sendFeedback(step, source, { type: "vote", avis: a });
    setNote(
      ok
        ? { ok: true, text: "Merci pour ton avis !" }
        : { ok: false, text: "Ton avis n'a pas pu être envoyé. Réessaie plus tard." },
    );
    if (!ok) setAvis(null);
  };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const commentaire = texte.trim();
    if (!commentaire || envoi) return;
    setEnvoi(true);
    const ok = await sendFeedback(step, source, { type: "commentaire", commentaire, avis });
    setEnvoi(false);
    if (ok) setTexte("");
    setNote(
      ok
        ? { ok: true, text: "Merci pour ton commentaire !" }
        : { ok: false, text: "Ton commentaire n'a pas pu être envoyé. Réessaie plus tard." },
    );
  };

  return (
    <section
      aria-label="Ton retour sur cette page"
      className="relative z-10 w-full border-t border-primary/30 bg-secondary px-4 py-3"
    >
      <div className="mx-auto w-full max-w-2xl flex flex-col items-center gap-2 text-center">
        <p className="text-sm text-muted-foreground">
          Quiz en construction. Ton retour nous est précieux.
        </p>

        <div
          className="grid w-full max-w-xl grid-cols-3 gap-1.5"
          role="group"
          aria-label="Ton avis"
        >
          {AVIS.map((a) => {
            const selected = avis === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => voter(a.id)}
                aria-pressed={selected}
                aria-label={a.lines.join(" ")}
                className={`flex items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-left text-[11px] font-medium leading-tight bg-card text-foreground transition-colors hover:bg-card/80 sm:text-xs ${
                  selected ? "border-2" : "border border-border/70"
                }`}
                style={
                  selected
                    ? {
                        // Pas d'utilitaires ring/border-primary : ils ne se résolvent pas
                        // toujours dans le Shadow DOM du widget (voir CardGrid).
                        borderColor: "var(--primary)",
                        boxShadow: "0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent)",
                      }
                    : undefined
                }
              >
                <span aria-hidden className="text-base leading-none sm:text-lg">
                  {a.emoji}
                </span>
                <span aria-hidden>
                  {a.lines[0]}
                  <br />
                  {a.lines[1]}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={envoyer} className="flex w-full max-w-xl items-center gap-2">
          <input
            id={`retour-${step}`}
            type="text"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            maxLength={MAX_COMMENTAIRE}
            autoComplete="off"
            aria-label="Un commentaire ?"
            placeholder="Un commentaire, une idée ? Écris-les ici."
            className="min-w-0 flex-1 rounded-full border border-border/70 bg-card px-3 py-2 text-xs text-foreground sm:px-4 sm:text-sm placeholder:text-muted-foreground/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!texte.trim() || envoi}
            className="shrink-0 rounded-full py-2 px-3 text-xs font-semibold sm:px-4 sm:text-sm text-primary-foreground bg-gradient-sunset shadow-card disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            Envoyer
          </button>
        </form>

        {note && (
          <p
            role="status"
            className={`text-xs ${note.ok ? "text-muted-foreground" : "text-destructive"}`}
          >
            {note.text}
          </p>
        )}
      </div>
    </section>
  );
}
