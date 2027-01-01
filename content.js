// Every word on the site lives here. The build writes real HTML pages from it, and the browser uses it to move between them.
import { SERVICES as BASE } from './services.base.js?v=4cface68';

export const SITE = {
  name:'Sorted Solutions', url:'https://www.sortedsolutions.co.uk',
  email:'info.sortedsolutions@gmail.com', phone:'+44 7393 107204', tel:'+447393107204',
  // enquiries are delivered by FormSubmit; the first one asks you to confirm the address by email
  form:'https://formsubmit.co/ajax/info.sortedsolutions@gmail.com',
};
export const SERVICES = BASE;
export const byId = Object.fromEntries(SERVICES.map(s => [s.id, s]));

const CLIENTS = [
  { view:'raklaw', name:'RakLAW Solicitors', p:'An SRA-regulated law firm at 42 Shad Thames, by Tower Bridge.', did:['SEO','Web development','CRM'], url:'https://raklaw.co.uk', host:'raklaw.co.uk' },
  { view:'sapiyo', name:'Sapiyo', p:'Luxury minimal streetwear for self-made creators.', did:['Digital marketing','Consultancy','Content direction'], url:'https://www.sapiyo.co.uk', host:'sapiyo.co.uk' },
  { view:'frunchys', name:'Frunchys', p:'Freeze-dried fruit, sold online across the UK. We built the site and run the SEO.', q:['They built us a site that finally matches the product. SEO results have been outstanding.','Mayuri Ganatra, Founder, Frunchys'], url:'https://www.frunchys.com', host:'frunchys.com' },
  { view:'mehta', name:'Mehta Lawyers', p:'Advocates and legal counsel in India, established 1998. Website, database and SEO.', q:['Professional, reliable, results-driven. Our Google rankings improved dramatically.','Saurabh Mehta, Founder and Advocate'], url:'https://www.mehtalawyers.com', host:'mehtalawyers.com' },
];
const STEPS = [
  ['Discovery and brief','1 to 2 weeks','We map your business, the problem, what’s been tried and what success looks like. You get a written brief we both sign off.'],
  ['Plan and estimate','3 to 5 days','Milestones, choices and costs in one clear plan. You see what you’re paying for and where the risks are.'],
  ['Design and prototype','2 to 6 weeks','Something you can click through and comment on. Nothing gets built until you’ve approved the design.'],
  ['Build','4 to 16 weeks','Two-week sprints with a demo every week. You see progress, not promises.'],
  ['Testing','1 to 2 weeks','Every browser and device that matters, plus speed, security and accessibility.'],
  ['Launch and aftercare','Ongoing','Launch day is calm. We’re on call for the first month, then you choose a retainer or hourly support.'],
];
const VALUES = [
  ['Make it work first','Good looks matter, but never ahead of something that works.'],
  ['Senior all the way down','The person you meet is the person who does the work.'],
  ['Written down','Briefs, decisions and plans are in writing, so nobody has to guess.'],
  ['Clear pricing','Fixed scope where possible. If we underestimate, we cover it.'],
  ['Long relationships','We’d rather have ten clients for five years than fifty for six months.'],
];

export const LAW = { gets:[['Pages for each area of law','Immigration, family, property and the rest, each with its own page that Google can rank.'],['Local SEO for solicitors','So people nearby find you when they search for a solicitor.'],['Room for the rules','Space for your SRA badge, complaints information and prices, wherever the rules ask you to show them.'],['Enquiries into your CRM','Every form and call-back request in one place, so nothing is missed.'],['Plain, calm writing','Clear words for people who may be having a hard week. You approve every line.']],
  faq:[['How much does a law firm website cost?','It depends on how many practice areas and people you want to show, and whether it connects to a CRM. You get a fixed written quote wherever the scope allows.'],['How do solicitors get found on Google?','With a strong page for each area of law, a complete Google Business Profile, reviews, and a site that loads quickly.'],['Who checks the legal content?','You do. We can draft and structure it, and your firm approves it before it goes live.'],['Can you move our existing site without losing rankings?','We redirect every old page to its new one and check Google has picked them up, which protects what you’ve built.'],['Can you run Google Ads for law firms?','Yes. Legal clicks can be expensive, so we track which ones become real enquiries and cut the rest.']] };
const e = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const panel = (view, body, attr='') => `<section class="panel" data-view="${view}" ${attr}><div class="col">${body}</div></section>`;
const client = (c, L, h='h2') => panel(c.view, `<${h}>${e(c.name)}</${h}><p class="lead">${e(c.p)}</p>${c.did ? `<ul class="did">${c.did.map(d => `<li>${e(d)}</li>`).join('')}</ul>` : ''}${c.q ? `<blockquote><p>${e(c.q[0])}</p><footer>${e(c.q[1])}</footer></blockquote>` : ''}<a class="link after" href="${c.url}">Visit ${c.host}</a>`);

const contact = (L, h='h2', s) => panel('contact', `
  ${h === 'h1' ? '<h1>Get a quote</h1><p class="lead"><b>Come in, <span data-open>we’re open.</span></b> Tell us what <span data-name>your business</span> needs' : s ? `<h2>${e(s.cta)}</h2><p class="lead">Tell us what <span data-name>your business</span> needs` : '<h2>Come in, <span data-open>we’re open.</span></h2><p class="lead">Tell us what <span data-name>your business</span> needs'} and we’ll reply within one working day with whether we can help, and how. Prefer to talk? Ask for a 30-minute call.</p>
  <p class="direct"><a href="mailto:${SITE.email}">${SITE.email}</a></p>
  <form id="brief" novalidate>
    <fieldset><legend>I need help with</legend><div class="chips">${SERVICES.map(s => `<label><input type="checkbox" name="need" value="${s.id}"><span>${e(s.name)}</span></label>`).join('')}</div></fieldset>
    <label class="half"><span>Your business</span><input id="f-biz" type="text" maxlength="26" autocomplete="organization"></label>
    <label class="half"><span>Phone (optional)</span><input id="f-phone" type="tel" inputmode="tel" autocomplete="tel"></label>
    <label><span>Email</span><input id="f-email" type="email" inputmode="email" autocapitalize="off" autocomplete="email" required aria-describedby="e-err"></label>
    <p class="err" id="e-err" hidden>Enter an email address so we can reply.</p>
    <label><span>What are you trying to do?</span><textarea id="f-msg" rows="3"></textarea></label>
    <label class="trap" aria-hidden="true">Leave this empty<input id="f-trap" type="text" tabindex="-1" autocomplete="off"></label>
    <button class="btn" type="submit">${s ? e(s.cta) : 'Get my quote'}</button>
    <p class="small">We only use this to reply to you. <a href="${L('privacy')}">Privacy</a></p>
  </form>
  <div id="sent" hidden tabindex="-1"></div>
  <dl class="facts"><div><dt>Projects shipped</dt><dd>150+</dd></div><div><dt>Client retention</dt><dd>98%</dd></div><div><dt>In business since</dt><dd>2017</dd></div></dl>`, 'id="contact"');

export const PAGES = {
  '':{ t:'Web Design, SEO & Ads Agency London | Sorted Solutions', d:'London digital agency for web design, SEO, Google Ads, Meta Ads, social media, apps and AI automation. Pick what you need and get a written quote.' },
  ...Object.fromEntries(SERVICES.map(s => [s.id, { t:`${s.t} | Sorted Solutions`, d:s.d }])),
  'law-firms':{ t:'Law Firm Websites & SEO for Solicitors | Sorted Solutions', d:'Websites, SEO and CRM for law firms and solicitors. Pages for each area of law, local SEO and enquiries in one place. Get a law firm quote.' },
  work:{ t:'Our Work: Websites, SEO & Marketing | Sorted Solutions', d:'The businesses we work with: RakLAW Solicitors, Sapiyo, Frunchys and Mehta Lawyers. See what we do for each of them.' },
  process:{ t:'How We Work: Brief to Launch | Sorted Solutions', d:'Six steps from brief to launch, with timings. Written plans, weekly demos and a team that stays on after launch.' },
  about:{ t:'About Our London Digital Agency | Sorted Solutions', d:'An independent, partner-owned London studio since 2017. Senior people who design, build and market, and stay on your project.' },
  contact:{ t:'Get a Quote: Contact Us | Sorted Solutions', d:'Tell us what your business needs and get a quote from a London digital agency. We reply within one working day, or ask for a 30-minute call.' },
  privacy:{ t:'Privacy | Sorted Solutions', d:'What information Sorted Solutions collects through this website, why, and how to have it removed.' },
  404:{ t:'Page not found | Sorted Solutions', d:'That page isn’t here.' },
};

export function render(route, L) {
  const s = byId[route];
  if (s) { const next = SERVICES[(SERVICES.indexOf(s)+1) % SERVICES.length], low = s.name === 'Websites' ? 'a website' : s.name;
    return panel(s.id, `<h1>${e(s.h)}</h1><p class="lead">${e(s.p)}</p><div class="acts"><a class="btn" href="#contact" data-to="contact">${e(s.cta)}</a><a class="link" href="#more" data-to="more">See what you get</a></div>`)
      + panel(s.id+'~', `<h2>What you get</h2><ul class="gets">${s.gets.map(g => `<li><b>${e(g[0])}</b>${e(g[1])}</li>`).join('')}</ul>`, 'id="more"')
      + panel(s.id+'~~', `<h2>How it works</h2><ol class="steps">${s.how.map(h => `<li>${e(h)}</li>`).join('')}</ol><h3>What does it cost?</h3><p class="lead">${e(s.cost)}</p><div class="acts"><a class="btn" href="#contact" data-to="contact">${e(s.cta)}</a></div>`)
      + panel(s.id+'~', `<h2>${e(s.name)}: common questions</h2><div class="faq">${s.faq.map(f => `<details><summary>${e(f[0])}</summary><p>${e(f[1])}</p></details>`).join('')}</div><p class="lead">Works well with ${s.rel.map(r => `<a href="${L(r)}">${e(byId[r].a)}</a>`).join(' and ')}.${s.id === 'websites' || s.id === 'seo' ? ` Run a law firm? See <a href="${L('law-firms')}">websites and SEO for solicitors</a>.` : ''}</p><div class="acts"><a class="link" href="${L(next.id)}">Next: ${e(next.name)}</a></div>`)
      + contact(L, 'h2', s); }
  if (route === '') return `<section class="panel hero" data-view="home"><div class="col"><h1>Get your London business sorted</h1><p class="lead">Web design, SEO, Google Ads, social media and AI automation, all from one London digital agency.</p>
      <label class="name"><span>Put your name on the building</span><input id="biz" type="text" maxlength="26" placeholder="Your business name" enterkeyhint="done" autocomplete="organization" spellcheck="false"></label>
      <h2 class="pick">What does your business need?</h2><ul class="menu" id="menu">${SERVICES.map(v => `<li><a href="${L(v.id)}" data-s="${v.id}">${e(v.name)}${ARROW}</a></li>`).join('')}</ul></div></section>`
      + panel('raklaw', `<h2>Meet the neighbours.</h2><p class="lead">We’re an independent London digital agency, and every shop lit up on this street is a business we work with. Start with RakLAW Solicitors, an SRA-regulated <a href="${L('law-firms')}">law firm</a> by Tower Bridge. We look after their SEO, web development and CRM.</p><a class="link after" href="https://raklaw.co.uk">Visit raklaw.co.uk</a>`)
      + CLIENTS.slice(1).map(c => client(c, L)).join('')
      + panel('process', `<h2>Six steps from brief to launch.</h2><p class="lead">You’ll know what’s happening on Friday, because you knew on Monday.</p><ol class="steps">${STEPS.map(x => `<li>${x[0]}</li>`).join('')}</ol><a class="link after" href="${L('process')}">See how each step works</a>`)
      + contact(L);
  if (route === 'work') return panel('process', `<h1>Meet the neighbours we keep sorted</h1><p class="lead">Websites, SEO and digital marketing for two law firms, a fruit brand and a streetwear label. Different businesses, same street, same team behind them.</p>`) + CLIENTS.map(c => client(c, L)).join('') + contact(L);
  if (route === 'process') return panel('process', `<h1>From first chat to launch, no surprises</h1><p class="lead">How we build websites, apps and software, in six steps. A clear, written process. You’ll know what’s happening on Friday, because you knew on Monday.</p>`)
      + [[0,2,'contact~'],[2,4,'content-design'],[4,6,'cloud-management~']].map(([a,b,v]) => panel(v, STEPS.slice(a,b).map((x,i) => `<div class="step"><h2>${a+i+1}. ${x[0]}</h2><p class="when">${x[1]}</p><p class="lead">${x[2]}</p></div>`).join(''))).join('') + contact(L);
  if (route === 'about') return panel('about', `<h1>A London digital agency, small on purpose</h1><p class="lead">Independent and partner-owned since 2017. The team you meet is the team that does the work.</p>`)
      + panel('contact~', `<h2>Why we started</h2><p class="lead">We’d worked at big agencies and small ones, and knew what was broken about both. The big ones had process but not care. The small ones had care, but not the people to deliver hard things.</p><p class="lead">So in 2017 we built something in the middle: independent, partner-owned, and deliberately under twenty people. Engineers who can design. Designers who can edit video. Senior people who stay on your project.</p>`)
      + panel('ai-automation~', `<h2>How we behave</h2><ul class="gets">${VALUES.map(v => `<li><b>${v[0]}</b>${v[1]}</li>`).join('')}</ul>`) + contact(L);
  if (route === 'law-firms') return panel('raklaw', `<h1>Law firm websites that earn trust first</h1><p class="lead">Websites, SEO and CRM for solicitors, because good clients check you online before they call.</p><div class="acts"><a class="btn" href="#contact" data-to="contact">Get a law firm quote</a><a class="link" href="#more" data-to="more">See what you get</a></div>`)
      + panel('raklaw~', `<h2>What your firm gets</h2><ul class="gets">${LAW.gets.map(g => `<li><b>${g[0]}</b>${g[1]}</li>`).join('')}</ul>`, 'id="more"')
      + panel('mehta', `<h2>Two firms, two countries</h2><p class="lead">For RakLAW Solicitors, by Tower Bridge, we look after SEO, web development and CRM. For Mehta Lawyers, in India, we look after the website, database and SEO.</p><blockquote><p>${CLIENTS[3].q[0]}</p><footer>${CLIENTS[3].q[1]}</footer></blockquote>`)
      + panel('mehta~', `<h2>Questions law firms ask</h2><div class="faq">${LAW.faq.map(f => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div><p class="lead">See also <a href="${L('websites')}">web design</a>, <a href="${L('seo')}">SEO services</a> and <a href="${L('google-ads')}">Google Ads management</a>.</p>`)
      + contact(L, 'h2', { cta:'Get a law firm quote' });
  if (route === 'contact') return contact(L, 'h1');
  if (route === 'privacy') return panel('about', `<h1>Privacy</h1><div class="prose">
      <p>This page explains what Sorted Solutions Ltd, London, does with information you give us through this website.</p>
      <h2>What we collect</h2><p>Only what you type into the enquiry form: your business name, email, phone number if you add it, the services you’re interested in and your message. If you type a business name on the homepage, it stays in your browser unless you send an enquiry.</p>
      <h2>Why</h2><p>To reply to you and, if you ask us to, prepare a proposal. Our legal basis is our legitimate interest in answering enquiries, or taking steps you’ve asked for before a contract. We don’t sell your details or add you to a mailing list.</p>
      <h2>Who handles it</h2><p>FormSubmit delivers the form to our inbox, Google (Gmail) hosts that inbox, and Cloudflare hosts this website. They may process data outside the UK.</p>
      <h2>How long we keep it</h2><p>For as long as we need it to deal with your enquiry or work with you. Ask us to delete it sooner and we will, unless the law says we must keep it.</p>
      <h2>Cookies</h2><p>This website sets no advertising or analytics cookies.</p>
      <h2>Your rights</h2><p>You can ask for a copy of your information, or ask us to correct or delete it. Email <a href="mailto:${SITE.email}">${SITE.email}</a>. If you’re unhappy with our answer, you can complain to the Information Commissioner’s Office at ico.org.uk.</p>
      <h2>Company details</h2><p>Sorted Solutions Ltd. Registered office: 14 Beton Apartments, Wembley Park, HA9 0SL.</p>
      <p>Last updated January 2027.</p></div>`);
  return panel('process', `<h1>Wrong door.</h1><p class="lead">That page isn’t on this street. Head back and pick what you need.</p><div class="acts"><a class="btn" href="${L('')}">Back to the start</a></div>`);
}
export const footer = L => `<div class="fcols"><div><h2>Services</h2><ul>${SERVICES.map(s => `<li><a href="${L(s.id)}">${e(s.name)}</a></li>`).join('')}</ul></div>
  <div><h2>Studio</h2><ul>${[['work','Work'],['law-firms','For law firms'],['process','Process'],['about','About'],['contact','Contact'],['privacy','Privacy']].map(([r,n]) => `<li><a href="${L(r)}">${n}</a></li>`).join('')}</ul></div>
  <div><h2>Talk to us</h2><ul><li><a href="tel:${SITE.tel}">${SITE.phone}</a></li><li><a href="mailto:${SITE.email}">${SITE.email}</a></li><li>London, UK</li><li>Monday to Friday</li></ul></div></div><p class="legal">© 2027 Sorted Solutions Ltd</p>`;
export const header = (L, logo) => `<a class="logo" href="${L('')}" aria-label="Sorted Solutions, home">${logo}<span>Sorted Solutions</span></a>
  <nav aria-label="Main"><a href="${L('')}">Services</a><a href="${L('work')}">Work</a><a href="${L('process')}">Process</a><a href="${L('about')}">About</a></nav>
  <a class="btn small" href="${L('contact')}">Get a quote</a><button id="menu-btn" type="button" aria-expanded="false" aria-controls="sheet">Menu</button>`;
export const dock = L => `<a class="btn" href="${L('contact')}">Get a quote</a>`;
export const sheet = L => `<ul class="big">${SERVICES.map(s => `<li><a href="${L(s.id)}">${e(s.name)}</a></li>`).join('')}</ul><ul>${[['work','Work'],['law-firms','For law firms'],['process','Process'],['about','About'],['contact','Get a quote']].map(([r,n]) => `<li><a href="${L(r)}">${n}</a></li>`).join('')}</ul>`;
