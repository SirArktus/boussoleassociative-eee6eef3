import { useCallback, useEffect, useMemo, useRef } from "react";
import { ArrowLeft, ArrowRight, Heart, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/game/BrandMark";
import { LIKE_DIRECTION, SwipeCard } from "@/components/game/SwipeCard";
import { useGame, SWIPE_DECK_SIZE } from "@/lib/game-store";
import { logPlaythrough } from "@/lib/analytics";
import { getView, matchReasons } from "@/lib/asso-display";

export function SwipeDeck() {
  const ranked = useGame((s) => s.ranked);
  const swipeIndex = useGame((s) => s.swipeIndex);
  const setSwipeIndex = useGame((s) => s.setSwipeIndex);
  const liked = useGame((s) => s.liked);
  const passed = useGame((s) => s.passed);
  const selections = useGame((s) => s.selections);
  const criteria = useGame((s) => s.criteria);
  const swipe = useGame((s) => s.swipe);
  const openAsso = useGame((s) => s.openAsso);
  const goto = useGame((s) => s.goto);
  const reset = useGame((s) => s.reset);

  const deck = useMemo(() => ranked.slice(0, SWIPE_DECK_SIZE), [ranked]);
  const { directs, detestes } = useMemo(() => criteria(), [criteria]);

  const scroller = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const wraps = useRef<(HTMLDivElement | null)[]>([]);
  const raf = useRef(0);

  // One anonymous log per landing on this screen: picked cards and top 5.
  useEffect(() => {
    if (useGame.getState().logged || ranked.length === 0) return;
    useGame.setState({ logged: true });
    logPlaythrough({ selections, top5: ranked.slice(0, 5) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrollTopFor = (i: number) => {
    const el = scroller.current;
    const it = items.current[i];
    if (!el || !it) return 0;
    return it.offsetTop - (el.clientHeight - it.clientHeight) / 2;
  };

  const goToCard = useCallback((i: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ top: scrollTopFor(i), behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Met en valeur la carte du centre (les voisines sont un peu plus petites et claires)
  // et mémorise laquelle est au centre.
  const onScroll = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const el = scroller.current;
      if (!el) return;
      const mid = el.scrollTop + el.clientHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      items.current.forEach((it, i) => {
        if (!it) return;
        const d = Math.abs(it.offsetTop + it.clientHeight / 2 - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
        const w = wraps.current[i];
        if (w) {
          const t = Math.min(d / (it.clientHeight + 16), 1);
          w.style.transform = `scale(${1 - t * 0.06})`;
          w.style.opacity = String(1 - t * 0.4);
        }
      });
      if (best !== useGame.getState().swipeIndex) setSwipeIndex(best);
    });
  }, [setSwipeIndex]);

  // À l'arrivée, on se place sur la carte en cours (utile après un rechargement).
  useEffect(() => {
    goToCard(Math.min(swipeIndex, deck.length), false);
    onScroll();
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Après un vote, on passe à la fiche suivante (ou à l'écran de fin).
  const vote = (id: string, i: number, decision: "like" | "pass") => {
    swipe(id, decision);
    setTimeout(() => goToCard(Math.min(i + 1, deck.length)), 350);
  };

  const atEnd = swipeIndex >= deck.length;
  const likeLeft = LIKE_DIRECTION === "left";
  const legendLike = (
    <span className="inline-flex items-center gap-1.5">
      {likeLeft && <ArrowLeft className="h-5 w-5" />}
      <span className="text-2xl leading-none">👍</span>
      {!likeLeft && <ArrowRight className="h-5 w-5" />}
    </span>
  );
  const legendPass = (
    <span className="inline-flex items-center gap-1.5">
      {likeLeft && <span className="text-2xl leading-none">❌</span>}
      {likeLeft && <ArrowRight className="h-5 w-5" />}
      {!likeLeft && <ArrowLeft className="h-5 w-5" />}
      {!likeLeft && <span className="text-2xl leading-none">❌</span>}
    </span>
  );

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

      <div className="relative z-10 flex-1 mx-auto w-full max-w-md px-6 flex flex-col justify-center pb-6">
        <div className="text-center mb-2 h-5">
          {!atEnd && (
            <p className="text-sm text-muted-foreground">
              {swipeIndex + 1} sur {deck.length}
            </p>
          )}
        </div>

        <div className="mb-2 flex items-center justify-between px-1 text-muted-foreground">
          {likeLeft ? legendLike : legendPass}
          {likeLeft ? legendPass : legendLike}
        </div>

        <div
          ref={scroller}
          onScroll={onScroll}
          tabIndex={0}
          aria-label="Associations : fais défiler pour passer de l'une à l'autre"
          className="relative overflow-y-auto overscroll-contain flex flex-col gap-4 py-16 -mx-6 px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={
            {
              "--card-h": "clamp(430px, calc(100svh - 360px), 540px)",
              height: "calc(var(--card-h) + 8rem)",
              // En style direct : les variables Tailwind du snap ne se résolvent pas
              // toujours dans le Shadow DOM du widget.
              scrollSnapType: "y mandatory",
            } as React.CSSProperties
          }
        >
          {deck.map((r, i) => {
            const view = getView(r.nom);
            if (!view) return null;
            const status = liked.includes(view.id)
              ? "like"
              : passed.includes(view.id)
                ? "pass"
                : null;
            return (
              <div
                key={view.id}
                ref={(el) => {
                  items.current[i] = el;
                }}
                className="snap-center shrink-0"
                style={{ height: "var(--card-h)" }}
              >
                <div
                  ref={(el) => {
                    wraps.current[i] = el;
                  }}
                  className="h-full will-change-transform"
                >
                  <SwipeCard
                    view={view}
                    rank={i + 1}
                    status={status}
                    reasons={matchReasons(view, directs, detestes)}
                    onLike={() => vote(view.id, i, "like")}
                    onPass={() => vote(view.id, i, "pass")}
                    onOpen={() => openAsso(view.id)}
                  />
                </div>
              </div>
            );
          })}

          {/* Fin du défilement */}
          <div
            ref={(el) => {
              items.current[deck.length] = el;
            }}
            className="snap-center shrink-0 flex items-center justify-center text-center"
            style={{ height: "var(--card-h)" }}
          >
            <div className="animate-scale-in">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="font-display text-3xl font-bold">Tu as tout vu !</h2>
              <p className="mt-3 text-muted-foreground max-w-sm mx-auto">
                {liked.length > 0
                  ? `Tu as matché avec ${liked.length} asso${liked.length > 1 ? "s" : ""}. Ouvre leurs fiches pour les découvrir.`
                  : "Aucun match cette fois. Remonte voir les fiches, ou rejoue pour explorer d'autres directions."}
              </p>
              <div className="mt-6 flex flex-col gap-3 items-center">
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
          </div>
        </div>
      </div>
    </div>
  );
}
