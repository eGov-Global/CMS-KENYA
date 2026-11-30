// URL guards for tenant-authored links (MDMS sidebar entries, landing-page
// config). That input is untrusted, so anything that is not an in-app path,
// http(s), tel, mailto or wa collapses to the inert "#".

/** In-app path: a single "/" not followed by another separator. Rejects the
 *  protocol-relative forms ("//host", "/\host") that history.push and the URL
 *  parser resolve to a foreign origin. */
export const isInAppPath = (u: string): boolean => /^\/(?![/\\])/.test(u);

/** Strip the control characters browsers silently drop when parsing a URL, so
 *  a hidden tab cannot smuggle a scheme or separator past the checks below. */
export const normaliseUrl = (url: string): string => url.replace(/[\u0000-\u001f\u007f]/g, "").trim();

/** Allow only in-app ("/path", "#anchor"), http(s), tel and mailto/wa targets.
 *  Anything else (javascript:, data:, protocol-relative "//host") collapses to
 *  the inert "#". */
export function safeHref(url?: string): string {
  if (!url || typeof url !== "string") return "#";
  const u = normaliseUrl(url);
  if (!u) return "#";
  if (u === "#" || u.startsWith("#")) return u;
  // Before the scheme allowlist, so "//" can never fall through as a path.
  if (u.startsWith("/") || u.startsWith("\\")) return isInAppPath(u) ? u : "#";
  if (/^(https?:|tel:|mailto:|wa:)/i.test(u)) return u;
  // wa.me / plain domain without scheme -> treat cautiously as external https
  if (/^wa\.me\//i.test(u) || /^www\./i.test(u)) return "https://" + u;
  return "#";
}
