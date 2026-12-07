-- Validation des fiches par lien personnel.
-- À exécuter dans Supabase (SQL Editor) APRÈS schema.sql. Ré-exécutable sans risque.

-- ── 1. Verrouiller l'ancien parcours ────────────────────────────────────────
-- Par défaut, Postgres/Supabase autorise tout le monde à appeler une nouvelle
-- fonction : il faut le retirer explicitement.
REVOKE EXECUTE ON FUNCTION public.submit_fiche_patch(TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.approve_fiche_patch(TEXT)       FROM PUBLIC, anon, authenticated;

-- ── 2. Les liens (secrets) et l'historique ──────────────────────────────────
-- RLS activée sans aucune policy : illisible avec la clé publique.
CREATE TABLE IF NOT EXISTS public.fiche_liens (
  association_id TEXT PRIMARY KEY REFERENCES public.associations(id) ON DELETE CASCADE,
  cle            TEXT NOT NULL UNIQUE
                 DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  actif          BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fiche_liens ENABLE ROW LEVEL SECURITY;

-- Une ligne à chaque publication : c'est la liste "à vérifier" et la sauvegarde.
CREATE TABLE IF NOT EXISTS public.fiche_publications (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  association_id   TEXT NOT NULL REFERENCES public.associations(id) ON DELETE CASCADE,
  association_nom  TEXT NOT NULL,
  publiee_le       TIMESTAMPTZ NOT NULL DEFAULT now(),
  verifiee         BOOLEAN NOT NULL DEFAULT false,
  avant            JSONB NOT NULL,
  modifications    JSONB NOT NULL
);
ALTER TABLE public.fiche_publications ENABLE ROW LEVEL SECURITY;

-- ── 3. Les deux seules portes ouvertes au public ────────────────────────────
CREATE OR REPLACE FUNCTION public.lire_ma_fiche(p_cle TEXT)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT to_jsonb(a) - 'pending_patch' - 'pending_submitted_at'
  FROM public.fiche_liens l
  JOIN public.associations a ON a.id = l.association_id
  WHERE l.cle = p_cle AND l.actif;
$$;
GRANT EXECUTE ON FUNCTION public.lire_ma_fiche(TEXT) TO anon;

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
                  'culture','citation','valeurs','website','contact_email','contact_phone')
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
    statut = 'Validée', date_validation = now()
  WHERE id = v_avant.id;

  INSERT INTO public.fiche_publications (association_id, association_nom, avant, modifications)
  VALUES (v_avant.id, v_avant.name, to_jsonb(v_avant), p_fiche);

  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.publier_ma_fiche(TEXT, JSONB) TO anon;

-- ── 4. Asso fictive pour tester (jamais dans le matching) ───────────────────
INSERT INTO public.associations (id, name, accroche, mission, excluded_from_matching)
VALUES ('asso-test', 'Association TEST (fictive)', 'Une accroche à corriger.', 'Une mission à corriger.', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.fiche_liens (association_id) VALUES ('asso-test')
ON CONFLICT (association_id) DO NOTHING;

-- Le résultat affiche le lien de test (valable sur ton ordinateur).
SELECT 'http://localhost:8080/ma-fiche#cle=' || cle AS lien_de_test
FROM public.fiche_liens WHERE association_id = 'asso-test';

-- ─────────────────────────────────────────────────────────────────────────────
-- AIDE-MÉMOIRE (à copier à part quand tu en as besoin)
--
-- Créer les liens de toutes les assos qui ont un email, et les lister :
--   INSERT INTO fiche_liens (association_id)
--     SELECT id FROM associations WHERE contact_email IS NOT NULL
--     ON CONFLICT DO NOTHING;
--   SELECT a.name, a.contact_email,
--          'https://ADRESSE-DU-SITE/ma-fiche#cle=' || l.cle AS lien
--   FROM fiche_liens l JOIN associations a ON a.id = l.association_id
--   WHERE l.actif AND a.id <> 'asso-test' ORDER BY a.name;
--
-- Publications à vérifier :
--   SELECT id, association_nom, publiee_le, modifications
--   FROM fiche_publications WHERE NOT verifiee ORDER BY publiee_le;
--   UPDATE fiche_publications SET verifiee = true WHERE id = 1;
--
-- Retirer une fiche en ligne :
--   UPDATE associations SET statut = 'Brouillon' WHERE id = 'identifiant';
--
-- Annuler un lien :
--   UPDATE fiche_liens SET actif = false WHERE association_id = 'identifiant';
--
-- AVANT LA MISE EN LIGNE PUBLIQUE : ne laisser lire que les fiches validées.
-- (Pas avant : l'application serait vide tant que rien n'est validé.)
--   DROP POLICY IF EXISTS "lecture_publique" ON associations;
--   CREATE POLICY "lecture_publique" ON associations FOR SELECT USING (statut = 'Validée');
