import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import "@/main-fonts";
import { ImagePlus } from "lucide-react";
import { supabase, hasSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/ma-fiche")({
  head: () => ({
    meta: [
      { title: "Ma fiche — La Boussole des Bénévoles" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MaFichePage,
});

type Field = {
  key: string;
  label: string;
  type?: "long" | "bool" | "select";
  options?: [string, string][];
  required?: boolean;
  hint?: string;
  placeholder?: string;
};

const same = (values: string[]): [string, string][] => values.map((v) => [v, v]);

const FIELDS: Field[] = [
  { key: "accroche", label: "Accroche (une phrase)" },
  { key: "mots_cles", label: "Vos 3 mots-clés (séparés par des virgules)" },
  { key: "mission", label: "Ce que vous faites", type: "long" },
  { key: "citation", label: "Pourquoi vous rejoindre" },
  { key: "ouvert_a", label: "Ce que les bénévoles peuvent faire", type: "long" },
  { key: "valeurs", label: "Valeurs" },
  {
    key: "chiffres_cles",
    label: "Chiffres clés",
    type: "long",
    hint: "Quelques chiffres concrets. Exemples : 500 personnes accompagnées, 10 équipes jeunes, 3 maraudes par semaine.",
    placeholder: "500 personnes accompagnées · 10 équipes jeunes · 3 maraudes par semaine",
  },
  {
    key: "domaine",
    label: "Domaine",
    type: "select",
    required: true,
    options: same(["Solidarité & social", "Santé & bien-être", "Environnement & animaux", "Éducation & formation", "Culture, sport & loisirs", "Citoyenneté & droits"]),
  },
  {
    key: "age_benevoles",
    label: "Âge moyen des bénévoles (facultatif)",
    type: "select",
    options: same(["Plutôt moins de 30 ans", "Plutôt entre 30 et 50 ans", "Plutôt plus de 50 ans", "Tous les âges mélangés"]),
  },
  {
    key: "public_beneficiaire",
    label: "Public aidé ou accueilli",
    type: "select",
    options: same(["Enfants & jeunes", "Personnes âgées", "Précarité & exclusion", "Personnes en situation de handicap", "Tout public", "Autre"]),
  },
  {
    key: "secteur",
    label: "Zone d'action",
    type: "select",
    required: true,
    options: same(["Rezé & sud Loire", "Nantes métropole", "Vignoble", "Estuaire / Saint-Nazaire", "Autre (44)"]),
  },
  {
    key: "frequence",
    label: "Rythme du bénévolat",
    type: "select",
    required: true,
    options: [["hebdo", "Chaque semaine"], ["bi-mensuel", "Deux fois par mois"], ["mensuel", "Une fois par mois"], ["ponctuel", "De temps en temps"], ["evenementiel", "Lors d'événements"]],
  },
  {
    key: "taille_equipe",
    label: "Taille de l'équipe",
    type: "select",
    required: true,
    options: [["en_solo", "En solo"], ["petite_equipe", "Petite équipe"], ["equipe_moyenne", "Équipe moyenne"], ["grande_equipe", "Grande équipe"]],
  },
  {
    key: "role",
    label: "Type de mission",
    type: "select",
    required: true,
    options: [["terrain", "Sur le terrain"], ["coulisses", "En coulisses"], ["les_deux", "Les deux"]],
  },
  { key: "accueil_debutant", label: "Accueillez-vous les débutants ?", type: "bool", required: true },
  { key: "contact_email", label: "Email de contact (affiché au public)" },
  { key: "contact_phone", label: "Téléphone de contact (affiché au public)" },
  { key: "website", label: "Site internet" },
];

type Values = Record<string, string>;

function display(field: Field, value: string) {
  if (field.type === "bool") return value === "true" ? "Oui" : "Non";
  return field.options?.find(([v]) => v === value)?.[1] ?? value;
}

/** Recadre au format horizontal (2 sur 1) et allège la photo avant l'envoi. */
async function preparePhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const width = Math.min(image.width, image.height * 2);
  const height = width / 2;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 600;
  canvas
    .getContext("2d")!
    .drawImage(image, (image.width - width) / 2, (image.height - height) / 2, width, height, 0, 0, 1200, 600);
  return canvas.toDataURL("image/jpeg", 0.75);
}

/** Logo entier (sans recadrage), réduit, transparence conservée. */
async function prepareLogo(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 144 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

const BUTTON = "w-full rounded-full py-4 px-6 font-semibold transition-colors disabled:opacity-50";
const PRIMARY = `${BUTTON} bg-primary text-primary-foreground hover:opacity-90`;
const SECONDARY = `${BUTTON} border border-border bg-card text-foreground hover:bg-muted`;

function MaFichePage() {
  const [state, setState] = useState<"loading" | "invalid" | "view" | "edit" | "done">("loading");
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [values, setValues] = useState<Values>({});
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [savedPhoto, setSavedPhoto] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [savedLogo, setSavedLogo] = useState<string | null>(null);

  useEffect(() => {
    // La clé est après le « # » : le navigateur ne l'envoie à aucun serveur.
    const cle = new URLSearchParams(window.location.hash.slice(1)).get("cle") ?? "";
    setKey(cle);
    if (!cle || !hasSupabase) {
      setState("invalid");
      return;
    }
    supabase.rpc("lire_ma_fiche", { p_cle: cle }).then(({ data, error }) => {
      if (error || !data) {
        setState("invalid");
        return;
      }
      setName(data.name);
      supabase
        .from("fiche_logos")
        .select("logo")
        .eq("association_id", data.id)
        .maybeSingle()
        .then(({ data: row }) => {
          setLogo(row?.logo ?? null);
          setSavedLogo(row?.logo ?? null);
        });
      supabase
        .from("fiche_photos")
        .select("photo")
        .eq("association_id", data.id)
        .maybeSingle()
        .then(({ data: row }) => {
          setPhoto(row?.photo ?? null);
          setSavedPhoto(row?.photo ?? null);
        });
      setValues(Object.fromEntries(FIELDS.map((f) => [f.key, data[f.key] == null ? "" : String(data[f.key])])));
      setState("view");
    });
  }, []);

  const missing = FIELDS.filter((f) => f.required && !values[f.key]);

  async function publish() {
    setSending(true);
    setError("");
    const { data, error } = await supabase.rpc("publier_ma_fiche", { p_cle: key, p_fiche: values });
    if (error || !data) {
      setSending(false);
      setError("La publication n'a pas fonctionné. Réessayez dans un instant.");
      return;
    }
    if (photo !== savedPhoto) {
      const sent = await supabase.rpc("publier_ma_photo", { p_cle: key, p_photo: photo });
      if (sent.error || !sent.data) {
        setSending(false);
        setError("Le texte est publié, mais pas la photo. Réessayez dans un instant.");
        return;
      }
      setSavedPhoto(photo);
    }
    if (logo !== savedLogo) {
      const sent = await supabase.rpc("publier_mon_logo", { p_cle: key, p_logo: logo });
      if (sent.error || !sent.data) {
        setSending(false);
        setError("Le texte est publié, mais pas le logo. Réessayez dans un instant.");
        return;
      }
      setSavedLogo(logo);
    }
    setSending(false);
    setState("done");
    window.scrollTo(0, 0);
  }

  const set = (k: string, v: string) => setValues((current) => ({ ...current, [k]: v }));

  return (
    <main className="min-h-screen py-10 px-5">
      <div className="w-full max-w-xl mx-auto">
        {state === "loading" && <p className="text-center text-muted-foreground">Chargement…</p>}

        {state === "invalid" && (
          <Card>
            <h1 className="font-display text-2xl mb-2">Ce lien ne fonctionne pas</h1>
            <p className="text-muted-foreground">
              Vérifiez que vous avez ouvert le lien complet reçu par email, ou répondez à ce
              message pour en demander un nouveau.
            </p>
          </Card>
        )}

        {state === "done" && (
          <Card>
            <h1 className="font-display text-2xl mb-2">Merci, votre fiche est publiée</h1>
            <p className="text-muted-foreground">
              Une personne de l'équipe la relira. Vous pouvez la modifier à tout moment avec le
              même lien.
            </p>
          </Card>
        )}

        {(state === "view" || state === "edit") && (
          <>
            <p className="text-sm text-muted-foreground text-center">Vous modifiez la fiche de</p>
            <h1 className="font-display text-3xl text-center mb-6">{name}</h1>
          </>
        )}

        {state === "view" && (
          <>
            <Card>
              {photo && <img src={photo} alt="" className="mb-5 w-full rounded-2xl" />}
              {logo && (
                <img src={logo} alt="Logo" className="mb-5 h-20 w-20 rounded-2xl border border-border bg-white object-contain p-1" />
              )}
              <dl className="space-y-4">
                {FIELDS.filter((f) => values[f.key]).map((f) => (
                  <div key={f.key}>
                    <dt className="text-xs uppercase tracking-widest text-muted-foreground">{f.label}</dt>
                    <dd className="mt-1 whitespace-pre-line">{display(f, values[f.key])}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            {missing.length > 0 ? (
              <p className="mt-5 text-sm text-destructive">
                Il manque : {missing.map((f) => f.label).join(", ")}.
              </p>
            ) : (
              <label className="mt-5 flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-1" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                Je représente « {name} » et j'autorise la publication de cette fiche.
              </label>
            )}

            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

            <div className="mt-5 space-y-3">
              {missing.length === 0 && (
                <button className={PRIMARY} disabled={!confirmed || sending} onClick={publish}>
                  {sending ? "Publication…" : "Tout est bon, je publie"}
                </button>
              )}
              <button className={missing.length ? PRIMARY : SECONDARY} onClick={() => setState("edit")}>
                {missing.length ? "Compléter la fiche" : "Je corrige"}
              </button>
            </div>
          </>
        )}

        {state === "edit" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmed(false);
              setState("view");
              window.scrollTo(0, 0);
            }}
          >
            <Card>
              <div className="space-y-4">
                <ImagePicker
                  title="Logo (facultatif)"
                  help="Il remplacera l'icône de votre association."
                  noun="le logo"
                  value={logo}
                  onChange={setLogo}
                  prepare={prepareLogo}
                  previewClass="h-24 w-24 rounded-2xl border border-border bg-white object-contain p-1"
                />
                <ImagePicker
                  title="Photo horizontale (facultatif)"
                  help="Elle s'affiche en haut de votre fiche. Des personnes peuvent apparaître seulement si elles sont d'accord (pour les enfants, il faut l'accord des parents)."
                  noun="la photo"
                  value={photo}
                  onChange={setPhoto}
                  prepare={preparePhoto}
                  previewClass="w-full rounded-2xl"
                />
                {FIELDS.map((f) => (
                  <label key={f.key} className="block">
                    <span className="block text-sm font-medium mb-1.5">
                      {f.label}
                      {f.required && " *"}
                    </span>
                    {f.hint && <span className="mb-1.5 block text-sm text-muted-foreground">{f.hint}</span>}
                    {f.type === "select" || f.type === "bool" ? (
                      <select className="field" required={f.required} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)}>
                        <option value="">Choisir…</option>
                        {(f.options ?? [["true", "Oui"], ["false", "Non"]]).map(([v, label]) => (
                          <option key={v} value={v}>{label}</option>
                        ))}
                      </select>
                    ) : f.type === "long" ? (
                      <textarea className="field" rows={4} maxLength={1500} placeholder={f.placeholder} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                    ) : (
                      <input className="field" maxLength={300} type={f.key === "contact_email" ? "email" : "text"} value={values[f.key]} onChange={(e) => set(f.key, e.target.value)} />
                    )}
                  </label>
                ))}
              </div>
            </Card>
            <p className="mt-3 text-sm text-muted-foreground">* à remplir obligatoirement</p>
            <button type="submit" className={`${PRIMARY} mt-4`}>
              Voir ma fiche avant de publier
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

function ImagePicker({
  title,
  help,
  noun,
  value,
  onChange,
  prepare,
  previewClass,
}: {
  title: string;
  help: string;
  noun: string;
  value: string | null;
  onChange: (v: string | null) => void;
  prepare: (file: File) => Promise<string>;
  previewClass: string;
}) {
  const [status, setStatus] = useState<"idle" | "busy" | "ready" | "failed">("idle");

  return (
    <div>
      <span className="block text-sm font-medium mb-1.5">{title}</span>
      <p className="mb-2 text-sm text-muted-foreground">{help}</p>
      {value && <img src={value} alt="" className={`mb-3 ${previewClass}`} />}
      {/* Le champ fichier est masqué (mais accessible au clavier) : toute la zone est le bouton. */}
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/50 bg-primary/5 px-4 py-5 text-center font-semibold text-primary transition hover:bg-primary/10 active:scale-[0.98] focus-within:ring-2 focus-within:ring-primary">
        <ImagePlus className="h-5 w-5" aria-hidden />
        {status === "busy" ? "Chargement…" : value ? `Changer ${noun}` : `Choisir ${noun}`}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setStatus("busy");
            try {
              onChange(await prepare(file));
              setStatus("ready");
            } catch {
              setStatus("failed");
            }
          }}
        />
      </label>
      <div role="status" className="mt-2 text-sm">
        {status === "ready" && value && (
          <p className="text-primary">✓ Image ajoutée. Elle sera envoyée quand vous publierez.</p>
        )}
        {status === "failed" && (
          <p className="text-destructive">Cette image n'a pas pu être lue. Essayez un fichier JPG ou PNG.</p>
        )}
      </div>
      {value && (
        <button
          type="button"
          className="mt-1 text-sm underline"
          onClick={() => {
            onChange(null);
            setStatus("idle");
          }}
        >
          Retirer {noun}
        </button>
      )}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl bg-card border border-border/60 shadow-[var(--shadow-soft)] p-6 sm:p-8">
      {children}
    </div>
  );
}
