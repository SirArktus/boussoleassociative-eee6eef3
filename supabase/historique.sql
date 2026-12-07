-- Historique anonyme des parties. À exécuter dans Supabase (SQL Editor). Ré-exécutable.
-- Aucun identifiant de personne, d'appareil ou de session ; la date sans l'heure.

CREATE TABLE IF NOT EXISTS public.parties (
  jour    DATE NOT NULL DEFAULT current_date,
  source  TEXT NOT NULL CHECK (source IN ('site', 'widget')),
  love    TEXT[] NOT NULL DEFAULT '{}',
  hate    TEXT[] NOT NULL DEFAULT '{}',
  future  TEXT[] NOT NULL DEFAULT '{}',
  feel    TEXT[] NOT NULL DEFAULT '{}',
  top5    TEXT[] NOT NULL DEFAULT '{}'
);

-- Totaux par association et par jour, sans lien avec une partie.
CREATE TABLE IF NOT EXISTS public.choix_associations (
  jour        DATE NOT NULL DEFAULT current_date,
  association TEXT NOT NULL,
  decision    TEXT NOT NULL CHECK (decision IN ('like', 'pass')),
  total       BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, association, decision)
);

-- RLS sans aucune policy : illisible et non modifiable avec la clé publique.
ALTER TABLE public.parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.choix_associations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.enregistrer_partie(p JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF length(p::text) > 4000 THEN RETURN; END IF;
  INSERT INTO public.parties (source, love, hate, future, feel, top5) VALUES (
    CASE WHEN p->>'source' = 'widget' THEN 'widget' ELSE 'site' END,
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'love', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'hate', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'future', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'feel', '[]'))),
    ARRAY(SELECT jsonb_array_elements_text(COALESCE(p->'top5', '[]')))
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.enregistrer_partie(JSONB) TO anon;

CREATE OR REPLACE FUNCTION public.enregistrer_choix(p_association TEXT, p_decision TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF length(p_association) > 200 OR p_decision NOT IN ('like', 'pass') THEN RETURN; END IF;
  INSERT INTO public.choix_associations (association, decision, total)
  VALUES (p_association, p_decision, 1)
  ON CONFLICT (jour, association, decision)
  DO UPDATE SET total = choix_associations.total + 1;
END;
$$;
GRANT EXECUTE ON FUNCTION public.enregistrer_choix(TEXT, TEXT) TO anon;

-- ── Bilan à transmettre (à lancer à part, puis « Export » en CSV) ───────────
-- Parties par mois :
--   SELECT date_trunc('month', jour)::date AS mois, source, count(*) FROM parties GROUP BY 1, 2 ORDER BY 1;
-- Associations les plus proposées dans le top 5 :
--   SELECT a AS association, count(*) FROM parties, unnest(top5) a GROUP BY 1 ORDER BY 2 DESC;
-- Associations les plus aimées :
--   SELECT association, sum(total) AS likes FROM choix_associations WHERE decision = 'like' GROUP BY 1 ORDER BY 2 DESC;
-- Cartes les plus choisies :
--   SELECT carte, count(*) FROM parties, unnest(love || hate || future || feel) carte GROUP BY 1 ORDER BY 2 DESC;
