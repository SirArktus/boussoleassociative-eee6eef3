import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL ?? "";
const key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export const hasSupabase = Boolean(url && key);

// createClient refuse une URL vide : valeur inerte quand rien n'est configuré,
// pour que le jeu continue de fonctionner sans Supabase.
export const supabase = createClient(
  hasSupabase ? url : "https://placeholder.supabase.co",
  hasSupabase ? key : "placeholder-anon-key",
);
