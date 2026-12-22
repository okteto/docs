// Fixes for the Web Content Accessibility Guidelines (WCAG 2.2 AA) in what
// the pages render and no page writes: the tables of Markdown, the search
// page of the theme, and the videos of old release notes. Done here, on every
// page of every version, instead of in the content of each one.

const fix = () => {
  // A wide table scrolls sideways inside itself. The keyboard has to be able
  // to stop on it to scroll it (2.1.1 Keyboard).
  document.querySelectorAll('.markdown table:not([tabindex])').forEach((table) => {
    if (table.scrollWidth > table.clientWidth) table.tabIndex = 0;
  });

  // The version selector of the search page has no label (4.1.2 Name, Role, Value)
  document.querySelectorAll('select[class*="searchVersionInput"]:not([aria-label])').forEach((select) => {
    select.setAttribute('aria-label', 'Version');
  });

  // A video that plays on its own, in a loop, needs a way to stop it (2.2.2
  // Pause, Stop, Hide), and doesn't start for who asked for less motion.
  document.querySelectorAll('video[autoplay]:not([controls])').forEach((video) => {
    video.controls = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) video.pause();
  });
};

export function onRouteDidUpdate() {
  // After the page has rendered, and again when the layout has settled: a
  // table can become wider than its column once the fonts and images load.
  window.requestAnimationFrame(fix);
  window.setTimeout(fix, 1500);
}

if (typeof window !== 'undefined') window.addEventListener('resize', fix);
