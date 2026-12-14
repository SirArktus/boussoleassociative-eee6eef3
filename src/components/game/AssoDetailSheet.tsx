import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Facebook, Globe, Heart, Instagram, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGame, SWIPE_DECK_SIZE } from "@/lib/game-store";
import { gradientClass, getView } from "@/lib/asso-display";
import { pageUrl, shareText } from "@/lib/share";
import { motsCles, useFiche, useLogo, usePhoto } from "@/lib/fiches";
import { AssoIcon, FicheContent } from "@/components/game/FicheContent";

export function AssoDetailSheet() {
  const selectedId = useGame((s) => s.selectedId);
  const liked = useGame((s) => s.liked);
  const openAsso = useGame((s) => s.openAsso);
  const swipe = useGame((s) => s.swipe);
  const addLike = useGame((s) => s.addLike);
  const [note, setNote] = useState<string | null>(null);

  const view = getView(selectedId);
  const fiche = useFiche(view?.id);
  const photo = usePhoto(view?.id);
  const logo = useLogo(view?.id ?? "");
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
    const text = `Découvre ${view.name} (${view.category.label}), trouvé avec La boussole associative.\n\n👉 ${pageUrl()}`;
    const outcome = await shareText(`${view.name} — La boussole associative`, text);
    if (outcome === "whatsapp") {
      setNote("WhatsApp s'ouvre dans un nouvel onglet.");
      setTimeout(() => setNote(null), 4000);
    }
  };

  const handleMatch = () => {
    if (!view) return;
    if (!isLiked) {
      // Dans le jeu, le vote passe par le même chemin que le swipe (un seul vote par fiche).
      const { step, ranked } = useGame.getState();
      const inDeck = ranked.slice(0, SWIPE_DECK_SIZE).some((r) => r.nom === view.id);
      if (step === "swipe" && inDeck) swipe(view.id, "like");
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
              {photo && (
                <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
              {!photo && <div className="absolute inset-0 scrim-strong" />}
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
              {(!photo || logo) && (
                <div className="absolute bottom-4 left-6 text-7xl drop-shadow-2xl">
                  <AssoIcon name={view.id} emoji={view.category.emoji} />
                </div>
              )}
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              <header>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                  {view.name}
                </h2>
                {fiche?.accroche && (
                  <p className="mt-2 text-lg text-muted-foreground">{fiche.accroche}</p>
                )}
                {motsCles(fiche).length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {motsCles(fiche).map((m) => (
                      <span
                        key={m}
                        className="rounded-lg bg-card border border-border px-3 py-1.5 text-sm font-medium"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </header>

              {fiche && <FicheContent fiche={fiche} />}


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
