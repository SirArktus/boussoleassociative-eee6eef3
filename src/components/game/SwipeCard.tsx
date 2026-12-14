import { motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { Heart, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { gradientClass, rankLabel, type AssoView } from "@/lib/asso-display";
import { motsCles, useFiche } from "@/lib/fiches";
import { AssoIcon } from "@/components/game/FicheContent";

/** Sens du swipe qui vaut « 👍 » (l'autre sens vaut « ❌ »), comme dans la légende. */
export const LIKE_DIRECTION: "left" | "right" = "right";

interface SwipeCardProps {
  view: AssoView;
  rank: number;
  reasons: string[];
  /** Vote déjà donné sur cette fiche. */
  status: "like" | "pass" | null;
  onLike: () => void;
  onPass: () => void;
  onOpen: () => void;
}

export function SwipeCard({ view, rank, reasons, status, onLike, onPass, onOpen }: SwipeCardProps) {
  const fiche = useFiche(view.id);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-10, 0, 10]);
  // Gros 👍 côté « like », grosse croix côté « pass », qui apparaissent pendant le glissement.
  const likeSide = LIKE_DIRECTION === "left" ? -1 : 1;
  const likeOpacity = useTransform(x, (v) => Math.min(1, Math.max(0, (v * likeSide - 40) / 100)));
  const passOpacity = useTransform(x, (v) => Math.min(1, Math.max(0, (-v * likeSide - 40) / 100)));

  const handleEnd = (_: unknown, info: PanInfo) => {
    const dx = info.offset.x * likeSide;
    if (dx > 120) onLike();
    else if (dx < -120) onPass();
  };

  return (
    <motion.div
      className="relative h-full w-full rounded-3xl shadow-card overflow-hidden bg-card cursor-grab active:cursor-grabbing"
      style={{ x, rotate }}
      drag="x"
      dragDirectionLock
      dragSnapToOrigin
      dragElastic={0.7}
      onDragEnd={handleEnd}
    >
      {/* Fond de la fiche déjà votée : grand cœur ou grande croix. */}
      {status && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 top-36 flex items-center justify-center select-none"
        >
          {status === "like" ? (
            <Heart className="size-56 text-primary/15 fill-primary/15" strokeWidth={0} />
          ) : (
            <X className="size-56 text-destructive/15" strokeWidth={3} />
          )}
        </div>
      )}

      {/* Visual top */}
      <div className={cn("relative h-36 shrink-0", gradientClass(view.category.gradient))}>
        <div className="absolute inset-0 scrim-strong" />
        <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-2">
          <span className="rounded-full bg-card/95 backdrop-blur px-3 py-1 text-xs font-semibold text-foreground shadow-soft">
            {view.category.label}
          </span>
          <span className="rounded-full bg-card/95 backdrop-blur px-3 py-1 text-xs font-bold shadow-soft">
            <span className="text-gradient-sunset">{rankLabel(rank)}</span>
          </span>
        </div>
        <div className="absolute bottom-3 left-4 text-5xl drop-shadow-lg">
          <AssoIcon name={view.id} emoji={view.category.emoji} />
        </div>

        {/* Pendant le glissement */}
        <motion.div
          style={{ opacity: likeOpacity }}
          className={cn(
            "absolute top-1/2 -translate-y-1/2 text-[9rem] leading-none drop-shadow-lg",
            LIKE_DIRECTION === "left" ? "left-5" : "right-5",
          )}
          aria-hidden
        >
          👍
        </motion.div>
        <motion.div
          style={{ opacity: passOpacity }}
          className={cn(
            "absolute top-1/2 -translate-y-1/2 text-[9rem] leading-none drop-shadow-lg",
            LIKE_DIRECTION === "left" ? "right-5" : "left-5",
          )}
          aria-hidden
        >
          ❌
        </motion.div>
      </div>

      {/* Body */}
      <div className="relative p-5 sm:p-6 flex flex-col h-[calc(100%-9rem)]">
        <div>
          <h3 className="font-display text-2xl font-bold leading-tight line-clamp-2">
            {view.name}
          </h3>
          <p className="mt-1 text-muted-foreground text-sm line-clamp-2">{fiche?.accroche}</p>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 overflow-hidden max-h-[3.75rem]">
          {motsCles(fiche).map((m) => (
            <span key={m} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
              {m}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-3 space-y-1.5 overflow-hidden">
          {reasons.slice(0, 2).map((r) => (
            <div key={r} className="flex items-start gap-2 text-xs">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-gradient-sunset shrink-0" />
              <span className="text-muted-foreground leading-snug line-clamp-2">{r}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-3 flex items-center justify-center gap-3">
          <Button
            variant="pass"
            size="icon-lg"
            onClick={onPass}
            aria-label="Passer"
            aria-pressed={status === "pass"}
          >
            <X className="size-7" />
          </Button>
          <Button variant="soft" size="lg" onClick={onOpen}>
            <Info className="h-4 w-4" />
            En savoir +
          </Button>
          <Button
            variant="like"
            size="icon-lg"
            onClick={onLike}
            aria-label="Match"
            aria-pressed={status === "like"}
          >
            <Heart className="size-7 fill-current" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
