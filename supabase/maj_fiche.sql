-- Âge des bénévoles (facultatif) et photo de la fiche.
-- À exécuter APRÈS mots_cles.sql. Ré-exécutable. Rien n'est pré-rempli.

ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS age_benevoles TEXT;

CREATE OR REPLACE FUNCTION public.publier_ma_fiche(p_cle TEXT, p_fiche JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_avant public.associations%ROWTYPE;
  v_new   public.associations%ROWTYPE;
BEGIN
  IF length(p_fiche::text) > 20000 THEN
    RAISE EXCEPTION 'fiche trop longue';
  END IF;

  SELECT a.* INTO v_avant
  FROM public.fiche_liens l
  JOIN public.associations a ON a.id = l.association_id
  WHERE l.cle = p_cle AND l.actif;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Champ absent : inchangé. Champ vide : effacé.
  v_new := jsonb_populate_record(v_avant, (
    SELECT COALESCE(jsonb_object_agg(key, CASE WHEN value = '""'::jsonb THEN 'null'::jsonb ELSE value END), '{}'::jsonb)
    FROM jsonb_each(p_fiche)
    WHERE key IN ('secteur','domaine','public_beneficiaire','frequence','taille_equipe','role',
                  'a_distance','accueil_debutant','ouvert_a','accroche','chiffres_cles','mission',
                  'culture','citation','valeurs','website','contact_email','contact_phone','mots_cles','age_benevoles')
  ));

  IF v_new.website ~* '^\s*(javascript|data|vbscript):' THEN
    v_new.website := v_avant.website;
  END IF;

  UPDATE public.associations SET
    secteur = v_new.secteur, domaine = v_new.domaine, public_beneficiaire = v_new.public_beneficiaire,
    frequence = v_new.frequence, taille_equipe = v_new.taille_equipe, role = v_new.role,
    a_distance = v_new.a_distance, accueil_debutant = v_new.accueil_debutant,
    ouvert_a = v_new.ouvert_a, accroche = v_new.accroche, chiffres_cles = v_new.chiffres_cles,
    mission = v_new.mission, culture = v_new.culture, citation = v_new.citation,
    valeurs = v_new.valeurs, website = v_new.website,
    contact_email = v_new.contact_email, contact_phone = v_new.contact_phone,
    mots_cles = v_new.mots_cles, age_benevoles = v_new.age_benevoles,
    statut = 'Validée', date_validation = now()
  WHERE id = v_avant.id;

  INSERT INTO public.fiche_publications (association_id, association_nom, avant, modifications)
  VALUES (v_avant.id, v_avant.name, to_jsonb(v_avant), p_fiche);

  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.publier_ma_fiche(TEXT, JSONB) TO anon;

-- ── Photo ───────────────────────────────────────────────────────────────────
-- Une photo horizontale par association, réduite par le navigateur avant envoi.
-- Table à part pour ne pas alourdir la liste des associations.
CREATE TABLE IF NOT EXISTS public.fiche_photos (
  association_id TEXT PRIMARY KEY REFERENCES public.associations(id) ON DELETE CASCADE,
  photo          TEXT NOT NULL,
  ajoutee_le     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fiche_photos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "lecture_publique" ON public.fiche_photos;
CREATE POLICY "lecture_publique" ON public.fiche_photos FOR SELECT USING (true);

-- Écriture uniquement avec le lien personnel. p_photo NULL : retire la photo.
CREATE OR REPLACE FUNCTION public.publier_ma_photo(p_cle TEXT, p_photo TEXT)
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

  IF p_photo IS NULL THEN
    DELETE FROM public.fiche_photos WHERE association_id = v_id;
  ELSE
    IF length(p_photo) > 600000
       OR left(p_photo, 23) <> 'data:image/jpeg;base64,'
       OR substr(p_photo, 24) ~ '[^A-Za-z0-9+/=]' THEN
      RAISE EXCEPTION 'photo refusée';
    END IF;
    INSERT INTO public.fiche_photos (association_id, photo) VALUES (v_id, p_photo)
    ON CONFLICT (association_id) DO UPDATE SET photo = excluded.photo, ajoutee_le = now();
  END IF;

  INSERT INTO public.fiche_publications (association_id, association_nom, avant, modifications)
  VALUES (v_id, v_nom, '{}'::jsonb,
          jsonb_build_object('photo', CASE WHEN p_photo IS NULL THEN 'retirée' ELSE 'ajoutée' END));
  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.publier_ma_photo(TEXT, TEXT) TO anon;

-- Le résultat affiche le lien pour essayer la page avec l'association de test.
SELECT 'https://test.boussole-jce.workers.dev/ma-fiche#cle=' || cle AS lien_de_test
FROM public.fiche_liens WHERE association_id = 'asso-test';
