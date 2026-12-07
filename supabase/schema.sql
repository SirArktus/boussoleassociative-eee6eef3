-- La Boussole des Bénévoles — schéma v3
-- Colle ce fichier dans l'éditeur SQL de Supabase (Database > SQL Editor) et
-- exécute-le. Idempotent — tu peux le relancer sans risque, y compris sur la
-- table `associations` déjà existante (import RNA brut, 1204 lignes) : les
-- colonnes ci-dessous s'ajoutent sans toucher à ce qui existe déjà.
--
-- Structure alignée sur le fichier « boussole-assos - Assos.csv » (8 vraies
-- fiches de Rezé déjà rédigées) : une colonne = un champ de la fiche. Qui
-- remplit quoi (code couleur du fichier Excel) est documenté en commentaire,
-- pas codé en base — c'est une convention éditoriale, pas une règle technique.

-- ── Table associations ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.associations (
  id   TEXT PRIMARY KEY,   -- numéro RNA si connu, sinon un identifiant simple (slug)
  name TEXT NOT NULL       -- Nom
);

-- Source RNA (bleu) : copié de l'extraction officielle, sans jugement.
-- `city`, `founded`, `website` existent déjà si la table vient de l'import
-- RNA brut (scripts/import-reze*.mjs) — on les réutilise tels quels.
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS city    TEXT;  -- Commune
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS founded INTEGER; -- Année de création
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS website TEXT;  -- Lien

-- Source Océane (vert) : jugement porté après lecture du site / Facebook de
-- l'asso. Ce sont les tags de matching — une seule valeur chacun (pas de
-- liste), d'après le fichier Assos (ex: Domaine = "Solidarité & social", une
-- seule catégorie par asso, jamais plusieurs).
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS secteur             TEXT; -- zone géographique d'action (ex: "Rezé & sud Loire")
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS domaine             TEXT; -- catégorie d'activité
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS public_beneficiaire TEXT; -- qui l'asso aide (facultatif, juste décoratif pour le matching)
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS frequence           TEXT; -- hebdo | bi-mensuel | mensuel | ponctuel | evenementiel
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS taille_equipe       TEXT; -- en_solo | petite_equipe | equipe_moyenne | grande_equipe
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS role                TEXT; -- terrain | coulisses | les_deux
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS a_distance          BOOLEAN;
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS accueil_debutant    BOOLEAN;

-- Source Asso (corail) : contenu éditorial fourni/validé par l'association
-- elle-même (ou proposé par Océane en attendant, auquel cas `statut` reste
-- "Brouillon"). Rien de tout ça ne sert au calcul du matching, juste à
-- rendre la fiche vivante une fois affichée.
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS ouvert_a      TEXT; -- rôles concrets proposés ("Ouvert à")
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS accroche     TEXT; -- une phrase d'accroche
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS chiffres_cles TEXT; -- "56 bénévoles actifs · depuis 1977"
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS mission      TEXT; -- paragraphe : ce que fait l'asso
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS culture      TEXT; -- ambiance / façon de fonctionner
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS citation     TEXT; -- "Pourquoi les rejoindre" en une phrase
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS valeurs      TEXT; -- "Bienveillance · Respect · Non-jugement"
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS contact_email TEXT; -- déjà public dans l'annuaire officiel = OK
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS contact_phone TEXT;

-- Normalisation des colonnes héritées de l'ancienne base Causa : elle marquait
-- `culture` et `why_join` comme OBLIGATOIRES, alors que dans le modèle v3 tout
-- l'éditorial est facultatif (une fiche "à demander à l'asso" doit pouvoir
-- rester vide). On lève ces contraintes si elles existent. Sans effet si la
-- colonne est déjà nullable ou absente — donc ré-exécutable sans risque.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
             AND table_name='associations' AND column_name='culture') THEN
    ALTER TABLE public.associations ALTER COLUMN culture DROP NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
             AND table_name='associations' AND column_name='why_join') THEN
    ALTER TABLE public.associations ALTER COLUMN why_join DROP NOT NULL;
  END IF;
END $$;

-- Suivi de validation — reprend le vocabulaire déjà utilisé dans le fichier
-- Excel (colonnes "Statut" / "Date validation"), pas un nouveau concept.
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS statut TEXT NOT NULL DEFAULT 'Brouillon';
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS date_validation TIMESTAMPTZ;

-- `is_matchable` est CALCULÉE à partir de `statut` (colonne générée) — pas de
-- risque d'oublier de la mettre à jour, Postgres s'en charge tout seul.
-- Tant qu'une fiche n'est pas "Validée", elle n'apparaît jamais dans le deck
-- de matching : ça évite que le bruit d'un import RNA brut (1204 lignes pour
-- Rezé seul, contre 138 retenues à la main) pollue ce que les gens swipent.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'associations' AND column_name = 'is_matchable'
  ) THEN
    ALTER TABLE public.associations
      ADD COLUMN is_matchable BOOLEAN GENERATED ALWAYS AS (statut = 'Validée') STORED;
  END IF;
END $$;

-- Par fiche, pas une liste en dur quelque part — vaut pour les services
-- municipaux de n'importe quelle commune, pas seulement les 7 de Rezé.
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS excluded_from_matching BOOLEAN NOT NULL DEFAULT false;

-- ── Garde-fous de cohérence (listes validées, fichier "Listes" de l'Excel) ──
-- Valeurs figées pour les tags de matching — une saisie hors-liste est
-- rejetée à l'écriture plutôt que découverte plus tard dans le deck.
-- NB "Secteur" (zone géographique) : "Nantes métropole" et "Rezé & sud Loire"
-- se chevauchent administrativement (Rezé fait partie de Nantes Métropole) —
-- à clarifier dans le Lisez-moi avant que d'autres personnes que Océane
-- remplissent des fiches, sinon la zone sera taguée au hasard selon qui la
-- remplit.
ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_secteur_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_secteur_check
  CHECK (secteur IS NULL OR secteur IN (
    'Nantes métropole', 'Rezé & sud Loire', 'Vignoble', 'Estuaire / Saint-Nazaire', 'Autre (44)'
  ));

ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_domaine_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_domaine_check
  CHECK (domaine IS NULL OR domaine IN (
    'Solidarité & social', 'Santé & bien-être', 'Environnement & animaux',
    'Éducation & formation', 'Culture, sport & loisirs', 'Citoyenneté & droits'
  ));

ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_public_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_public_check
  CHECK (public_beneficiaire IS NULL OR public_beneficiaire IN (
    'Enfants & jeunes', 'Personnes âgées', 'Précarité & exclusion',
    'Personnes en situation de handicap', 'Tout public', 'Autre'
  ));

ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_frequence_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_frequence_check
  CHECK (frequence IS NULL OR frequence IN ('hebdo', 'bi-mensuel', 'mensuel', 'ponctuel', 'evenementiel'));

ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_taille_equipe_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_taille_equipe_check
  CHECK (taille_equipe IS NULL OR taille_equipe IN ('en_solo', 'petite_equipe', 'equipe_moyenne', 'grande_equipe'));

ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_role_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_role_check
  CHECK (role IS NULL OR role IN ('terrain', 'coulisses', 'les_deux'));

ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_statut_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_statut_check
  CHECK (statut IN ('Brouillon', 'Validée'));

-- Règle du Lisez-moi appliquée pour de vrai : "Tags de matching obligatoires
-- sur CHAQUE ligne (sans eux, l'asso ne matche pas)" — Secteur, Domaine,
-- Fréquence, Taille d'équipe, Rôle, À distance, Accueil débutant. "Public"
-- reste facultatif (décoratif). Impossible de passer en "Validée" tant que
-- les tags obligatoires ne sont pas tous remplis — ça protège contre une
-- fiche à moitié remplie qui se retrouverait quand même dans le deck.
ALTER TABLE public.associations DROP CONSTRAINT IF EXISTS associations_validee_complete_check;
ALTER TABLE public.associations ADD CONSTRAINT associations_validee_complete_check
  CHECK (
    statut <> 'Validée' OR (
      secteur IS NOT NULL AND domaine IS NOT NULL AND frequence IS NOT NULL AND
      taille_equipe IS NOT NULL AND role IS NOT NULL AND
      a_distance IS NOT NULL AND accueil_debutant IS NOT NULL
    )
  );

-- Brouillon d'auto-édition (QR + recherche par nom, sans authentification
-- nominative) : jamais appliqué en direct, en attente de relecture.
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS pending_patch        JSONB;
ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS pending_submitted_at TIMESTAMPTZ;

ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE public.associations ENABLE ROW LEVEL SECURITY;

-- Lecture publique (données associatives = registre public), écriture
-- interdite à tout le monde sauf via les fonctions RPC ci-dessous ou la clé
-- service_role (scripts d'import).
DROP POLICY IF EXISTS "lecture_publique" ON public.associations;
CREATE POLICY "lecture_publique" ON public.associations
  FOR SELECT USING (true);

-- ── Stats anonymes : compteurs indépendants, jamais une ligne par parcours ──
CREATE TABLE IF NOT EXISTS public.quiz_stats (
  event      TEXT PRIMARY KEY,   -- 'start' | 'q1' | 'q2' | ... | 'completed'
  count      BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.quiz_stats ENABLE ROW LEVEL SECURITY;
-- Aucune policy = aucun accès direct. Les écritures passent par increment_quiz_stat.

CREATE TABLE IF NOT EXISTS public.association_stats (
  association_id TEXT PRIMARY KEY REFERENCES public.associations(id) ON DELETE CASCADE,
  likes          BIGINT NOT NULL DEFAULT 0,
  contact_clicks BIGINT NOT NULL DEFAULT 0
);
ALTER TABLE public.association_stats ENABLE ROW LEVEL SECURITY;
-- Même principe : pas de policy, lecture interne uniquement.

-- ── Fonctions RPC : seule porte d'écriture ouverte à la clé anon ────────────
-- Chacune est SECURITY DEFINER (s'exécute avec les droits du propriétaire,
-- pas de l'appelant anon) et ne touche qu'à ce qu'elle doit toucher — c'est
-- ce qui remplace un vrai système d'auth pour le pilote.

-- Soumission d'une fiche via "trouve ton asso" (QR + recherche par nom). Ne
-- modifie JAMAIS les colonnes publiées : le patch attend une relecture
-- humaine, parce qu'un QR partagé ne peut pas authentifier qui édite.
CREATE OR REPLACE FUNCTION public.submit_fiche_patch(p_id TEXT, p_patch JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.associations
  SET pending_patch = p_patch, pending_submitted_at = now()
  WHERE id = p_id;
  RETURN FOUND;
END;
$$;
-- Ancien parcours, remplacé par liens_personnels.sql : fermé au public.
REVOKE EXECUTE ON FUNCTION public.submit_fiche_patch(TEXT, JSONB) FROM PUBLIC, anon, authenticated;

-- Applique le patch en attente, passe le statut à "Validée" (= l'asso a
-- relu et autorisé la publication) et vide le brouillon. Pas accordée à
-- `anon` : appelée via la clé service_role (ou un futur écran admin).
CREATE OR REPLACE FUNCTION public.approve_fiche_patch(p_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_patch JSONB;
BEGIN
  SELECT pending_patch INTO v_patch FROM public.associations WHERE id = p_id;
  IF v_patch IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.associations SET
    secteur             = COALESCE(v_patch->>'secteur', secteur),
    domaine              = COALESCE(v_patch->>'domaine', domaine),
    public_beneficiaire  = COALESCE(v_patch->>'public_beneficiaire', public_beneficiaire),
    frequence            = COALESCE(v_patch->>'frequence', frequence),
    taille_equipe        = COALESCE(v_patch->>'taille_equipe', taille_equipe),
    role                 = COALESCE(v_patch->>'role', role),
    a_distance           = COALESCE((v_patch->>'a_distance')::boolean, a_distance),
    accueil_debutant     = COALESCE((v_patch->>'accueil_debutant')::boolean, accueil_debutant),
    ouvert_a             = COALESCE(v_patch->>'ouvert_a', ouvert_a),
    accroche             = COALESCE(v_patch->>'accroche', accroche),
    chiffres_cles        = COALESCE(v_patch->>'chiffres_cles', chiffres_cles),
    mission              = COALESCE(v_patch->>'mission', mission),
    culture              = COALESCE(v_patch->>'culture', culture),
    citation             = COALESCE(v_patch->>'citation', citation),
    valeurs              = COALESCE(v_patch->>'valeurs', valeurs),
    website              = COALESCE(v_patch->>'website', website),
    contact_email        = COALESCE(v_patch->>'contact_email', contact_email),
    contact_phone        = COALESCE(v_patch->>'contact_phone', contact_phone),
    statut               = 'Validée',
    date_validation      = now(),
    pending_patch        = NULL,
    pending_submitted_at = NULL
  WHERE id = p_id;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_quiz_stat(p_event TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.quiz_stats (event, count) VALUES (p_event, 1)
  ON CONFLICT (event) DO UPDATE SET count = quiz_stats.count + 1, updated_at = now();
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_quiz_stat(TEXT) TO anon;

CREATE OR REPLACE FUNCTION public.increment_like(p_association_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.association_stats (association_id, likes) VALUES (p_association_id, 1)
  ON CONFLICT (association_id) DO UPDATE SET likes = association_stats.likes + 1;
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_like(TEXT) TO anon;

CREATE OR REPLACE FUNCTION public.increment_contact_click(p_association_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.association_stats (association_id, contact_clicks) VALUES (p_association_id, 1)
  ON CONFLICT (association_id) DO UPDATE SET contact_clicks = association_stats.contact_clicks + 1;
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_contact_click(TEXT) TO anon;
