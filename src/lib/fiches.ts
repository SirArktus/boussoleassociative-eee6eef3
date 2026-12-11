// Textes des fiches (Supabase), ajoutés par-dessus les données du jeu.
// Public : seulement les fiches validées. Test : VITE_AFFICHER_BROUILLONS=true.
import { useEffect, useState } from "react";
import { create } from "zustand";
import ids from "@/data/fiches-ids.json";
import { hasRest, rest } from "@/lib/supabase-rest";

const showDrafts = import.meta.env.VITE_AFFICHER_BROUILLONS === "true";

export type Fiche = {
  id: string;
  statut: string;
  accroche: string | null;
  mots_cles: string | null;
  age_benevoles: string | null;
  mission: string | null;
  citation: string | null;
  valeurs: string | null;
  chiffres_cles: string | null;
  ouvert_a: string | null;
  contact_email: string | null;
  contact_phone: string | null;
};

const COLUMNS =
  "id,statut,accroche,mots_cles,age_benevoles,mission,citation,valeurs,chiffres_cles,ouvert_a,contact_email,contact_phone";

const useFiches = create<{ byId: Record<string, Fiche>; logos: Record<string, string> }>(() => ({
  byId: {},
  logos: {},
}));

let requested = false;

export async function loadFiches() {
  if (requested || !hasRest) return;
  requested = true;
  const filter = showDrafts ? "" : "&statut=eq.Valid%C3%A9e";
  try {
    const res = await rest(`associations?select=${COLUMNS}&accroche=not.is.null${filter}`);
    if (!res.ok) return;
    const rows: Fiche[] = await res.json();
    useFiches.setState({ byId: Object.fromEntries(rows.map((r) => [r.id, r])) });
  } catch {
    requested = false;
  }
}

/** Noms des associations dont la fiche est chargée (donc affichable). */
export function useFicheNames(): Set<string> {
  const byId = useFiches((s) => s.byId);
  return new Set(Object.entries(ids as Record<string, string>).filter(([, id]) => byId[id]).map(([nom]) => nom));
}

/** Fiche d'une association du jeu (identifiée par son nom), si disponible. */
export function useFiche(name: string | null | undefined): Fiche | undefined {
  const id = name ? (ids as Record<string, string>)[name] : undefined;
  return useFiches((s) => (id ? s.byId[id] : undefined));
}

/** Les 3 mots-clés précis d'une fiche (les notes du jeu, elles, ne sont pas affichées). */
export function motsCles(fiche: Fiche | undefined): string[] {
  return (fiche?.mots_cles ?? "")
    .split(/[,;·]/)
    .map((m) => m.trim())
    .filter(Boolean)
    .slice(0, 3);
}

/** Photo envoyée par l'association, chargée seulement quand sa fiche est ouverte. */
export function usePhoto(name: string | null | undefined): string | undefined {
  const id = name ? (ids as Record<string, string>)[name] : undefined;
  const [found, setFound] = useState<{ id: string; photo: string }>();
  useEffect(() => {
    if (!id || !hasRest) return;
    rest(`fiche_photos?select=photo&association_id=eq.${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: { photo: string }[]) => rows[0] && setFound({ id, photo: rows[0].photo }))
      .catch(() => {});
  }, [id]);
  return found && found.id === id ? found.photo : undefined;
}

// Les logos ne sont téléchargés que pour les associations réellement affichées
// à l'écran (regroupés en une demande), pour ménager le trafic Supabase.
const asked = new Set<string>();
let waiting: string[] = [];

function requestLogo(id: string) {
  if (!hasRest || asked.has(id)) return;
  asked.add(id);
  waiting.push(id);
  if (waiting.length > 1) return;
  setTimeout(() => {
    const batch = waiting;
    waiting = [];
    rest(`fiche_logos?select=association_id,logo&association_id=in.(${batch.join(",")})`)
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: { association_id: string; logo: string }[]) =>
        useFiches.setState((s) => ({
          logos: { ...s.logos, ...Object.fromEntries(rows.map((r) => [r.association_id, r.logo])) },
        })),
      )
      .catch(() => batch.forEach((i) => asked.delete(i)));
  }, 80);
}

export function useLogo(name: string, wanted = true): string | undefined {
  const id = (ids as Record<string, string>)[name];
  useEffect(() => {
    if (wanted && id) requestLogo(id);
  }, [wanted, id]);
  return useFiches((s) => (id ? s.logos[id] : undefined));
}
