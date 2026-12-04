import { useEffect, useMemo, useRef } from "react";
import { ArrowRight, Heart, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/game/BrandMark";
import { SwipeCard } from "@/components/game/SwipeCard";
import { useGame, SWIPE_DECK_SIZE } from "@/lib/game-store";
import { logPlaythrough } from "@/lib/analytics";
import { getView, matchReasons } from "@/lib/asso-display";

export function SwipeDeck() {
  const ranked = useGame((s) => s.ranked);
  const swipeIndex = useGame((s) => s.swipeIndex);
  const liked = useGame((s) => s.liked);
  const selections = useGame((s) => s.selections);
  const criteria = useGame((s) => s.criteria);
  const swipe = useGame((s) => s.swipe);
  const openAsso = useGame((s) => s.openAsso);
  const goto = useGame((s) => s.goto);
  const reset = useGame((s) => s.reset);

  const deck = useMemo(() => ranked.slice(0, SWIPE_DECK_SIZE), [ranked]);
  const remaining = deck.slice(swipeIndex);
  const { directs, detestes } = useMemo(() => criteria(), [criteria]);

  // One analytics log per landing on this screen (same payload as before:
  // the picked cards, the top 5 and every association's score).
  const logged = useRef(false);
  useEffect(() => {
    if (logged.current || ranked.length === 0) return;
    logged.current = true;
    logPlaythrough({ selections, fullResults: ranked, top5: ranked.slice(0, 5) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative w-full min-h-screen overflow-hidden flex flex-col">
      <div className="absolute inset-0 bg-gradient-mesh opacity-50" aria-hidden />
      <div className="absolute inset-0 bg-background/70" aria-hidden />

      <header className="relative z-10 mx-auto w-full max-w-5xl px-6 flex items-center justify-between py-5">
        <BrandMark />
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <Heart className="h-4 w-4 text-primary fill-primary" />
            {liked.length} match{liked.length > 1 ? "s" : ""}
          </span>
          <Button
            variant="soft"
            size="sm"
            onClick={() => goto("results")}
            disabled={liked.length === 0}
          >
            Voir mes matchs
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="relative z-10 flex-1 mx-auto w-full max-w-md px-6 flex flex-col justify-center pb-10">
        {remaining.length > 0 ? (
          <>
            <div className="text-center mb-5">
              <p className="text-sm text-muted-foreground">
                {swipeIndex + 1} sur {deck.length}
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                Swipe ➡️ pour matcher · ⬅️ pour passer
              </p>
            </div>

            <div className="relative w-full h-[560px]">
              {remaining
                .slice(0, 3)
                .map((r, i) => {
                  const view = getView(r.nom);
                  if (!view) return null;
                  return (
                    <SwipeCard
                      key={view.id}
                      view={view}
                      rank={swipeIndex + i + 1}
                      reasons={matchReasons(view, directs, detestes)}
                      active={i === 0}
                      zIndex={3 - i}
                      offset={i}
                      onLike={() => swipe(view.id, "like")}
                      onPass={() => swipe(view.id, "pass")}
                      onOpen={() => openAsso(view.id)}
                    />
                  );
                })
                .reverse()}
            </div>
          </>
        ) : (
          <div className="text-center animate-scale-in">
            <div className="text-7xl mb-6">🎉</div>
            <h2 className="font-display text-3xl font-bold">Tu as tout vu !</h2>
            <p className="mt-3 text-muted-foreground max-w-sm mx-auto">
              {liked.length > 0
                ? `Tu as matché avec ${liked.length} asso${liked.length > 1 ? "s" : ""}. Retrouve leur stand au Forum des associations.`
                : "Aucun match cette fois — rejoue pour explorer d'autres directions."}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
              {liked.length > 0 && (
                <Button variant="hero" size="lg" onClick={() => goto("results")}>
                  Voir mes matchs
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}
              <Button variant="soft" size="lg" onClick={() => goto("browse")}>
                Parcourir toutes les associations
              </Button>
              <Button variant="soft" size="lg" onClick={reset}>
                <RotateCcw className="h-4 w-4" />
                Rejouer
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
