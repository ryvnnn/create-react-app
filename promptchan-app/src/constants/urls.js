export const BASE_URL = 'https://promptchan.com';

export const URLS = {
  home: `${BASE_URL}/`,
  explore: `${BASE_URL}/explore`,
  create: `${BASE_URL}/create`,
  feed: `${BASE_URL}/feed`,
  profile: `${BASE_URL}/profile`,
  login: `${BASE_URL}/login`,
  settings: `${BASE_URL}/settings`,
};

// Inject CSS to improve mobile UX on the site
export const MOBILE_INJECTED_CSS = `
  (function() {
    var style = document.createElement('style');
    style.textContent = \`
      /* Hide desktop navigation if present */
      .desktop-nav, .sidebar-nav { display: none !important; }
      /* Improve touch targets */
      button, a { min-height: 44px; }
      /* Better scrolling */
      * { -webkit-overflow-scrolling: touch; }
      /* Remove overflow hidden from body if it breaks scrolling */
      body { overflow-x: hidden !important; }
      /* Hide any cookie banners */
      [class*="cookie"], [id*="cookie"], [class*="gdpr"], [id*="gdpr"] {
        display: none !important;
      }
    \`;
    document.head.appendChild(style);
  })();
  true;
`;
