-- Trois mots-clés par fiche. À exécuter APRÈS liens_personnels.sql. Ré-exécutable :
-- les mots-clés déjà présents (corrigés par une asso) ne sont pas écrasés.

ALTER TABLE public.associations ADD COLUMN IF NOT EXISTS mots_cles TEXT;

UPDATE public.associations AS a SET mots_cles = v.mots
FROM (VALUES
  ('100-pour-un-nantes-agglo', 'Hébergement solidaire, Familles sans abri, Bricolage'),
  ('acces', 'Écriture biographique, Ateliers en groupe, Histoires de vie'),
  ('accompagnement-scolaire-a-reze-ascor', 'Soutien scolaire, Collégiens et lycéens, Maths / français / langues'),
  ('airmuco-reze', 'Mucoviscidose, Collecte de fonds, Stands et ventes'),
  ('amap-les-fanes-de-ragon', 'Légumes locaux, Producteurs du coin, Distribution le mercredi'),
  ('amap-reze-saint-paul', 'Légumes et pain, Circuit court, Agriculture paysanne'),
  ('amicale-laique-pont-rousseau-aepr', 'Sport et arts, Quartier Pont-Rousseau, Buvette et événements'),
  ('asbr-cross-athletisme', 'Course à pied, Athlétisme, Challenges de Rezé'),
  ('asso-services-reze', 'Maintien à domicile, Visites aux personnes isolées, Animations du mardi'),
  ('association-alya-emma', 'Infertilité, Information, Soutien'),
  ('association-d-informatique-et-de-robotique-rezeenn', 'Robotique, Programmation, Impression 3D'),
  ('association-laique-ouche-dinier-alod', 'Fêtes de quartier, Éducation populaire, Sport et loisirs'),
  ('association-pour-le-don-du-sang-benevole-a-reze', 'Don du sang, Accueil des donneurs, Lotos et gala'),
  ('atlantique-reze-handball-arhb', 'Handball, Arbitrage, Du baby hand aux seniors'),
  ('basket-club-reze', 'Basket, Des U11 aux seniors, Encadrement'),
  ('benenova-nantes', 'Missions ponctuelles, De 1 à 5 heures, Sans expérience'),
  ('centre-nautique-sevre-et-loire-cnsl', 'Voile-aviron, Restauration de bateaux, Régates de Trentemoult'),
  ('cepal-reze-centre', 'Théâtre, Tennis de table, Accompagnement scolaire'),
  ('collectif-des-citoyens-exposes-au-trafic-aerien-co', 'Nuisances aériennes, Lac de Grand-Lieu, Défense des riverains'),
  ('compagnie-pour-les-arts-visuels-illimites-a-reze-c', 'Arts visuels, Le Trois8, Création et diffusion'),
  ('csc-chateau', 'Quartier du Château, Ateliers de français, Aide numérique'),
  ('csc-jaunais-blordiere', 'Ateliers de français, Atelier vélo, Accueil numérique'),
  ('csc-loire-et-seil', 'Soutien aux parents, Ateliers de français, Animations seniors'),
  ('csc-ragon', 'Quartier de Ragon, Aide aux collégiens, Temps forts'),
  ('decoll-ton-job', 'Emploi local, Aide au CV, Simulations d''entretien'),
  ('edit-de-nantes-habitat-jeunes', 'Logement des jeunes, 16 à 30 ans, Transmettre un savoir'),
  ('football-club-reze-fc-reze', 'Football, Des U6 aux seniors, Buvette et événements'),
  ('france-avc-44', 'AVC, Groupes de parole, Prévention'),
  ('france-benevolat-44', 'Orientation de bénévoles, Accueil, Lien avec les assos'),
  ('gem-le-remue-meninges', 'Traumatisme crânien, Entraide, Sorties et ateliers'),
  ('grandir-d-un-monde-a-l-autre', 'Handicap et différences, Édition de livres, Sensibilisation'),
  ('jeune-chambre-economique', 'Projets citoyens, Formations, Jeunes engagés'),
  ('l-alter-boutik', 'Boutique de dons, Tri d''objets, Quartier de Ragon'),
  ('l-amarrez', 'Territoire zéro chômeur, Chantiers participatifs, Accès aux droits'),
  ('la-comedie-mi-sevre-mi-raisin', 'Théâtre amateur, Décors et costumes, Son et lumière'),
  ('la-fleche-ragonnaise', 'Tir à l''arc, Loisir et compétition, Dès 13 ans'),
  ('la-maison', 'Accueil de jour, Grande précarité, Petit déjeuner'),
  ('le-champ-des-possibles', 'Potager collectif, Poules et ruches, Compost'),
  ('le-lemurien', 'Madagascar, Solidarité internationale, Culture malgache'),
  ('les-amis-d-abu-dis-solidarite-palestine', 'Jumelage avec Abu Dis, Événements culturels, Vente solidaire'),
  ('les-amis-de-diawar', 'Sénégal, Concerts solidaires, Projets avec les habitants'),
  ('petits-freres-des-pauvres-nantes', 'Visites aux aînés, Écoute téléphonique, Sorties'),
  ('les-roussipotes', 'Café associatif, Programmation artistique, Permanences au bar'),
  ('ludotheque-la-malle-a-jouer', 'Jeux de société, Prêt de jeux, Familles'),
  ('miss-recup-recycle', 'Friperie, Couture et upcycling, Tri de vêtements'),
  ('nantes-port-accueil', 'Marins en escale, Visites à bord, Conduite de minibus'),
  ('new-s-fanfare', 'Fanfare, Carnavals et fêtes, Cours de musique'),
  ('oser-foret-vivante', 'Insertion par l''emploi, Recyclerie, Menuiserie et jardin'),
  ('passerelles-et-competences', 'Bénévolat de compétences, Missions ponctuelles, À distance possible'),
  ('protection-civile-44', 'Secourisme, Maraudes, Postes de secours'),
  ('rez-in-roc', 'Escalade, En salle et en falaise, Encadrement'),
  ('reze-histoire', 'Patrimoine de Rezé, Recherche historique, Visites guidées'),
  ('reze-seniors', 'Plus de 60 ans, Sorties et ateliers, Covoiturage'),
  ('reze-tennis-de-table', 'Tennis de table, Tournois et stages, Jeunes et adultes'),
  ('reze-xiii', 'Rugby à XIII, Dès 4 ans, Stade de la Robinière'),
  ('roller-sport-reze', 'Roller, Dès 3 ans, Courses'),
  ('scouts-et-guides-de-france', 'Scoutisme, Camps et plein air, Encadrement de jeunes'),
  ('secours-populaire-reze', 'Aide alimentaire, Accès à la culture, Solidarité internationale'),
  ('services-regionaux-itinerants-sri', 'Familles du voyage, Lecture et écriture, Accès aux droits'),
  ('sos-amitie', 'Écoute par téléphone, Anonymat, Solitude'),
  ('theatre-des-roussipontains', 'Revue annuelle, Chant / danse / sketches, Décors et couture'),
  ('union-cycliste-pedale-rezeenne-ucpr', 'Cyclisme sur route, VTT, Signaleurs de course'),
  ('union-nationale-de-familles-et-amis-de-personnes-m', 'Troubles psychiques, Soutien aux proches, Groupes de parole'),
  ('vie-libre', 'Addictions, Soutien aux proches, Prévention'),
  ('voir-avec-les-mains', 'Handicap visuel, Sport adapté, Interventions à l''école'),
  ('asso-test', 'Mot-clé 1, Mot-clé 2, Mot-clé 3')
) AS v(id, mots)
WHERE a.id = v.id AND a.mots_cles IS NULL;

-- Les assos peuvent corriger leurs mots-clés depuis leur lien personnel.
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
                  'culture','citation','valeurs','website','contact_email','contact_phone','mots_cles')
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
    mots_cles = v_new.mots_cles,
    statut = 'Validée', date_validation = now()
  WHERE id = v_avant.id;

  INSERT INTO public.fiche_publications (association_id, association_nom, avant, modifications)
  VALUES (v_avant.id, v_avant.name, to_jsonb(v_avant), p_fiche);

  RETURN true;
END;
$$;
GRANT EXECUTE ON FUNCTION public.publier_ma_fiche(TEXT, JSONB) TO anon;

-- Contrôle : nombre de fiches avec mots-clés (attendu : 66).
SELECT count(*) FROM public.associations WHERE mots_cles IS NOT NULL;
