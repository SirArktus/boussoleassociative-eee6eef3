import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Facebook, Globe, Heart, Instagram, MapPin, Share2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGame, SWIPE_DECK_SIZE } from "@/lib/game-store";
import { gradientClass, getView } from "@/lib/asso-display";
import { pageUrl, shareText } from "@/lib/share";

export function AssoDetailSheet() {
  const selectedId = useGame((s) => s.selectedId);
  const liked = useGame((s) => s.liked);
  const openAsso = useGame((s) => s.openAsso);
  const swipe = useGame((s) => s.swipe);
  const addLike = useGame((s) => s.addLike);
  const [note, setNote] = useState<string | null>(null);

  const view = getView(selectedId);
  const isLiked = view ? liked.includes(view.id) : false;

  // Escape closes the sheet.
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") openAsso(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, openAsso]);

  const handleShare = async () => {
    if (!view) return;
    const text = `Découvre ${view.name} (${view.category.label})${view.stand ? ` — stand ${view.stand} au Forum des associations` : ""}, trouvé avec La boussole associative.\n\n👉 ${pageUrl()}`;
    const outcome = await shareText(`${view.name} — La boussole associative`, text);
    if (outcome === "whatsapp") {
      setNote("WhatsApp s'ouvre dans un nouvel onglet.");
      setTimeout(() => setNote(null), 4000);
    }
  };

  const handleMatch = () => {
    if (!view) return;
    if (!isLiked) {
      // Matching the card currently on top of the deck also moves the deck on.
      const { step, ranked, swipeIndex } = useGame.getState();
      const current = ranked.slice(0, SWIPE_DECK_SIZE)[swipeIndex];
      if (step === "swipe" && current?.nom === view.id) swipe(view.id, "like");
      else addLike(view.id);
    }
    openAsso(null);
  };

  const links = view
    ? [
        { href: view.site, label: "Site web", Icon: Globe },
        { href: view.facebook, label: "Facebook", Icon: Facebook },
        { href: view.instagram, label: "Instagram", Icon: Instagram },
      ].filter((l) => l.href)
    : [];

  return (
    <AnimatePresence>
      {view && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-sm"
            onClick={() => openAsso(null)}
          />
          <motion.aside
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={view.name}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 280, damping: 32 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-background overflow-y-auto overscroll-contain"
          >
            {/* Hero */}
            <div className={`relative h-52 ${gradientClass(view.category.gradient)}`}>
              <div className="absolute inset-0 scrim-strong" />
              <button
                type="button"
                onClick={() => openAsso(null)}
                className="absolute top-5 right-5 h-10 w-10 rounded-full bg-card/95 backdrop-blur grid place-items-center shadow-soft hover:scale-105 transition-transform"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" />
              </button>
              <span className="absolute top-5 left-5 rounded-full bg-card/95 backdrop-blur px-3 py-1.5 text-xs font-semibold shadow-soft">
                {view.category.label}
              </span>
              <div className="absolute bottom-4 left-6 text-7xl drop-shadow-2xl">
                {view.category.emoji}
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              <header>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                  {view.name}
                </h2>
                <p className="mt-2 text-lg text-muted-foreground">{view.tagline}</p>
              </header>

              {view.stand && (
                <div className="rounded-2xl bg-gradient-sunset-soft border border-border/40 p-5 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-gradient-sunset grid place-items-center text-primary-foreground shadow-glow">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Au Forum des associations
                    </p>
                    <p className="font-display text-2xl font-bold">Stand {view.stand}</p>
                  </div>
                </div>
              )}

              <section>
                <h3 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Ce qu'on y vit
                </h3>
                <ul className="space-y-3">
                  {view.highlights.map((h) => (
                    <li key={h.criterion}>
                      <div className="flex items-center justify-between text-sm font-medium">
                        <span>{h.label}</span>
                        <span className="text-muted-foreground">{h.score}/5</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-sunset"
                          style={{ width: `${Math.max(0, Math.min(5, h.score)) * 20}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {view.cautions.length > 0 && (
                <section>
                  <h3 className="font-display text-xl font-bold mb-3">À savoir</h3>
                  <div className="flex flex-wrap gap-2">
                    {view.cautions.map((c) => (
                      <span
                        key={c}
                        className="rounded-lg bg-card border border-border px-3 py-1.5 text-sm"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {links.length > 0 && (
                <section>
                  <h3 className="font-display text-xl font-bold mb-3">Les retrouver en ligne</h3>
                  <div className="flex flex-wrap gap-2">
                    {links.map(({ href, label, Icon }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-card border border-border px-4 py-2 text-sm font-medium hover:border-primary/40 transition-colors"
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {/* Sticky bottom actions */}
              <div className="sticky bottom-0 -mx-6 sm:-mx-8 px-6 sm:px-8 py-4 bg-background/95 backdrop-blur border-t border-border">
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="soft"
                    size="lg"
                    className="flex-1 min-w-[120px]"
                    onClick={() => openAsso(null)}
                  >
                    Fermer
                  </Button>
                  <Button
                    variant="soft"
                    size="lg"
                    className="flex-1 min-w-[120px]"
                    onClick={handleShare}
                  >
                    <Share2 className="h-4 w-4" />
                    Partager
                  </Button>
                  <Button
                    variant="hero"
                    size="lg"
                    className="flex-1 min-w-[140px]"
                    onClick={handleMatch}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
                    {isLiked ? "Déjà matché" : "Matcher"}
                  </Button>
                </div>
                {note && (
                  <p role="status" className="mt-3 text-center text-sm text-muted-foreground">
                    {note}
                  </p>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
