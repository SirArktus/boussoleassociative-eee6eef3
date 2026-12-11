import logoJcel from "@/assets/logo-jcel.svg?raw";

// En data-URI : le logo reste embarqué dans le widget (un seul fichier JS, Shadow DOM).
const LOGO_SRC = `data:image/svg+xml;utf8,${encodeURIComponent(logoJcel)}`;

// Signature sous chaque page, y compris l'écran de lancement.
export function Credit() {
  return (
    <p className="relative z-10 flex w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 px-5 py-4 text-center text-sm text-muted-foreground">
      <span>Quiz conçu et créé par la</span>
      <img
        src={LOGO_SRC}
        alt="Jeune Chambre Économique"
        className="h-11 w-auto"
        draggable={false}
      />
    </p>
  );
}
