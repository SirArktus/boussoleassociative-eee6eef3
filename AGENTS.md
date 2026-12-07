<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Base de données et fiches (Supabase)

- Scripts SQL dans `supabase/` (ordre : `schema.sql`, `seed_reze_pilote.sql`,
  `seed_forum_reze.sql`, `seed_fiches_enrichies.sql`, `liens_personnels.sql`, `historique.sql`, `mots_cles.sql`, `maj_fiche.sql`, `logo.sql`).
- `/ma-fiche#cle=…` : chaque association lit et publie SA fiche seulement, via les fonctions
  `lire_ma_fiche` / `publier_ma_fiche`. Chaque publication est gardée dans `fiche_publications`.
- Variables : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (voir `.env.example`). La clé
  `service_role` ne doit jamais entrer dans le dépôt ni dans le navigateur.
- RLS obligatoire sur toute table ; aucune écriture directe avec la clé publique.
