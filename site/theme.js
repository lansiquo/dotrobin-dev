// Dark mode. Loaded in <head> with defer and blocking="render": the page is not painted before this runs.
// Sets data-theme on <html> (a saved choice under localStorage "theme", else the system setting) and wires
// the header button, and points both theme-color metas at the chosen theme's colour so phone toolbars match.
// Without JavaScript, site.css and the metas' media queries follow the system setting; the button stays hidden.
(() => {
  'use strict';
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const buttons = document.querySelectorAll('.theme-toggle');
  const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
  const toolbar = Object.fromEntries(metas.map(meta => [meta.media.includes('dark') ? 'dark' : 'light', meta.content]));
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage blocked: follow the system */ }
  if (saved !== 'dark' && saved !== 'light') saved = null;

  const apply = theme => {
    root.dataset.theme = theme;
    for (const button of buttons) button.setAttribute('aria-pressed', String(theme === 'dark'));
    if (toolbar[theme]) for (const meta of metas) meta.content = toolbar[theme];
  };
  apply(saved || (system.matches ? 'dark' : 'light'));
  system.addEventListener('change', event => { if (!saved) apply(event.matches ? 'dark' : 'light'); });

  for (const button of buttons) button.addEventListener('click', () => {
    saved = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', saved); } catch { /* the choice lasts for this page only */ }
    apply(saved);
  });
})();
