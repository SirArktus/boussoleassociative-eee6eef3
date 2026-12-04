import { useState } from "react";
import { ArrowLeft, MapPin, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/game/BrandMark";
import { useGame } from "@/lib/game-store";
import { allViews, categoryLabels, gradientClass } from "@/lib/asso-display";
import { cn } from "@/lib/utils";

export function Browse() {
  const openAsso = useGame((s) => s.openAsso);
  const goto = useGame((s) => s.goto);
  const [category, setCategory] = useState<string | null>(null);

  const shown = category ? allViews.filter((v) => v.category.label === category) : allViews;

  return (
    <div className="relative w-full min-h-screen overflow-hidden">
      <div className="absolute inset-0 bg-gradient-mesh opacity-50" aria-hidden />
      <div className="absolute inset-0 bg-background/70" aria-hidden />

      <header className="relative z-10 mx-auto w-full max-w-6xl px-6 flex items-center justify-between py-6">
        <BrandMark />
        <Button variant="ghost" size="sm" onClick={() => goto("intro")}>
          <ArrowLeft className="h-4 w-4" />
          Retour
        </Button>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-20">
        <div className="text-center max-w-2xl mx-auto mb-10 animate-fade-up">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 backdrop-blur border border-border/60 px-3 py-1 text-xs font-medium text-muted-foreground mb-4">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {allViews.length} associations à découvrir
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
            Toutes les <span className="text-gradient-sunset">associations</span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Parcours librement le catalogue du Forum. Pas de questions, à toi de fouiner.
          </p>
          <div className="mt-6">
            <Button variant="soft" size="lg" onClick={() => goto("love")}>
              <Sparkles className="h-4 w-4" />
              Lancer la recherche guidée
            </Button>
          </div>
        </div>

        <div
          className="mb-8 flex flex-wrap justify-center gap-2"
          role="group"
          aria-label="Filtrer par catégorie"
        >
          {[null, ...categoryLabels].map((label) => (
            <button
              key={label ?? "all"}
              type="button"
              onClick={() => setCategory(label)}
              aria-pressed={category === label}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium border transition-colors",
                category === label
                  ? "bg-gradient-sunset text-primary-foreground border-transparent shadow-soft"
                  : "bg-card/80 text-foreground border-border/60 hover:border-primary/40",
              )}
            >
              {label ?? "Toutes"}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((v, i) => (
            <button
              key={v.id}
              type="button"
              onClick={() => openAsso(v.id)}
              className="group flex flex-col items-stretch justify-start text-left rounded-2xl bg-card border border-border/60 overflow-hidden shadow-soft hover:shadow-card hover:-translate-y-1 transition-all duration-300 animate-fade-up"
              style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
            >
              <div className={`relative h-28 ${gradientClass(v.category.gradient)}`}>
                <div className="absolute inset-0 scrim-light" />
                <div className="absolute bottom-3 left-3 text-5xl drop-shadow-lg">
                  {v.category.emoji}
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {v.category.label}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold leading-tight">{v.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{v.tagline}</p>
                {v.stand && (
                  <div className="mt-3 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    Stand {v.stand}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
