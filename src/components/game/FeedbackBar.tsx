import { useState } from "react";
import { useGame } from "@/lib/game-store";
import { getAnalyticsSource } from "@/lib/analytics";
import { MAX_COMMENTAIRE, PAGE_NUMBERS, sendFeedback, type Avis } from "@/lib/feedback";

const AVIS: { id: Avis; emoji: string; label: string }[] = [
  { id: "aime", emoji: "👍", label: "J'aime cette page" },
  { id: "a_retravailler", emoji: "🛠️", label: "Page à retravailler" },
  { id: "a_retirer", emoji: "🗑️", label: "Page à retirer" },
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
      className="relative z-10 w-full border-t border-primary/30 bg-secondary px-5 py-5"
    >
      <div className="mx-auto w-full max-w-2xl flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-muted-foreground">
          Quiz en construction. Ton retour nous est précieux.
        </p>

        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Ton avis">
          {AVIS.map((a) => {
            const selected = avis === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => voter(a.id)}
                aria-pressed={selected}
                className={`rounded-full py-2 px-4 text-sm font-medium bg-card text-foreground transition-colors hover:bg-card/80 ${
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
                <span aria-hidden>{a.emoji}</span> {a.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={envoyer} className="flex w-full max-w-xl flex-wrap items-center justify-center gap-2">
          <label htmlFor={`retour-${step}`} className="w-full text-sm text-muted-foreground sm:w-auto sm:shrink-0">
            Un commentaire ?
          </label>
          <input
            id={`retour-${step}`}
            type="text"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            maxLength={MAX_COMMENTAIRE}
            autoComplete="off"
            placeholder="Ton idée, un souci, une envie…"
            className="min-w-[10rem] flex-1 rounded-full border border-border/70 bg-card px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!texte.trim() || envoi}
            className="shrink-0 rounded-full py-2 px-5 text-sm font-semibold text-primary-foreground bg-gradient-sunset shadow-card disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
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
