/** Links that may open: web pages and e-mail. Anything else (javascript:, data:, relative paths) stays plain text. */
const SAFE_LINK = /^(https?:|mailto:)/i;

const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/** True for an `http:`, `https:` or `mailto:` URL that `new URL` can parse. */
export const isSafeBannerLink = (href: string | undefined): href is string => {
  const value = href?.trim();
  if (!value || !SAFE_LINK.test(value)) return false;
  try {
    return SAFE_PROTOCOLS.has(new URL(value).protocol);
  } catch {
    return false;
  }
};
