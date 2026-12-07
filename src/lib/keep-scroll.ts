import { useEffect } from "react";
import { useGame, type Step } from "@/lib/game-store";

/** Replace la personne à la hauteur où elle était sur cet écran. */
export function useKeepScroll(step: Step) {
  useEffect(() => {
    const saved = useGame.getState().scrolls[step] ?? 0;
    const frame = requestAnimationFrame(() => window.scrollTo(0, saved));
    const remember = () =>
      useGame.setState((s) => ({ scrolls: { ...s.scrolls, [step]: window.scrollY } }));
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", remember);
    };
  }, [step]);
}
