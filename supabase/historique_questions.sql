-- Ajoute à l'historique anonyme les réponses aux 3 questions qui ne comptent pas
-- (encore) dans le classement : disponibilité, public, ambiance.
-- À exécuter dans Supabase (SQL Editor) APRÈS historique.sql. Ré-exécutable.
-- Tant que ce script n'est pas lancé, le site fonctionne : ces réponses sont
-- simplement ignorées par enregistrer_partie.

ALTER TABLE public.parties
  ADD COLUMN IF NOT EXISTS dispo    TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS public   TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS ambiance TEXT[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.enregistrer_partie(p JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF length(p::text) > 4000 THEN RETURN; END IF;
  INSERT INTO public.parties (source, love, hate, future, feel, dispo, public, ambiance, top5) VALUES (
    CASE WHEN p->>'source' = 'widget' THEN 'widget' ELSE 'site' END,
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'love', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'hate', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'future', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'feel', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'dispo', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'public', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'ambiance', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'top5', '[]')))
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.enregistrer_partie(JSONB) TO anon;
