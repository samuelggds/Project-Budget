export const recoveryPath = "/admin/redefinir-senha";
export const recoveryUrl = "https://mgrefrigeracoes.com.br" + recoveryPath;

// Inspect the callback before supabase-js processes and removes the fragment.
// The default email template may redirect to the site's root instead of the requested path.
export function recoveryMode(url: URL) {
  const hash = new URLSearchParams(url.hash.slice(1));
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const dedicated = path === recoveryPath;
  if (!dedicated && path !== "/" && path !== "/admin") return null;

  const failed = [hash, url.searchParams].some((params) =>
    params.has("error") || params.has("error_description") || params.has("error_code")
  );
  if (failed) return "invalid";
  if (hash.get("type") === "recovery") {
    return hash.get("access_token") && hash.get("refresh_token") ? "callback" : "invalid";
  }
  if (!dedicated) return null;
  if (url.searchParams.has("code") || hash.has("access_token")) return "invalid";
  return "request";
}
