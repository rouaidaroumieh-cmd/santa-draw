/** Sticky site header — keep anchored sections visible below it. */
const HEADER_OFFSET_PX = 88;

/** Scroll to `location.hash` target if present. Returns whether an element was found. */
export function scrollToDocumentHash(behavior: ScrollBehavior = "smooth"): boolean {
  if (typeof window === "undefined") return false;
  const raw = window.location.hash;
  if (!raw || raw.length < 2) return false;
  const id = decodeURIComponent(raw.slice(1));
  const el = document.getElementById(id);
  if (!el) return false;
  const top = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET_PX;
  window.scrollTo({ top: Math.max(0, top), behavior });
  return true;
}