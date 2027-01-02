/** Only allow redirects to pages on this site. */
export function safeNext(value: unknown) {
  const s = typeof value === "string" ? value : "";
  return /^\/(?![\/\\])[\w\-./?=&%]*$/.test(s) ? s : "/shop";
}
