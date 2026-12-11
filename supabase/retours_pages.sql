-- Retours des testeurs sur chaque page du jeu (« J'aime / À retravailler / À retirer »
-- + commentaire libre). À exécuter dans Supabase (SQL Editor). Ré-exécutable.
-- Anonyme : aucun identifiant de personne, d'appareil ou de session. Une ligne par action
-- (un vote ou un commentaire), avec la date et l'heure exactes et le numéro de page.
--
-- Numéros de page : 1 intro · 2 J'adore · 3 Très peu pour moi · 4 Disponibilités ·
-- 5 Dans un an · 6 Pour qui · 7 Ambiance · 8 En rentrant chez moi · 9 Swipe ·
-- 10 Mes associations (résultats) · 11 Catalogue.

CREATE TABLE IF NOT EXISTS public.retours_pages (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cree_le     TIMESTAMPTZ NOT NULL DEFAULT now(),            -- date et heure (UTC)
  source      TEXT NOT NULL CHECK (source IN ('site', 'widget')),
  page_numero SMALLINT NOT NULL CHECK (page_numero BETWEEN 1 AND 50),
  page_nom    TEXT NOT NULL,                                  -- ex. « ambiance », « results »
  type        TEXT NOT NULL CHECK (type IN ('vote', 'commentaire')),
  avis        TEXT CHECK (avis IN ('aime', 'a_retravailler', 'a_retirer')),
  commentaire TEXT
);

-- RLS sans aucune policy : illisible et non modifiable avec la clé publique.
ALTER TABLE public.retours_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.retours_pages FROM anon, authenticated;

-- Seule porte d'entrée pour la clé publique : un enregistrement validé.
CREATE OR REPLACE FUNCTION public.enregistrer_retour(p JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_type  TEXT := p->>'type';
  v_avis  TEXT := NULLIF(p->>'avis', '');
  v_texte TEXT := NULLIF(left(btrim(COALESCE(p->>'commentaire', '')), 1000), '');
  v_page  INT  := (p->>'page_numero')::INT;
BEGIN
  IF length(p::text) > 3000 THEN RETURN; END IF;
  IF v_type NOT IN ('vote', 'commentaire') THEN RETURN; END IF;
  IF v_page IS NULL OR v_page NOT BETWEEN 1 AND 50 THEN RETURN; END IF;
  IF v_avis IS NOT NULL AND v_avis NOT IN ('aime', 'a_retravailler', 'a_retirer') THEN RETURN; END IF;
  IF v_type = 'vote' AND v_avis IS NULL THEN RETURN; END IF;
  IF v_type = 'commentaire' AND v_texte IS NULL THEN RETURN; END IF;
  INSERT INTO public.retours_pages (source, page_numero, page_nom, type, avis, commentaire)
  VALUES (
    CASE WHEN p->>'source' = 'widget' THEN 'widget' ELSE 'site' END,
    v_page,
    left(COALESCE(p->>'page_nom', ''), 40),
    v_type,
    v_avis,
    CASE WHEN v_type = 'commentaire' THEN v_texte ELSE NULL END
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.enregistrer_retour(JSONB) TO anon;

-- Synthèse par page, pour piloter l'amélioration continue. Lisible uniquement depuis
-- Supabase (SQL Editor / Table Editor), jamais avec la clé publique.
-- Les votes comptent les lignes type = 'vote' ; un commentaire garde en plus l'avis
-- donné sur la page au moment de l'envoi (sans être recompté comme vote).
CREATE OR REPLACE VIEW public.retours_par_page
WITH (security_invoker = true) AS
SELECT
  page_numero,
  max(page_nom)                                              AS page_nom,
  count(*) FILTER (WHERE type = 'vote' AND avis = 'aime')            AS aime,
  count(*) FILTER (WHERE type = 'vote' AND avis = 'a_retravailler')  AS a_retravailler,
  count(*) FILTER (WHERE type = 'vote' AND avis = 'a_retirer')       AS a_retirer,
  count(*) FILTER (WHERE type = 'commentaire')                       AS commentaires,
  max(cree_le)                                               AS dernier_retour
FROM public.retours_pages
GROUP BY page_numero
ORDER BY page_numero;
REVOKE ALL ON public.retours_par_page FROM anon, authenticated;

-- Exemples d'exploitation :
--   SELECT * FROM retours_par_page;
--   SELECT cree_le, page_numero, page_nom, avis, commentaire
--     FROM retours_pages WHERE type = 'commentaire' ORDER BY cree_le DESC;
-- Export : Table Editor > retours_pages > Export to CSV.
