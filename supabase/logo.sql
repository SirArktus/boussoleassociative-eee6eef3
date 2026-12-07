-- Logo des associations (affiché à la place de l'icône).
-- À exécuter APRÈS maj_fiche.sql. Ré-exécutable.

CREATE TABLE IF NOT EXISTS public.fiche_logos (
  association_id TEXT PRIMARY KEY REFERENCES public.associations(id) ON DELETE CASCADE,
  logo           TEXT NOT NULL,
  ajoute_le      TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fiche_logos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "lecture_publique" ON public.fiche_logos;
CREATE POLICY "lecture_publique" ON public.fiche_logos FOR SELECT USING (true);

-- Écriture uniquement avec le lien personnel. p_logo NULL : retire le logo.
CREATE OR REPLACE FUNCTION public.publier_mon_logo(p_cle TEXT, p_logo TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id  TEXT;
  v_nom TEXT;
BEGIN
  SELECT a.id, a.name INTO v_id, v_nom
  FROM public.fiche_liens l
  JOIN public.associations a ON a.id = l.association_id
  WHERE l.cle = p_cle AND l.actif;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF p_logo IS NULL THEN
    DELETE FROM public.fiche_logos WHERE association_id = v_id;
  ELSE
    IF length(p_logo) > 200000
       OR left(p_logo, 22) <> 'data:image/png;base64,'
       OR substr(p_logo, 23) ~ '[^A-Za-z0-9+/=]' THEN
      RAISE EXCEPTION 'logo refusé';
    END IF;
    INSERT INTO public.fiche_logos (association_id, logo) VALUES (v_id, p_logo)
    ON CONFLICT (association_id) DO UPDATE SET logo = excluded.logo, ajoute_le = now();
  END IF;

  INSERT INTO public.fiche_publications (association_id, association_nom, avant, modifications)
  VALUES (v_id, v_nom, '{}'::jsonb,
          jsonb_build_object('logo', CASE WHEN p_logo IS NULL THEN 'retiré' ELSE 'ajouté' END));
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.publier_mon_logo(TEXT, TEXT) TO anon;

SELECT 'Logo prêt' AS resultat;
