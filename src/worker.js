// API voor GWD: GitHub-login voor het admin-paneel (Decap CMS) + beveiligd contactformulier
const enc = new TextEncoder();
const HDR = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains', 'Cache-Control': 'no-store' };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json;charset=utf-8' } });
const text = (t, s = 400, h = {}) => new Response(t, { status: s, headers: { 'Content-Type': 'text/plain;charset=utf-8', ...h } });
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const eq = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
async function sign(env, d) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.FORM_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(d)));
}
const cookie = (req, n) => (req.headers.get('Cookie') || '').split(/;\s*/).find(c => c.startsWith(n + '='))?.slice(n.length + 1);

// --- GitHub OAuth voor Decap CMS ---
function auth(env) {
  const state = rand(16);
  return new Response(null, { status: 302, headers: {
    Location: `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(env.GITHUB_CLIENT_ID)}&scope=public_repo&state=${state}`,
    'Set-Cookie': `__Host-oas=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600` } });
}
async function callback(req, env, url) {
  const state = url.searchParams.get('state'), code = url.searchParams.get('code');
  const saved = cookie(req, '__Host-oas');
  if (!code || !state || !saved || !eq(state, saved)) return text('Aanmelden mislukt (ongeldige status). Probeer opnieuw.');
  const r = await fetch('https://github.com/login/oauth/access_token', { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code }) });
  const t = (await r.json().catch(() => ({}))).access_token;
  if (!t) return text('Aanmelden mislukt bij GitHub.');
  const u = await fetch('https://api.github.com/user', { headers: { Authorization: 'Bearer ' + t, 'User-Agent': 'gwd-admin' } }).then(x => x.json()).catch(() => ({}));
  const allowed = String(env.ALLOWED_USERS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  if (!u.login || (allowed.length && !allowed.includes(String(u.login).toLowerCase()))) return text('Dit GitHub-account heeft geen toegang.', 403);
  const nonce = btoa(rand(12)), payload = JSON.stringify({ token: t, provider: 'github' }).replace(/</g, '\\u003c');
  const html = `<!doctype html><meta charset="utf-8"><title>Aanmelden</title><script nonce="${nonce}">(function(){var m='authorization:github:success:'+${JSON.stringify(payload)};addEventListener('message',function(e){if(e.origin!==location.origin)return;window.opener.postMessage(m,e.origin)});window.opener.postMessage('authorizing:github',location.origin)})()</script>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'`, 'Set-Cookie': '__Host-oas=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' } });
}

// --- Contactformulier ---
async function recipient(env, url) {
  try { const j = await (await env.ASSETS.fetch(new URL('/contact-config.json', url))).json(); if (EMAIL.test(j.recipient)) return j.recipient; } catch {}
  return env.DEFAULT_TO;
}
async function contact(req, env, url) {
  const f = await req.formData().catch(() => null);
  if (!f) return json({ msg: 'Ongeldig verzoek.' }, 400);
  const g = k => String(f.get(k) || '');
  const [ts, r, sg] = g('token').split('.'), age = Date.now() / 1000 - +ts;
  if (!sg || !eq(sg, await sign(env, ts + '.' + r)) || !(age < 7200)) return json({ msg: 'Sessie verlopen. Herlaad de pagina en probeer opnieuw.' }, 403);
  if (g('website')) return json({ msg: 'Bedankt!' });
  if (age < 4) return json({ msg: 'Even rustig aan, probeer het zo opnieuw.' }, 429);
  const naam = g('naam').replace(/\s+/g, ' ').trim().slice(0, 80), email = g('email').trim(), onderwerp = g('onderwerp'), bericht = g('bericht').trim().slice(0, 3000);
  if (!naam || bericht.length < 10) return json({ msg: 'Vul je naam en een bericht van minstens 10 tekens in.' }, 422);
  if (!EMAIL.test(email) || email.length > 120) return json({ msg: 'Dit e-mailadres lijkt niet te kloppen.' }, 422);
  if (!['Nieuwe website', 'Herontwerp', 'Onderhoud', 'Andere vraag'].includes(onderwerp)) return json({ msg: 'Kies een onderwerp.' }, 422);
  const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.FROM_EMAIL, to: [await recipient(env, url)], reply_to: email, subject: 'Nieuw bericht via website: ' + onderwerp, text: `Naam: ${naam}\nE-mail: ${email}\nOnderwerp: ${onderwerp}\n\n${bericht}\n` }) });
  if (!res.ok) return json({ msg: 'Verzenden mislukt. Probeer het later opnieuw.' }, 502);
  return json({ msg: 'Bedankt! Je bericht is verstuurd. Ik antwoord meestal binnen 1 werkdag.' });
}
async function route(req, env) {
  const url = new URL(req.url), p = url.pathname, m = req.method;
  if (m === 'POST') { const o = req.headers.get('Origin'); if (o && o !== url.origin) return json({ msg: 'Geweigerd.' }, 403); }
  if (p === '/api/auth' && m === 'GET') return auth(env);
  if (p === '/api/callback' && m === 'GET') return callback(req, env, url);
  if (p === '/api/contact-token' && m === 'GET') { const ts = Math.floor(Date.now() / 1000), r = rand(8); return json({ token: `${ts}.${r}.${await sign(env, ts + '.' + r)}` }); }
  if (p === '/api/contact' && m === 'POST') return contact(req, env, url);
  return json({ msg: 'Niet gevonden.' }, 404);
}
export default { async fetch(req, env) {
  const res = await route(req, env).catch(() => json({ msg: 'Er ging iets mis op de server.' }, 500));
  const r = new Response(res.body, res);
  for (const k in HDR) r.headers.set(k, HDR[k]);
  return r;
} };