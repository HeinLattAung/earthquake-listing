export type EarlyTouch = { event: Event; target: HTMLElement; value: string };

declare global {
  interface Window {
    /** Null once React has heard of them. */
    earlyTouches?: EarlyTouch[] | null;
  }
}

/**
 * Runs before anything on the page can be touched, so it is small and stands in the page itself.
 * - It keeps what is touched until our scripts have loaded. `EarlyTouches` then does it.
 * - It remembers the country and the language of a link with `data-site`, also later. That cannot wait, because the
 *   link leaves the page. It is a cookie, because the server has to know it before it sends a page.
 */
export const earlyScript = (cookie: string) => `(() => {
  const early = (window.earlyTouches = []);
  const keep = (event, target) =>
    window.earlyTouches && target && early.push({ event, target, value: target.value });
  for (const type of ["input", "change"])
    document.addEventListener(type, (event) => keep(event, event.target), true);
  document.addEventListener("click", (event) => {
    if (!event.target.closest) return;
    keep(event, event.target.closest("button"));
    const link = event.target.closest("a[data-site]");
    if (link)
      document.cookie = "${cookie}=" + link.dataset.site + "; path=/; max-age=31536000; samesite=lax" +
        (location.protocol === "https:" ? "; secure" : "");
  }, true);
})()`;
