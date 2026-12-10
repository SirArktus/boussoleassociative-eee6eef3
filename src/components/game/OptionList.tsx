import { motion } from "framer-motion";
import type { Option } from "@/lib/game-data";

type Props = {
  options: Option[];
  selectedIds: string[];
  onPick: (o: Option) => void;
  /** Deux colonnes sur écran large quand la liste est longue. */
  twoColumns?: boolean;
};

// Liste de réponses à choix multiples (texte seul, avec un petit complément facultatif).
export function OptionList({ options, selectedIds, onPick, twoColumns = false }: Props) {
  return (
    <div className={`grid gap-2 sm:gap-3 w-full ${twoColumns ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
      {options.map((o, i) => {
        const isSelected = selectedIds.includes(o.id);
        return (
          <motion.button
            key={o.id}
            type="button"
            onClick={() => onPick(o)}
            aria-pressed={isSelected}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            className={`relative overflow-hidden rounded-2xl bg-card px-4 py-3.5 text-left transition-all ${
              isSelected ? "border-2" : "border border-border/60 shadow-card hover:shadow-soft"
            }`}
            style={
              isSelected
                ? {
                    // Même rendu que les cartes : pas d'utilitaires Tailwind composés
                    // (fiabilité dans le Shadow DOM du widget).
                    borderColor: "var(--primary)",
                    boxShadow:
                      "0 0 0 4px color-mix(in srgb, var(--primary) 20%, transparent), var(--shadow-card)",
                  }
                : undefined
            }
          >
            <div className="relative z-10 font-display text-sm sm:text-base leading-tight text-foreground">
              {o.label}
            </div>
            {o.hint && (
              <div className="relative z-10 mt-0.5 text-xs sm:text-sm text-muted-foreground">
                {o.hint}
              </div>
            )}
            <div
              className={`absolute inset-0 pointer-events-none bg-gradient-sunset-soft transition-opacity ${
                isSelected ? "opacity-100" : "opacity-0"
              }`}
            />
          </motion.button>
        );
      })}
    </div>
  );
}
