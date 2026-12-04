import { motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { Heart, Info, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { gradientClass, rankLabel, type AssoView } from "@/lib/asso-display";

interface SwipeCardProps {
  view: AssoView;
  rank: number;
  reasons: string[];
  onLike: () => void;
  onPass: () => void;
  onOpen: () => void;
  active: boolean;
  zIndex: number;
  offset: number; // 0 for top, +1 +2 behind
}

export function SwipeCard({
  view,
  rank,
  reasons,
  onLike,
  onPass,
  onOpen,
  active,
  zIndex,
  offset,
}: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-18, 0, 18]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const passOpacity = useTransform(x, [-140, -40], [1, 0]);

  const handleEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 120) onLike();
    else if (info.offset.x < -120) onPass();
  };

  return (
    <motion.div
      className={cn(
        "absolute inset-0 rounded-3xl shadow-card overflow-hidden bg-card",
        active ? "cursor-grab active:cursor-grabbing" : "pointer-events-none",
      )}
      style={{
        x: active ? x : 0,
        rotate: active ? rotate : 0,
        zIndex,
        scale: 1 - offset * 0.04,
        y: offset * 12,
      }}
      drag={active ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={handleEnd}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      {/* Visual top */}
      <div className={cn("relative h-36", gradientClass(view.category.gradient))}>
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
          {view.category.emoji}
        </div>

        {/* Swipe overlays */}
        {active && (
          <>
            <motion.div
              style={{ opacity: likeOpacity }}
              className="absolute top-12 left-5 rounded-xl border-4 border-primary bg-card/90 backdrop-blur px-4 py-1.5 font-display font-extrabold text-primary tracking-wider rotate-[-12deg]"
            >
              MATCH ❤️
            </motion.div>
            <motion.div
              style={{ opacity: passOpacity }}
              className="absolute top-12 right-5 rounded-xl border-4 border-destructive bg-card/90 backdrop-blur px-4 py-1.5 font-display font-extrabold text-destructive tracking-wider rotate-[12deg]"
            >
              PASS
            </motion.div>
          </>
        )}
      </div>

      {/* Body */}
      <div className="p-5 sm:p-6 flex flex-col h-[calc(100%-9rem)]">
        <div>
          <h3 className="font-display text-2xl font-bold leading-tight">{view.name}</h3>
          <p className="mt-1 text-muted-foreground text-sm">{view.tagline}</p>
        </div>

        {view.stand && (
          <div className="mt-3 inline-flex items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
            <MapPin className="h-3.5 w-3.5" />
            Stand {view.stand}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {view.highlights.slice(0, 4).map((h) => (
            <span
              key={h.criterion}
              className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium"
            >
              {h.label}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-3 space-y-1.5">
          {reasons.slice(0, 2).map((r) => (
            <div key={r} className="flex items-start gap-2 text-xs">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-gradient-sunset shrink-0" />
              <span className="text-muted-foreground leading-snug">{r}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        {active && (
          <div className="mt-4 flex items-center justify-center gap-3">
            <Button variant="pass" size="icon-lg" onClick={onPass} aria-label="Passer">
              <X className="size-7" />
            </Button>
            <Button variant="soft" size="lg" onClick={onOpen}>
              <Info className="h-4 w-4" />
              En savoir +
            </Button>
            <Button variant="like" size="icon-lg" onClick={onLike} aria-label="Match">
              <Heart className="size-7 fill-current" />
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
