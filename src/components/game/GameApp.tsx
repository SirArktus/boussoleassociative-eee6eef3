import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { useGame, type PickKey, type Step } from "@/lib/game-store";
import { loadFiches } from "@/lib/fiches";
import {
  cardsLove,
  cardsHate,
  cardsFuture,
  cardsFeel,
  questionDispo,
  questionPublic,
  questionAmbiance,
  type SimpleCard,
  type Option,
} from "@/lib/game-data";
import { Screen, Title, Sub, NavBar, AppHeader } from "@/components/game/Screen";
import { CardGrid } from "@/components/game/CardGrid";
import { OptionList } from "@/components/game/OptionList";
import { Compass } from "@/components/game/Compass";
import { SwipeDeck } from "@/components/game/SwipeDeck";
import { ResultsScreen } from "@/components/game/ResultsScreen";
import { Browse } from "@/components/game/Browse";
import { Credit } from "@/components/game/Credit";
import { FeedbackBar } from "@/components/game/FeedbackBar";
import { AssoDetailSheet } from "@/components/game/AssoDetailSheet";

// Full-page screens that bring their own header (logo + actions).
const FULL_PAGE: Step[] = ["swipe", "results", "browse"];

export function GameApp() {
  const step = useGame((s) => s.step);
  useEffect(() => {
    useGame.persist?.rehydrate();
    loadFiches();
  }, []);
  return (
    <main className="min-h-screen flex flex-col">
      {step !== "welcome" && !FULL_PAGE.includes(step) && <AppHeader />}
      <div className="flex w-full flex-1 items-start justify-center">
        <AnimatePresence mode="wait">
          {step === "welcome" && <Welcome key="welcome" />}
          {step === "intro" && <Intro key="intro" />}
          {step === "love" && (
            <PickScreen key="love" stepKey="love" title="J'adore…" cards={cardsLove} />
          )}
          {step === "hate" && (
            <PickScreen
              key="hate"
              stepKey="hate"
              title="Ça, très peu pour moi…"
              cards={cardsHate}
            />
          )}
          {step === "dispo" && (
            <PickScreen
              key="dispo"
              stepKey="dispo"
              title={questionDispo.title}
              cards={questionDispo.cards}
            />
          )}
          {step === "future" && (
            <PickScreen
              key="future"
              stepKey="future"
              title="Dans un an, j'aimerais…"
              cards={cardsFuture}
            />
          )}
          {step === "public" && (
            <OptionScreen
              key="public"
              stepKey="public"
              title={questionPublic.title}
              options={questionPublic.options}
              twoColumns
            />
          )}
          {step === "ambiance" && (
            <PickScreen
              key="ambiance"
              stepKey="ambiance"
              title={questionAmbiance.title}
              cards={questionAmbiance.cards}
            />
          )}
          {step === "feel" && (
            <PickScreen
              key="feel"
              stepKey="feel"
              title="En rentrant chez moi, j'aimerais ressentir…"
              cards={cardsFeel}
            />
          )}
          {step === "swipe" && <SwipeDeck key="swipe" />}
          {step === "results" && <ResultsScreen key="results" />}
          {step === "browse" && <Browse key="browse" />}
        </AnimatePresence>
      </div>
      <footer className="mt-10 w-full">
        <Credit />
        <FeedbackBar />
      </footer>
      <AssoDetailSheet />
    </main>
  );
}

// ---------- Écrans ----------

function Welcome() {
  const goto = useGame((s) => s.goto);
  useEffect(() => {
    const t = setTimeout(() => goto("intro"), 4500);
    return () => clearTimeout(t);
  }, [goto]);
  return (
    <Screen keyId="welcome">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="mb-8"
      >
        <Compass spinning />
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.7 }}
        className="font-display font-bold tracking-tight text-4xl sm:text-5xl md:text-6xl text-center text-foreground leading-[1.05] mb-4"
      >
        La boussole associative
      </motion.h1>
      <motion.p
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 0.7 }}
        className="text-center text-muted-foreground max-w-md text-lg sm:text-xl"
      >
        Trouve les associations qui te ressemblent.
      </motion.p>
    </Screen>
  );
}

function Intro() {
  const next = useGame((s) => s.next);
  const goto = useGame((s) => s.goto);
  return (
    <Screen keyId="intro">
      <Title>En 3 minutes, je découvre les associations faites pour moi.</Title>
      <Sub>Pas d'inscription. Juste quelques cartes à choisir.</Sub>
      <div className="flex flex-col gap-3 w-full max-w-sm">
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={next}
          className="w-full rounded-full py-4 px-6 font-semibold text-primary-foreground bg-gradient-sunset shadow-glow"
        >
          ✨ Lançons la recherche !
        </motion.button>
        <button
          type="button"
          onClick={() => goto("browse")}
          className="w-full text-center rounded-full py-4 px-6 font-medium border border-border/70 bg-card/70 backdrop-blur text-foreground hover:bg-card transition-colors"
        >
          Parcourir toutes les associations
        </button>
        {/* Sort du site (annuaire de la mairie) : lien discret, annoncé comme tel. */}
        <a
          href="https://www.reze.fr/que-faire-a-reze/vie-associative-2/annuaire-des-associations/"
          target="_blank"
          rel="noreferrer"
          className="text-center text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 py-1"
        >
          Je sais déjà ce que je veux (annuaire de la mairie) ↗
        </a>
      </div>
    </Screen>
  );
}

function PickScreen({
  stepKey,
  title,
  cards,
}: {
  stepKey: PickKey;
  title: string;
  cards: SimpleCard[];
}) {
  const toggleChoice = useGame((s) => s.toggleChoice);
  const next = useGame((s) => s.next);
  const prev = useGame((s) => s.prev);
  const selectedIds = useGame((s) => s.selections[stepKey]);
  return (
    <Screen keyId={stepKey}>
      <Title>{title}</Title>
      <p className="text-sm text-muted-foreground/80 mt-2">Je peux choisir plusieurs cartes.</p>
      <div className="h-3" />
      <CardGrid
        cards={cards}
        selectedIds={selectedIds}
        onPick={(c) => toggleChoice(stepKey, c.id)}
      />
      <NavBar
        onPrev={prev}
        onNext={next}
        nextDisabled={selectedIds.length === 0}
        nextLabel={stepKey === "feel" ? "Voir mes associations" : "Suivant"}
      />
    </Screen>
  );
}

// Question à choix multiples en liste. Une réponse au moins est demandée.
function OptionScreen({
  stepKey,
  title,
  options,
  twoColumns = false,
}: {
  stepKey: PickKey;
  title: string;
  options: Option[];
  twoColumns?: boolean;
}) {
  const toggleChoice = useGame((s) => s.toggleChoice);
  const next = useGame((s) => s.next);
  const prev = useGame((s) => s.prev);
  const selectedIds = useGame((s) => s.selections[stepKey]);
  return (
    <Screen keyId={stepKey}>
      <Title>{title}</Title>
      <p className="text-sm text-muted-foreground/80 mt-2">Je peux choisir plusieurs réponses.</p>
      <div className="h-3" />
      <OptionList
        options={options}
        selectedIds={selectedIds}
        onPick={(o) => toggleChoice(stepKey, o.id)}
        twoColumns={twoColumns}
      />
      <NavBar onPrev={prev} onNext={next} nextDisabled={selectedIds.length === 0} />
    </Screen>
  );
}
