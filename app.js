import { SITE, SERVICES, byId, PAGES, render } from './content.js?v=4cface68';
import { startIntro } from './intro.js?v=4cface68';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PATHS = document.documentElement.dataset.mode === 'paths';           // real addresses on the live site, #names in previews
const L = r => PATHS ? (r ? `/${r}/` : '/') : '#' + (r || 'home');
const here = () => { let r = PATHS ? location.pathname.replace(/^\/|\/(index\.html)?$/g,'') : location.hash.slice(1); if (r === 'home' || r === 'index.html') r = ''; return r in PAGES ? r : PATHS ? '404' : ''; };
const wait = ms => new Promise(r => setTimeout(r, ms)), main = $('main');
const state = { biz:'', email:'', phone:'', msg:'', picked:new Set(), touched:false };
let street = null, route = null, sections = [], token = 0; const kept = {};

/* ---------- camera follows the page ---------- */
function measure() { sections = $$('.panel').map(p => ({ v:p.dataset.view, c:p.offsetTop + main.offsetTop + Math.min(p.offsetHeight, innerHeight)/2, h:p.offsetHeight })); onScroll(); }
function onScroll() {
  if (!sections.length) return; const y = scrollY + innerHeight/2; let i = 0; while (i < sections.length-1 && sections[i+1].c <= y) i++;
  $('#stage').classList.toggle('reading', sections[i].v.endsWith('~') || sections[i].v === 'seo');
  const form = $('#brief'), fr = form?.getBoundingClientRect(); $('#dock').hidden = scrollY < innerHeight*.4 || (fr && fr.top < innerHeight*.75 && fr.height > 0) || scrollY + innerHeight > document.documentElement.scrollHeight - $('#foot').offsetHeight*.5 || !form || $$('main .acts .btn').some(b => { const q = b.getBoundingClientRect(); return q.bottom > 70 && q.top < innerHeight; }); $('#bar').classList.toggle('solid', scrollY > innerHeight*.3);
  const n = sections[i+1], a = sections[i].c + Math.max(0, sections[i].h - innerHeight); // long sections hold their view
  street?.at(n ? i + Math.max(0, Math.min(1, (y-a)/(n.c-a))) : i);
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('seen'); }), { threshold:.12 });
const glide = el => el?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' });

/* ---------- moving between pages ---------- */
function fill() {
  const n = state.biz.trim(); for (const [id,k] of [['#biz','biz'],['#f-biz','biz'],['#f-email','email'],['#f-phone','phone'],['#f-msg','msg']]) if ($(id)) $(id).value = state[k];
  $$('[data-name]').forEach(e => e.textContent = n || 'your business'); $$('[data-open]').forEach(e => e.textContent = n ? n + '.' : 'we’re open.');
  $$('[name=need]').forEach(i => i.checked = state.picked.has(i.value));
}
async function show(first, y = 0) {
  const r = here(), mine = ++token; if (r === route) { scrollTo({ top:y, behavior: reduce ? 'instant' : 'smooth' }); return; }
  if (!first) { if (route !== null) kept[route] = scrollY; if (!reduce) { main.classList.add('leaving'); await wait(260); if (mine !== token) return; } }
  route = r; if (byId[r]) { if (!state.touched) state.picked.clear(); state.picked.add(r); }
  if (!first || !PATHS) main.innerHTML = render(r, L);
  document.title = PAGES[r].t; $('meta[name=description]')?.setAttribute('content', PAGES[r].d); $('link[rel=canonical]')?.setAttribute('href', SITE.url + (r ? `/${r}/` : '/'));
  $$('#bar nav a, #sheet a').forEach(a => a.getAttribute('href') === L(r) ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  fill(); street?.hover(null); if (!first) scrollTo({ top:y, behavior:'instant' }); measure(); street?.stops(sections.map(s => s.v), first); onScroll();
  $$('.panel').forEach(p => io.observe(p)); main.classList.remove('leaving'); if (!first) main.focus({ preventScroll:true });
}
const visit = r => { if (PATHS) { if (L(r) !== location.pathname) history.pushState(null, '', L(r)); show(false); } else if ('#' + (r || 'home') === location.hash) show(false); else location.hash = r || 'home'; };
addEventListener(PATHS ? 'popstate' : 'hashchange', () => show(false, PATHS ? kept[here()] || 0 : 0));
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; const h = a.getAttribute('href') || '';
  if (a.closest('#dock') && $('#contact')) { e.preventDefault(); glide($('#contact')); return; }
  if (a.dataset.to) { e.preventDefault(); glide(document.getElementById(a.dataset.to)); return; }
  if (a.hasAttribute('data-skip')) { e.preventDefault(); main.focus(); return; }
  const r = PATHS ? (/^\/[\w-]*\/?$/.test(h) ? h.replace(/\//g,'') : null) : (h[0] === '#' ? h.slice(1).replace(/^home$/,'') : null);
  if (r !== null && r in PAGES) { e.preventDefault(); menu(false); visit(r); }
});
addEventListener('scroll', onScroll, { passive:true }); addEventListener('resize', measure); new ResizeObserver(measure).observe(main);

/* ---------- menu on phones ---------- */
const sheet = $('#sheet'), mb = $('#menu-btn');
function menu(open) { if (sheet.hidden === !open) return; sheet.hidden = !open; mb.setAttribute('aria-expanded', open); mb.textContent = open ? 'Close' : 'Menu'; street?.pause(open); document.documentElement.classList.toggle('locked', open); if (open) sheet.querySelector('a').focus({ preventScroll:true }); }
mb.addEventListener('click', () => menu(sheet.hidden)); addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) { menu(false); mb.focus(); } }); matchMedia('(min-width:900px)').addEventListener('change', () => menu(false));

/* ---------- the list lights the street, and the street lights the list ---------- */
const lit = id => $$('#menu a').forEach(a => a.classList.toggle('lit', a.dataset.s === id));
main.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest('#menu')) street?.hover(e.target.closest('a')?.dataset.s ?? null); });
main.addEventListener('pointerout', e => { if (e.target.closest('#menu') && !e.relatedTarget?.closest?.('#menu')) street?.hover(null); });
const onScene = e => route === '' && sheet.hidden && scrollY < innerHeight*.4 && !e.target.closest('.col,#bar,#foot,#sheet'); let over = null;
addEventListener('pointermove', e => { street?.pointer(e.clientX/innerWidth*2-1, e.clientY/innerHeight*2-1); if (!street || e.pointerType !== 'mouse') return;
  const id = onScene(e) ? street.pick(e.clientX, e.clientY) : null; if (id !== over) { over = id; document.body.style.cursor = id ? 'pointer' : ''; lit(id); street.hover(id); } }, { passive:true });
addEventListener('click', e => { if (street && onScene(e)) { const id = street.pick(e.clientX, e.clientY); if (id) { over = null; document.body.style.cursor = ''; visit(id); } } });

/* ---------- typing ---------- */
let nameTimer; const bad = b => { $('#e-err').hidden = !b; $('#f-email').setAttribute('aria-invalid', b); };
main.addEventListener('input', e => { const t = e.target, k = { biz:'biz', 'f-biz':'biz', 'f-email':'email', 'f-phone':'phone', 'f-msg':'msg' }[t.id];
  if (t.name === 'need') { state.touched = true; t.checked ? state.picked.add(t.value) : state.picked.delete(t.value); }
  if (k) { state[k] = t.value; if (k === 'biz') { const other = $(t.id === 'biz' ? '#f-biz' : '#biz'); if (other) other.value = t.value; const n = t.value.trim(); $$('[data-name]').forEach(x => x.textContent = n || 'your business'); $$('[data-open]').forEach(x => x.textContent = n ? n + '.' : 'we’re open.'); clearTimeout(nameTimer); nameTimer = setTimeout(() => street?.name(n), 60); } if (k === 'email') bad(false); }
  save(); });
main.addEventListener('keydown', e => { if (e.target.id === 'biz' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });

/* ---------- enquiry ---------- */
main.addEventListener('submit', async e => {
  if (e.target.id !== 'brief') return; e.preventDefault(); const m = $('#f-email'), b = $('#brief .btn'), box = $('#sent');
  if (!m.value.trim() || !m.checkValidity()) { bad(true); m.focus(); return; }
  if ($('#f-trap').value) return;
  const needs = SERVICES.filter(s => state.picked.has(s.id)).map(s => s.name).join(', ') || 'Not sure yet', biz = state.biz.trim(), info = { Business:biz || 'Not given', Needs:needs, Email:state.email.trim(), Phone:state.phone.trim() || 'Not given', Message:state.msg.trim() || 'Not given' };
  b.disabled = true; const label = b.textContent; b.textContent = 'Sending…'; let ok = false;
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); const r = await fetch(SITE.form, { method:'POST', signal:c.signal, headers:{ 'Content-Type':'application/json', Accept:'application/json' }, body:JSON.stringify({ ...info, email:info.Email, _subject:`Website enquiry${biz ? ' from ' + biz : ''}`, _template:'table', _captcha:'false', _honey:'' }) }); clearTimeout(t); const d = await r.json(); ok = r.ok && String(d.success) === 'true'; } catch { ok = false; }
  b.disabled = false; b.textContent = label; const text = Object.entries(info).map(([k,v]) => `${k}: ${v}`).join('\n');
  if (ok) { box.innerHTML = `<h3>Got it. Thank you.</h3><p>We’ll reply to <b></b> within one working day. If it’s urgent, call <a href="tel:${SITE.tel}">${SITE.phone}</a>.</p>`; box.querySelector('b').textContent = info.Email; state.msg = ''; }
  else { box.innerHTML = `<h3>That didn’t send.</h3><p>Your enquiry hasn’t reached us, but nothing you typed is lost. Email it to us, or call <a href="tel:${SITE.tel}">${SITE.phone}</a>.</p><pre></pre><div class="acts"><a class="btn" data-mail>Email it instead</a><button class="link" type="button" data-copy>Copy it</button><button class="link" type="button" data-again>Try again</button></div>`;
    box.querySelector('pre').textContent = text; box.querySelector('[data-mail]').href = `mailto:${SITE.email}?subject=${encodeURIComponent('Website enquiry')}&body=${encodeURIComponent(text)}`; }
  $('#brief').hidden = true; box.hidden = false; box.focus({ preventScroll:true }); $('#contact').scrollIntoView({ block:'start', behavior:'instant' });
});
main.addEventListener('click', async e => { if (e.target.closest('[data-again]')) { $('#sent').hidden = true; $('#brief').hidden = false; }
  const c = e.target.closest('[data-copy]'); if (c) { try { await navigator.clipboard.writeText($('#sent pre').textContent); c.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#sent pre')); c.textContent = 'Selected, now copy'; } } });

/* ---------- keep what was typed if the preview updates ---------- */
function save() { window.claude?.hot?.snapshot?.(() => ({ n:state.biz, e:state.email, f:state.phone, m:state.msg, p:[...state.picked], t:state.touched })); }
function restore(d) { if (!d || !('n' in d)) return; Object.assign(state, { biz:d.n||'', email:d.e||'', phone:d.f||'', msg:d.m||'', picked:new Set(d.p||[]), touched:!!d.t }); fill(); street?.name(state.biz.trim()); }

/* ---------- start ---------- */
document.documentElement.classList.add('js'); history.scrollRestoration = 'manual'; show(true);
const hot = window.claude?.hot; hot?.ready ? hot.ready(restore) : restore(hot?.data);
const shot = async () => { // the still picture, cropped the way the page shows it
  const u = getComputedStyle($('#stage')).backgroundImage.match(/url\("?(.+?)"?\)/)?.[1]; if (!u) return null; const im = new Image(); im.src = u; await im.decode();
  const c = document.createElement('canvas'), k = Math.max(innerWidth/im.width, $('#stage').offsetHeight/im.height); c.width = innerWidth; c.height = $('#stage').offsetHeight; c.getContext('2d').drawImage(im, (innerWidth-im.width*k)/2, innerWidth < 900 ? 0 : (innerHeight-im.height*k)/2, im.width*k, im.height*k); return createImageBitmap(c);
};
(async () => {
  const net = navigator.connection, still = net?.saveData || /2g/.test(net?.effectiveType || '') || navigator.deviceMemory < 2; // on data saver or a very small phone, keep the still picture
  const root = document.documentElement; let intro = null, open = false; window.introOn = true;
  if (root.classList.contains('intro')) { if (still) root.classList.remove('intro'); else { intro = await startIntro($('.logo path').getAttribute('d')); shot().then(b => b && !open && intro.picture(b)).catch(() => {}); } }
  const loaded = still ? Promise.resolve(false) : (async () => {
    try { const { createStreet } = await import('./scene.js?v=4cface68');
      const s = await createStreet($('#street'), { reduce, onProgress: p => { $('#load i').style.transform = `scaleX(${p})`; intro?.progress(p*.94); } });
      street = window.street = s; s.stops(sections.map(x => x.v), true); onScroll(); s.name(state.biz.trim()); return true;
    } catch (err) { console.error(err); return false; /* the still image and every page work without 3D */ }
  })();
  if (intro) {
    const late = ms => new Promise(r => setTimeout(() => r('late'), ms)), got = await Promise.race([loaded, late(11000), intro.skip.then(() => Promise.race([loaded, late(1500)]))]); // nobody waits longer than this
    if (got === true) { street.settle(); const live = await Promise.race([street.grab(), late(3000)]); if (live !== 'late') intro.picture(live); $('#stage').classList.add('now', 'on'); }
    open = true; intro.end(); await Promise.race([intro.done, late(9000)]); if (got === true) street.pause(false); await intro.leave(); try { sessionStorage.setItem('ss-intro', '1'); } catch {}
  }
  if (await loaded) { await wait(60); $('#stage').classList.add('on'); }
  $('#load').classList.add('done');
})();
