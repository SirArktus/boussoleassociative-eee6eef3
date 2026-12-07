// Appels directs à l'API Supabase : évite d'embarquer la bibliothèque dans le widget.
const url = import.meta.env.VITE_SUPABASE_URL ?? "";
const key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export const hasRest = Boolean(url && key);

export function rest(path: string, body?: unknown) {
  return fetch(`${url}/rest/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    keepalive: Boolean(body),
  });
}
