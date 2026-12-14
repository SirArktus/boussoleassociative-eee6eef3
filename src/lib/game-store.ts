import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  cardsLove,
  cardsHate,
  cardsFuture,
  cardsFeel,
  calculerScores,
  calculerTousLesScores,
  type Card,
  type Criterion,
  type Result,
} from "@/lib/game-data";
import { logChoice } from "@/lib/analytics";

export type Step =
  | "welcome"
  | "intro"
  | "love"
  | "hate"
  | "dispo"
  | "future"
  | "public"
  | "ambiance"
  | "feel"
  | "swipe"
  | "results"
  | "browse";

/** How many top-ranked associations the player swipes through. */
export const SWIPE_DECK_SIZE = 15;

export type PickKey =
  | "love"
  | "hate"
  | "future"
  | "feel"
  | "dispo"
  | "public"
  | "ambiance";

type Selections = Record<PickKey, string[]>;

type State = {
  step: Step;
  selections: Selections;
  /** Full ranking, computed once when the questionnaire is finished. */
  ranked: Result[];
  swipeIndex: number;
  /** Association names (ids) the player matched / passed. */
  liked: string[];
  passed: string[];
  /** Association whose detail sheet is open. */
  selectedId: string | null;
  /** Où la personne en était : filtre du catalogue et hauteur de page par écran. */
  category: string | null;
  scrolls: Partial<Record<Step, number>>;
  /** La partie en cours est déjà dans l'historique. */
  logged: boolean;
  goto: (s: Step) => void;
  toggleChoice: (key: PickKey, id: string) => void;
  next: () => void;
  prev: () => void;
  hasCurrentSelection: () => boolean;
  results: () => Result[];
  fullResults: () => Result[];
  criteria: () => { directs: Criterion[]; detestes: Criterion[] };
  /** Swipe the current deck card: advances the deck. */
  /** Vote (ou change son vote) sur une association du jeu. */
  swipe: (id: string, decision: "like" | "pass") => void;
  /** Carte du jeu actuellement au centre de l'écran de défilement. */
  setSwipeIndex: (i: number) => void;
  /** Add a match without moving the deck (catalogue, detail sheet). */
  addLike: (id: string) => void;
  openAsso: (id: string | null) => void;
  reset: () => void;
};

const LINEAR: Step[] = [
  "intro",
  "love",
  "hate",
  "dispo",
  "future",
  "public",
  "ambiance",
  "feel",
  "swipe",
  "results",
];

const initialSelections = (): Selections => ({
  love: [],
  hate: [],
  future: [],
  feel: [],
  dispo: [],
  public: [],
  ambiance: [],
});

function criteriaOf(cards: Card[], ids: string[]): Criterion[] {
  return cards.filter((c) => ids.includes(c.id)).map((c) => c.criterion);
}

function currentCriteria(sel: Selections) {
  const directs: Criterion[] = [
    ...criteriaOf(cardsLove, sel.love),
    ...criteriaOf(cardsFuture, sel.future),
    ...criteriaOf(cardsFeel, sel.feel),
  ];
  const detestes = criteriaOf(cardsHate, sel.hate);
  const choix = { dispo: sel.dispo, public: sel.public, ambiance: sel.ambiance };
  return { directs, detestes, choix };
}

// La place de la personne est gardée tant que l'onglet reste ouvert, même après
// un rechargement. Relue dans GameApp (après l'affichage, à cause du rendu serveur).
export const useGame = create<State>()(
  persist(
    (set, get) => ({
      step: "welcome",
      selections: initialSelections(),
      ranked: [],
      swipeIndex: 0,
      liked: [],
      passed: [],
      selectedId: null,
      category: null,
      scrolls: {},
      logged: false,

      goto: (step) => set({ step }),

      toggleChoice: (key, id) =>
        set((state) => {
          const current = state.selections[key];
          const nextList = current.includes(id)
            ? current.filter((x) => x !== id)
            : [...current, id];
          return { selections: { ...state.selections, [key]: nextList } };
        }),

      next: () => {
        const st = get();
        if (st.step === "feel") {
          // Questionnaire done: rank everything once, then start swiping.
          const { directs, detestes, choix } = currentCriteria(st.selections);
          set({
            step: "swipe",
            ranked: calculerTousLesScores(directs, detestes, choix),
            swipeIndex: 0,
            liked: [],
            passed: [],
            logged: false,
            scrolls: { ...st.scrolls, results: 0 },
          });
          return;
        }
        const idx = LINEAR.indexOf(st.step);
        if (idx >= 0 && idx + 1 < LINEAR.length) set({ step: LINEAR[idx + 1] });
      },

      prev: () => {
        const st = get();
        if (st.step === "intro") {
          set({ step: "welcome" });
          return;
        }
        const idx = LINEAR.indexOf(st.step);
        if (idx > 0) set({ step: LINEAR[idx - 1] });
      },

      hasCurrentSelection: () => {
        const st = get();
        const key = st.step as PickKey;
        if (key in st.selections) return st.selections[key].length > 0;
        return true;
      },

      results: () => {
        const { directs, detestes, choix } = currentCriteria(get().selections);
        return calculerScores(directs, detestes, 5, choix);
      },

      fullResults: () => {
        const { directs, detestes, choix } = currentCriteria(get().selections);
        return calculerTousLesScores(directs, detestes);
      },

      criteria: () => currentCriteria(get().selections),

      swipe: (id, decision) => {
        const s0 = get();
        // Un seul vote par association : revoter remplace le vote précédent.
        const already = decision === "like" ? s0.liked.includes(id) : s0.passed.includes(id);
        if (already) return;
        logChoice(id, decision);
        set((s) => ({
          liked:
            decision === "like"
              ? [...s.liked, id]
              : s.liked.filter((x) => x !== id),
          passed:
            decision === "pass"
              ? [...s.passed, id]
              : s.passed.filter((x) => x !== id),
        }));
      },

      setSwipeIndex: (i) => set({ swipeIndex: i }),

      addLike: (id) => {
        if (!get().liked.includes(id)) logChoice(id, "like");
        set((s) => ({ liked: s.liked.includes(id) ? s.liked : [...s.liked, id] }));
      },

      openAsso: (selectedId) => set({ selectedId }),

      reset: () =>
        set({
          step: "intro",
          selections: initialSelections(),
          ranked: [],
          swipeIndex: 0,
          liked: [],
          passed: [],
          selectedId: null,
          category: null,
          scrolls: {},
          logged: false,
        }),
    }),
    {
      name: "boussole-place",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      // Une partie commencée avant l'ajout des nouvelles questions n'a pas ces clés.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, selections: { ...current.selections, ...p.selections } };
      },
    },
  ),
);
