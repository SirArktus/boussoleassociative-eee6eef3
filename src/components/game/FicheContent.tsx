import { Mail, Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFiche, useLogo, type Fiche } from "@/lib/fiches";

/** Logo de l'association s'il existe, sinon l'icône de sa catégorie. */
export function AssoIcon({ name, emoji }: { name: string; emoji: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true);
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const logo = useLogo(name, visible);
  return (
    <span ref={ref} className="block">
      {logo ? (
        <img src={logo} alt="" className="h-[1.5em] w-[1.5em] rounded-2xl bg-white object-contain p-1" />
      ) : (
        emoji
      )}
    </span>
  );
}

export function CardLine({ name }: { name: string }) {
  const fiche = useFiche(name);
  if (!fiche?.accroche) return null;
  return <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{fiche.accroche}</p>;
}

export function FicheContent({ fiche }: { fiche: Fiche }) {
  const sections = [
    ["Leur mission", fiche.mission],
    ["Comme bénévole, tu peux", fiche.ouvert_a],
    ["Âge des bénévoles", fiche.age_benevoles],
    ["En chiffres", fiche.chiffres_cles],
    ["Leurs valeurs", fiche.valeurs],
  ].filter((s): s is [string, string] => Boolean(s[1]));

  return (
    <div className="space-y-6">
      {fiche.statut !== "Validée" && (
        <p className="inline-block rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          Fiche pas encore validée par l'association
        </p>
      )}
      {fiche.citation && (
        <p className="rounded-2xl bg-gradient-sunset-soft border border-border/40 p-5 text-lg">
          « {fiche.citation} »
        </p>
      )}
      {sections.map(([title, text]) => (
        <section key={title}>
          <h3 className="font-display text-xl font-bold mb-2">{title}</h3>
          <p className="text-muted-foreground leading-relaxed first-letter:uppercase">{text}</p>
        </section>
      ))}
      {(fiche.contact_email || fiche.contact_phone) && (
        <section>
          <h3 className="font-display text-xl font-bold mb-2">Les contacter</h3>
          <div className="flex flex-wrap gap-2 text-sm font-medium">
            {fiche.contact_email && (
              <a
                href={`mailto:${fiche.contact_email}`}
                className="inline-flex items-center gap-2 rounded-xl bg-card border border-border px-4 py-2"
              >
                <Mail className="h-4 w-4" />
                {fiche.contact_email}
              </a>
            )}
            {fiche.contact_phone && (
              <a
                href={`tel:${fiche.contact_phone.replace(/\s/g, "")}`}
                className="inline-flex items-center gap-2 rounded-xl bg-card border border-border px-4 py-2"
              >
                <Phone className="h-4 w-4" />
                {fiche.contact_phone}
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
