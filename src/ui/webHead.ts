/**
 * Web only: page tweaks that a native app gets from its manifest.
 * - The tab bar floats at the top on web and covers page titles; on a phone-sized browser the
 *   bottom is where people look for it, so it moves there (screens keep room via TabBarInset).
 * - Tags that let iPhone users "Add to Home Screen" and get a full-screen app with our icon.
 */
const CSS = `
[class*="navigationMenuRoot"] { top: auto !important; bottom: 12px; scrollbar-width: none; }
[class*="navigationMenuRoot"]::-webkit-scrollbar { display: none; }
@media (max-width: 520px) {
  [class*="navigationMenuTrigger"] { padding: 0 12px !important; }
  [class*="tabText"] { font-size: 13px !important; }
}
`;

export function installWebHead(): void {
  if (typeof document === 'undefined' || document.getElementById('ttrpg-web-head')) return;
  const style = document.createElement('style');
  style.id = 'ttrpg-web-head';
  style.textContent = CSS;
  document.head.appendChild(style);
  const tags: [string, Record<string, string>][] = [
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: 'TTRPG Global' }],
    ['meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' }],
    ['link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }],
  ];
  for (const [tag, attrs] of tags) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.head.appendChild(el);
  }
}
