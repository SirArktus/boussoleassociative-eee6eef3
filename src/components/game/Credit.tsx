import logoJcel from "@/assets/logo-jcel.svg?raw";

// En data-URI : le logo reste embarqué dans le widget (un seul fichier JS, Shadow DOM).
const LOGO_SRC = `data:image/svg+xml;utf8,${encodeURIComponent(logoJcel)}`;

// Signature sous chaque page, y compris l'écran de lancement.
export function Credit() {
  return (
    <p className="relative z-10 flex w-full flex-wrap items-center justify-center gap-x-1.5 gap-y-1 px-5 py-3 text-center text-xs text-muted-foreground">
      <span>Quiz conçu et créé par la</span>
      <a
        href="https://jce-nmsl.fr/"
        target="_blank"
        rel="noreferrer"
        aria-label="JCI Nantes Métropole Sud Loire (jce-nmsl.fr)"
        className="inline-flex"
      >
        <img
          src={LOGO_SRC}
          alt="JCI Nantes Métropole Sud Loire"
          className="h-9 w-auto"
          draggable={false}
        />
      </a>
    </p>
  );
}
