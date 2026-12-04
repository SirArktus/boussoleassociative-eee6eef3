// Share via the native share sheet when available, otherwise open WhatsApp.
// Returns what happened so the caller can show a small inline message
// (no global toaster: it would render outside the widget's Shadow DOM).
export type ShareOutcome = "shared" | "whatsapp";

export async function shareText(title: string, text: string): Promise<ShareOutcome> {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch {
      // user cancelled or share failed — fall back below
    }
  }
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer");
  return "whatsapp";
}

export function pageUrl(): string {
  return typeof window !== "undefined" ? window.location.href.split("#")[0] : "";
}
