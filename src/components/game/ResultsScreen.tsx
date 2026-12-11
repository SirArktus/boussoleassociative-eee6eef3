import { useState } from "react";
import { ArrowLeft, ArrowRight, Heart, Pencil, RotateCcw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/game/BrandMark";
import { useGame } from "@/lib/game-store";
import { gradientClass, getView, rankLabel, type AssoView } from "@/lib/asso-display";
import { pageUrl, shareText } from "@/lib/share";
import { useKeepScroll } from "@/lib/keep-scroll";
import { AssoIcon, CardLine } from "@/components/game/FicheContent";

export function ResultsScreen() {
  const liked = useGame((s) => s.liked);
  const ranked = useGame((s) => s.ranked);
  useKeepScroll("results");
  const openAsso = useGame((s) => s.openAsso);
  const goto = useGame((s) => s.goto);
  const reset = useGame((s) => s.reset);
  const [note, setNote] = useState<string | null>(null);

  const rankOf = (id: string) => {
    const i = ranked.findIndex((r) => r.nom === id);
    return i >= 0 ? i + 1 : null;
  };

  // `liked` is the source of truth, so matches made from the catalogue
  // (without playing the questionnaire) show up here too.
  const items = liked
    .map((id) => getView(id))
    .filter((v): v is AssoView => Boolean(v))
    .map((view) => ({ view, rank: rankOf(view.id) }))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));

  const handleShare = async () => {
    const lines = items.map(
      (m) => `• ${m.view.name}`,
    );
    const text = `J'ai trouvé ${items.length} asso${items.length > 1 ? "s" : ""} qui me ressemble${items.length > 1 ? "nt" : ""} avec La boussole associative :\n\n${lines.join("\n")}\n\nFais ton test ici 👉 ${pageUrl()}`;
    const outcome = await shareText("Mes matchs — La boussole associative", text);
    if (outcome === "whatsapp") {
      setNote("WhatsApp s'ouvre dans un nouvel onglet.");
      setTimeout(() => setNote(null), 4000);
    }
  };

  return (
    <div className="relative w-full min-h-screen overflow-hidden">
      <div className="absolute inset-0 bg-gradient-mesh opacity-50" aria-hidden />
      <div className="absolute inset-0 bg-background/70" aria-hidden />

      <header className="relative z-10 mx-auto w-full max-w-5xl px-6 flex items-center justify-between py-6">
        <BrandMark />
        {ranked.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={() => goto("swipe")}>
            <ArrowLeft className="h-4 w-4" />
            Retour au swipe
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => goto("browse")}>
            <ArrowLeft className="h-4 w-4" />
            Retour au catalogue
          </Button>
        )}
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-20">
        <div className="text-center max-w-2xl mx-auto mb-12 animate-fade-up">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 backdrop-blur border border-border/60 px-3 py-1 text-xs font-medium text-muted-foreground mb-4">
            <Heart className="h-3.5 w-3.5 text-primary fill-primary" />
            {items.length} match{items.length > 1 ? "s" : ""}
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
            Voici ce qui <span className="text-gradient-sunset">te ressemble</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Clique sur une fiche pour en savoir plus.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">Aucun match enregistré.</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <Button variant="hero" size="lg" onClick={() => goto("love")}>
                <Pencil className="h-4 w-4" />
                Modifier mes réponses
              </Button>
              <Button variant="soft" size="lg" onClick={reset}>
                <RotateCcw className="h-4 w-4" />
                Recommencer
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map(({ view, rank }, i) => (
              <button
                key={view.id}
                type="button"
                onClick={() => openAsso(view.id)}
                className="group flex flex-col items-stretch justify-start text-left rounded-2xl bg-card border border-border/60 overflow-hidden shadow-soft hover:shadow-card hover:-translate-y-1 transition-all duration-300 animate-fade-up"
                style={{ animationDelay: `${Math.min(i, 12) * 60}ms` }}
              >
                <div className={`relative h-36 ${gradientClass(view.category.gradient)}`}>
                  <div className="absolute inset-0 scrim-light" />
                  {rank !== null && (
                    <div className="absolute top-3 right-3 rounded-full bg-card/95 backdrop-blur px-2.5 py-1 text-xs font-bold shadow-soft">
                      <span className="text-gradient-sunset">{rankLabel(rank)}</span>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 text-5xl drop-shadow-lg">
                    <AssoIcon name={view.id} emoji={view.category.emoji} />
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {view.category.label}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold leading-tight">{view.name}</h3>
                  <CardLine name={view.id} />
                  <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                    Découvrir
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="mt-14 flex flex-col sm:flex-row gap-3 justify-center">
          {items.length > 0 && (
            <Button variant="hero" size="lg" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
              Partager mes matchs
            </Button>
          )}
          <Button variant="soft" size="lg" onClick={() => goto("browse")}>
            Parcourir toutes les associations
          </Button>
        </div>
        <div className="mt-3 flex flex-col sm:flex-row gap-3 justify-center">
          <Button variant="soft" size="lg" onClick={() => goto("love")}>
            <Pencil className="h-4 w-4" />
            Modifier mes réponses
          </Button>
          <Button variant="soft" size="lg" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Recommencer
          </Button>
        </div>
        {note && (
          <p role="status" className="mt-4 text-center text-sm text-muted-foreground">
            {note}
          </p>
        )}
      </main>
    </div>
  );
}
