'use strict';
// Bouwt dist/ uit content/*.json + static/. Geen dependencies nodig.
const fs = require('fs'), path = require('path');
const rd = f => JSON.parse(fs.readFileSync(path.join('content', f), 'utf8'));
const co = rd('company.json'), hm = rd('home.json'), pf = rd('portfolio.json'), ct = rd('contact.json');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = p => /^\/images\/[^"'<>\\?#]+$/.test(p || '') && !String(p).includes('..') ? encodeURI(p) : '';
const link = u => /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
const mail = m => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(m || '') ? m : '';
const paras = t => String(t || '').split(/\n{2,}/).filter(x => x.trim()).map(x => `<p>${e(x.trim())}</p>`).join('');
const year = new Date().getFullYear();

const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ProfessionalService', name: co.name, url: co.url, email: mail(co.email) || undefined, description: co.tagline, address: { '@type': 'PostalAddress', addressLocality: 'Lennik', addressCountry: 'BE' } }).replace(/</g, '\\u003c');
const NAV = [['/', 'Home'], ['/portfolio', 'Portfolio']];
function page(file, title, desc, body) {
  const active = '/' + file.replace(/\.html$/, '').replace(/^index$/, '');
  const links = NAV.map(([h, t]) => `<a href="${h}"${h === active ? ' class="on"' : ''}>${t}</a>`).join('');
  const legalBits = [co.kvk && `Ondernemingsnummer ${e(co.kvk)}`, co.btw && `BTW ${e(co.btw)}`].filter(Boolean).join(' · ');
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title><meta name="description" content="${e(desc)}"><meta name="theme-color" content="#0a3a8c"><link rel="icon" type="image/png" href="/images/favicon.png"><link rel="stylesheet" href="/css/style.css"><script type="application/ld+json">${ld}</script></head><body>
<div class="bar"></div><header class="top"><a class="logo" href="/" aria-label="${e(co.name)}, home"><img src="/images/logo-wit.png" alt="" width="84" height="27"><span>${e(co.name)}</span></a><button class="mt" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav">${links}<a href="/contact" class="btn s">Contact</a></nav></header>
${body}
<footer><img class="fl" src="/images/logo-geel.png" alt="GWD logo" width="110" height="35"><br>© ${year} ${e(co.name)} · ${e(co.city)}${co.status ? ' · ' + e(co.status) : ''}${legalBits ? '<br>' + legalBits : ''}<br><a href="/wettelijke-vermeldingen">Wettelijke vermeldingen</a> · <a href="/privacy">Privacyverklaring</a></footer><script src="/js/main.js" defer></script></body></html>`;
}
const HERO_SVG = `<svg class="draw" viewBox="0 0 400 330" role="img" aria-label="Blauwdruk van een website die zich tekent"><rect class="d" pathLength="1" x="10" y="10" width="380" height="270" rx="8"/><path class="d d2" pathLength="1" d="M10 48h380"/><circle class="d d2 y" pathLength="1" cx="30" cy="29" r="5"/><circle class="d d2" pathLength="1" cx="48" cy="29" r="5"/><circle class="d d2" pathLength="1" cx="66" cy="29" r="5"/><rect class="d d3" pathLength="1" x="30" y="68" width="200" height="22"/><path class="d d3" pathLength="1" d="M30 108h150M30 124h120M30 140h160"/><rect class="d d3 y" pathLength="1" x="30" y="162" width="90" height="28" rx="3"/><rect class="d d4" pathLength="1" x="250" y="68" width="120" height="122" rx="3"/><path class="d d4" pathLength="1" d="M250 190l40-45 30 30 20-20 30 35"/><rect class="d d4" pathLength="1" x="30" y="212" width="100" height="50"/><rect class="d d4" pathLength="1" x="150" y="212" width="100" height="50"/><rect class="d d4" pathLength="1" x="270" y="212" width="100" height="50"/><rect class="fo" x="36" y="168" width="78" height="16" rx="2"/><path class="d d4 y" pathLength="1" d="M10 305h380M10 298v14M390 298v14"/><text x="170" y="324">100% responsief</text></svg>`;

const home = `<main>
<section class="hero"><div><h1>${e(hm.heroTitle)}</h1><p>${e(hm.heroText)}</p><div class="row"><a class="btn" href="/portfolio">Bekijk mijn werk</a><a class="btn g" href="/contact">Vraag een offerte</a></div></div>${HERO_SVG}</section>
<section class="rv"><h2>${e(hm.servicesTitle)}</h2><div class="grid3">${(hm.services || []).map(s => `<div class="card"><h3>${e(s.title)}</h3><p>${e(s.text)}</p></div>`).join('')}</div></section>
<section class="rv"><h2>${e(hm.stepsTitle)}</h2><ol class="steps">${(hm.steps || []).map(s => `<li><b>${e(s.title)}.</b> ${e(s.text)}</li>`).join('')}</ol></section>
<section class="about rv"><div class="ph"><img src="${e(img(hm.photo))}" alt="Portret van ${e(co.owner)}" width="300" height="375"></div><div><h2>${e(hm.aboutTitle)}</h2>${paras(hm.aboutText)}<p><span class="tag">Lennik</span><span class="tag">${e(co.status)}</span><span class="tag">Veilig gebouwd</span></p></div></section>
</main>
<section class="cta rv"><h2>${e(hm.ctaTitle)}</h2><p>${e(hm.ctaText)}</p><a class="btn" href="/contact">Neem contact op</a></section>`;

const items = (pf.items || []).map(x => {
  const u = link(x.url), i = img(x.image);
  const inner = `<div class="thumb">${i ? `<img src="${e(i)}" alt="" loading="lazy">` : '<svg viewBox="0 0 100 70"><rect x="3" y="3" width="94" height="64" rx="3"/><path d="M3 15h94M12 28h40M12 36h30M60 25h30v28H60z"/></svg>'}</div><h3>${e(x.title)}</h3><p>${e(x.description)}</p>`;
  return u ? `<a class="card rv" href="${e(u)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<div class="card rv">${inner}</div>`;
}).join('');
const portfolio = `<main><section class="pg"><h1>${e(pf.title)}</h1><p>${e(pf.intro)}</p>${items ? `<div class="grid3">${items}</div>` : '<p>Binnenkort verschijnen hier projecten.</p>'}<p>&nbsp;</p><a class="btn" href="/contact">Start jouw project</a></section></main>`;

const em = mail(co.email);
const contact = `<main><section class="pg"><h1>${e(ct.heading)}</h1><p>${e(ct.intro)}</p><div class="cg"><ul class="info rv"><li><b>Wie</b>${e(co.owner)}, ${e(co.name)}</li><li><b>Waar</b>${e(co.city)}</li>${em ? `<li><b>E-mail</b><a href="mailto:${e(em)}">${e(em)}</a></li>` : ''}<li><b>Status</b>${e(co.status)}</li><li><b>Reactietijd</b>${e(ct.responseTime)}</li></ul>
<form id="cf" class="card rv" method="post" action="/api/contact" novalidate><input type="hidden" name="token" value=""><div class="hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
<label>Naam<input name="naam" required maxlength="80" autocomplete="name"></label><label>E-mailadres<input type="email" name="email" required maxlength="120" autocomplete="email"></label>
<label>Waarover gaat het?<select name="onderwerp" required><option value="">Kies een onderwerp</option><option>Nieuwe website</option><option>Herontwerp</option><option>Onderhoud</option><option>Andere vraag</option></select></label>
<label>Bericht<textarea name="bericht" required minlength="10" maxlength="3000"></textarea></label><button class="btn" type="submit">Verstuur bericht</button><p id="st" role="status" aria-live="polite"></p></form></div></section></main>`;

const legal = (h, secs) => `<main><section class="pg"><h1>${e(h)}</h1>${secs.map(([a, b]) => `<h2>${e(a)}</h2>${b}`).join('')}</section></main>`;
const row = (k, v) => v ? `<p><b>${e(k)}:</b> ${e(v)}</p>` : '';
const wettelijk = legal('Wettelijke vermeldingen', [
  ['Uitgever', row('Handelsnaam', co.name) + row('Zaakvoerder', co.owner) + row('Vestiging', co.city) + row('E-mail', co.email) + row('Ondernemingsnummer', co.kvk) + row('BTW-nummer', co.btw)],
  ['Hosting', '<p>Deze website wordt gehost via Cloudflare, Inc.</p>'],
  ['Inhoud', `<p>De inhoud van deze website is auteursrechtelijk beschermd. Zonder toestemming van ${e(co.name)} mag niets worden overgenomen.</p>`]]);
const privacy = legal('Privacyverklaring', [
  ['Wie verwerkt je gegevens?', `<p>${e(co.name)}, ${e(co.city)}${em ? ', ' + e(em) : ''}.</p>`],
  ['Welke gegevens?', '<p>Alleen wat je zelf invult in het contactformulier: naam, e-mailadres en bericht. Ik gebruik die enkel om je vraag te beantwoorden.</p>'],
  ['Met wie delen we ze?', '<p>Het bericht wordt via de e-maildienst Resend naar mijn inbox verstuurd. De website draait op Cloudflare. Verder deel ik niets met derden.</p>'],
  ['Cookies en tracking', '<p>Deze website gebruikt geen cookies, geen analytics en geen tracking.</p>'],
  ['Bewaartermijn', '<p>Berichten bewaar ik niet langer dan nodig is om je vraag op te volgen.</p>'],
  ['Je rechten', `<p>Je kan je gegevens opvragen, laten verbeteren of laten verwijderen via ${e(em || 'e-mail')}. Een klacht kan je indienen bij de Gegevensbeschermingsautoriteit (gegevensbeschermingsautoriteit.be).</p>`]]);

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('static', 'dist', { recursive: true });
const out = (f, s) => fs.writeFileSync(path.join('dist', f), s);
out('index.html', page('index', `${co.name} | ${co.tagline}`, hm.heroText, home));
out('portfolio.html', page('portfolio', `${pf.title} | ${co.name}`, pf.intro, portfolio));
out('contact.html', page('contact', `${ct.heading} | ${co.name}`, ct.intro, contact));
out('wettelijke-vermeldingen.html', page('wettelijke-vermeldingen', `Wettelijke vermeldingen | ${co.name}`, 'Wettelijke vermeldingen', wettelijk));
out('privacy.html', page('privacy', `Privacyverklaring | ${co.name}`, 'Privacyverklaring', privacy));
out('contact-config.json', JSON.stringify({ recipient: mail(ct.recipient) }));
out('robots.txt', 'User-agent: *\nDisallow: /admin/\n');
console.log('Build klaar: dist/');