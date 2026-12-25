/* Site configuration. Edit here, nothing else needs to change. */
window.YAAD = {
  apiBase: '', // used only when apiServers is empty ('' = same origin as the site)
  apiServers: [ // backend servers; requests are balanced between them
    'https://yaad-server1.onrender.com',
    'https://yaad-server2-m56m.onrender.com',
    'https://yaad-server3-tkuw.onrender.com',
    'https://yaad-server4.onrender.com',
    'https://yaad-server5.onrender.com'
  ],
  baseUrl: 'https://yaad.toplozer.workers.dev', // Public website origin; copied links use /sofre?public_ref=XXXXXX
  telegramUrl: 'https://t.me/za_COOK',                  // support modal telegram links
  supportEmail: 'contact.403@gmail.com',                 // support modal email links
  lockLettersUntilNowruz: true      // owner can read letters only after the timer ends
};
