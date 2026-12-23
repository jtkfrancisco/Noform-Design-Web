// Google Analytics 4, live site only.
if (location.hostname === 'noform.design') {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };

  // No ad tracking anywhere. No analytics cookies where the law wants an opt-in
  // first (Quebec, EEA, UK, Switzerland), since the site has no cookie banner.
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'granted'
  });
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    region: ['CA-QC', 'GB', 'CH', 'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR',
      'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO']
  });

  // Projects open at #name on one page. Analytics ignores the #, so report each as its own page.
  const where = () => {
    const id = location.hash.slice(1), work = id && document.getElementById('w-' + id);
    return {
      page_location: location.origin + '/' + (work ? id : '') + location.search,
      page_title: work ? work.dataset.name + ', Noform' : 'Noform'
    };
  };
  gtag('js', new Date());
  gtag('set', where());
  gtag('config', 'G-0ESR9XMZHQ', { allow_google_signals: false });
  addEventListener('hashchange', () => { gtag('set', where()); gtag('event', 'page_view'); });

  // Email clicks aren't measured automatically.
  document.addEventListener('click', e => {
    if (e.target.closest?.('a[href^="mailto:"]')) gtag('event', 'contact_click');
  });

  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=G-0ESR9XMZHQ';
  document.head.append(s);
}
