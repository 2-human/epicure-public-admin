/* Epicure admin hub: the thin config (library/features/hub-chassis 1.6.0, key-gated, personal sign-in). Identity, tokens,
 * labels and file lists, nothing else. Menu and every word are in data/hub.js; layout is in views.js; the live reads and
 * the one write (the switches) are in store.js. This file is public: it names no person.
 *
 * Published by tools/admin/publish.sh: data + views go into data/bundle.enc under a new key on the ring at
 * hubs/epicure-admin/meta/gate; store.js is public page code and holds no data. */
window.HUB_CONFIG = {
  id: 'epicure-admin',
  title: 'Epicure · Admin',
  lang: 'en',
  locale: 'en-GB',
  currency: 'USD',
  home: '/features',
  brand: { name: 'Epicure', sub: 'Admin',
    favicon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🍳</text></svg>" },
  tokens: {
    accent: '#b4532a', accentSoft: '#f7e6dd',
    ok: '#2f7a46', okBg: '#e5f3e9', warn: '#9a6700', warnBg: '#fff4d6', bad: '#b42318', badBg: '#fdeceb'
  },
  storage: { prefix: 'epi-admin' },
  skin: 'skin.css?v=55bd2184ca',
  modules: [],
  data: ['data/hub.js'],
  views: ['views.js'],
  after: ['store.js?v=70da6ae034'],
  gate: { scripts: ['firebase-config.js?v=73c477e4f9', 'chassis/gate-store.js'], keyDoc: 'hubs/epicure-admin/meta/gate', roles: ['admin'] },
  labels: {
    /* the sign-in gate: the only words a signed-out visitor sees, so they live here, not in the bundle */
    gateTitle: 'Epicure admin',
    gatePrompt: 'Sign in with your email. We send you a link that opens the admin.',
    gateEmail: 'Email',
    gateSend: 'Email me a sign-in link',
    gateSending: 'Sending…',
    gateSent: 'Check your inbox for a sign-in link and open it in this browser. It comes from the sign-in service, so look in spam if it is not there.',
    gateNotListed: 'That address is not on the account list.',
    gateSendFailed: 'The link could not be sent. Try again.',
    gateLinkFailed: 'That sign-in link did not work. It may have expired or been used already. Ask for a new one.',
    gateNoAccess: '{email} is signed in, but this account is not an admin.',
    gateSignOut: 'Sign out',
    gateOpenFailed: 'The admin could not be opened. Reload the page, or sign out and in again.',
    gateUnavailable: 'The admin is not available right now.',
    gateConfirmEmail: 'Confirm your email address to finish signing in',
    gateSignedIn: 'Signed in as {email}'
  }
};
