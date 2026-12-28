/* ============================================================
   RAINNS MANAGEMENT — App logic
   - Mobile nav / mega-menu accessibility
   - Multi-step self-quote calculator with real pricing
   - No dependencies. Vanilla ES6.
   ============================================================ */

/* ---------- Mobile nav toggle ---------- */
(function(){
  const btn = document.getElementById('hamburger');
  const nav = document.getElementById('mobileNav');
  if(!btn || !nav) return;

  // Dimmed backdrop behind the sheet; tapping it closes the menu.
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  nav.parentNode.insertBefore(backdrop, nav);

  let scrollY = 0;
  const openMenu = () => {
    scrollY = window.scrollY;
    nav.classList.add('open');
    backdrop.classList.add('open');
    nav.setAttribute('aria-hidden','false');
    btn.setAttribute('aria-expanded','true');
    document.body.classList.add('menu-open');
    document.body.style.top = -scrollY + 'px';
  };
  const closeMenu = () => {
    if (!nav.classList.contains('open')) return;
    nav.classList.remove('open');
    backdrop.classList.remove('open');
    nav.setAttribute('aria-hidden','true');
    btn.setAttribute('aria-expanded','false');
    document.body.classList.remove('menu-open');
    document.body.style.top = '';
    window.scrollTo(0, scrollY);
  };
  const toggleMenu = () => nav.classList.contains('open') ? closeMenu() : openMenu();

  btn.addEventListener('click', e => { e.preventDefault(); toggleMenu(); });
  backdrop.addEventListener('click', closeMenu);

  // Close on link tap
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

  // Explicit close button inside the menu (if present)
  const closeBtn = nav.querySelector('.m-close');
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);

  // ESC key
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) closeMenu(); });

  // Close if user resizes past desktop breakpoint
  const mq = window.matchMedia('(min-width: 960px)');
  mq.addEventListener ? mq.addEventListener('change', e => { if (e.matches) closeMenu(); })
                      : mq.addListener(e => { if (e.matches) closeMenu(); });
})();

/* ---------- Desktop mega-menu (hover + click + keyboard, ESC closes) ---------- */
(function(){
  const items = document.querySelectorAll('.nav-item.has-mega');
  if (!items.length) return;
  const closeAll = ()=>items.forEach(i=>i.setAttribute('aria-expanded','false'));
  const openOnly = item => { closeAll(); item.setAttribute('aria-expanded','true'); };

  // Detect a touch-primary device (fine-tuned but not required for correctness).
  const isTouch = window.matchMedia('(hover:none), (pointer:coarse)').matches;

  items.forEach(item=>{
    const link = item.querySelector('.nav-link');

    // Click ALWAYS OPENS (never closes). Closing is handled by:
    //   • click outside .nav-item.has-mega
    //   • mouseleave (hover-capable devices)
    //   • ESC key
    // This avoids the classic "hover opened it, then my click closed it" bug on desktop.
    link.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      const wasOpen = item.getAttribute('aria-expanded') === 'true';
      if (wasOpen && isTouch) {
        // On touch, a second tap on the same trigger should close it.
        closeAll();
      } else {
        openOnly(item);
      }
    });

    // Keyboard: Enter/Space toggle, ArrowDown opens and focuses first item
    link.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const wasOpen = item.getAttribute('aria-expanded') === 'true';
        if (wasOpen) closeAll(); else openOnly(item);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        openOnly(item);
        const first = item.querySelector('.mega a');
        if (first) first.focus();
      }
    });

    // Hover open/close on pointer:fine devices; harmless on touch
    item.addEventListener('mouseenter', () => openOnly(item));
    item.addEventListener('mouseleave', () => item.setAttribute('aria-expanded','false'));
  });

  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-item.has-mega')) closeAll(); });
})();

/* ---------- Bottom tab bar on phones (Quote · Prices · Text · Call) ---------- */
(function(){
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const home = page === '' || page === 'index.html';
  const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const tabs = [
    {href: home ? '#quote' : 'index.html#quote', label:'Quote', on:home,
     d:'<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h2M13 12h2M9 16h2M13 16h2"/>'},
    {href:'pricing.html', label:'Prices', on:page==='pricing.html',
     d:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/>'},
    {href:`sms:+15704684396?&body=${encodeURIComponent("Hi Rainns Management — I'd like a cleaning quote.")}`, label:'Text',
     d:'<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.9 8.9 0 0 1-3.8-.9L3 20.5l1.7-4.6A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/>'},
    {href:'tel:+15704684396', label:'Call',
     d:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'},
  ];
  const bar = document.createElement('nav');
  bar.className = 'tabbar';
  bar.setAttribute('aria-label','Quick actions');
  bar.innerHTML = tabs.map(t=>`<a href="${t.href}"${t.on?' class="on" aria-current="page"':''}>${ico(t.d)}<span>${t.label}</span></a>`).join('');
  document.body.appendChild(bar);
})();

/* ============================================================
   QUOTE CALCULATOR
   ============================================================ */
// PRICING and SITE come from assets/data.js (loaded before this file).

const fmt = n => (typeof n === 'number') ? '$'+n.toLocaleString('en-US',{maximumFractionDigits:0}) : n;

/* ---- State ---- */
const state = {
  step:0,
  service:'',      // residential | airbnb | commercial
  type:'standard', // standard | deep | move  (residential only)
  bedrooms:'',     // studio | br1..br5
  size:'',         // sqft1000..sqft10kp
  frequency:'once',// once | weekly | biweekly | monthly  (residential standard/deep)
  volume:false,    // move-in/out: 4+ per year volume client
  addons:new Set(),
  qty:{windows:0,fans:0,blinds:0},
  airbnbAddons:new Set(),
  commAddons:new Set(),
  commQty:{windows:0,restroom:0},
  emergency:false, // airbnb same-day +25%
  hostPlan:false,  // airbnb host plan pricing
  contract:false,  // commercial contract vs one-time
  contractFreq:'weekly', // weekly | multi
  contact:{name:'',email:'',address:'',date:'',window:'any',entry:'',notes:''},
};

const PHONE_DISPLAY = SITE.phoneDisplay;
const PHONE_TEL = SITE.phoneTel;
const QUOTE_EMAIL = SITE.email;
const EMERGENCY_RATE = SITE.emergencyRate;
// Arrival windows inside working hours (Mon–Sat, 7am–7pm)
const WINDOWS = {any:'Any time', morning:'Morning 7–11am', midday:'Midday 11am–3pm', afternoon:'Afternoon 3–7pm'};
// "sms:number?&body=" is the form both iPhone and Android accept.
const smsHref = body => `sms:${PHONE_TEL}?&body=${encodeURIComponent(body)}`;
// Phones and Macs have a Messages app to hand the text to; other computers get copy/email instead.
const CAN_TEXT = /iPhone|iPad|iPod|Android|Mobile|Macintosh/i.test(navigator.userAgent);

/* ---- Panel definitions ---- */
const stepTitles = ['Service','Property','Frequency','Add-ons','Book by text'];

/* ---- Helpers ---- */
const $ = (s,c=document)=>c.querySelector(s);
const $$ = (s,c=document)=>Array.from(c.querySelectorAll(s));

function renderSteps(){
  const wrap = $('#qsteps'); if(!wrap) return;
  const n = state.step + 1, of = stepTitles.length;
  wrap.setAttribute('role','group');
  wrap.innerHTML = `<div class="qprog-top"><span>Step ${n} of ${of}</span><b>${stepTitles[state.step]}</b></div>`
    + `<div class="qbar" role="progressbar" aria-valuemin="1" aria-valuemax="${of}" aria-valuenow="${n}"><i style="width:${Math.round(n/of*100)}%"></i></div>`;
}

/* Inline validation message inside the current step (no browser pop-ups). */
function showError(msg){
  const panel = $$('.qpanel')[state.step]; if(!panel) return;
  let box = $('.qerror', panel);
  if(!box){
    box = document.createElement('div');
    box.className = 'qerror';
    box.setAttribute('role','alert');
    panel.insertBefore(box, $('.qnav', panel));
  }
  box.textContent = msg;
  box.classList.remove('hidden');
}
function clearError(){
  $$('.qerror').forEach(b=>b.classList.add('hidden'));
  $$('.field input.invalid').forEach(i=>i.classList.remove('invalid'));
}

/* Show only the controls that apply to the chosen service (and residential clean type). */
function syncVisibility(){
  $$('.svc-only').forEach(el=>{
    const services = el.dataset.for.split(',');
    const types = el.dataset.restype ? el.dataset.restype.split(',') : null;
    const show = services.includes(state.service) && (!types || types.includes(state.type));
    el.style.display = show ? '' : 'none';
  });
}

// scroll=true only when the visitor pressed Continue/Back — never on page load.
function showPanel(n, scroll){
  state.step = n;
  clearError();
  renderSteps();
  $$('.qpanel').forEach((p,i)=>p.classList.toggle('active', i===n));
  updateSummary();
  const q = $('#quoteWrap');
  if(scroll && q && window.innerWidth < 960) q.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ============================================================
   PRICING ENGINE
   ============================================================ */

/* Plan pricing on add-ons applies only with an active recurring home plan. */
function isOnPlan(){
  return state.service==='residential' && state.type!=='move' && state.frequency!=='once';
}

/* Human label for the chosen cadence — used in the summary badge and the emailed quote. */
function planLabel(){
  if(state.service==='residential'){
    if(state.type==='move') return state.volume ? 'Volume rate (4+ per year)' : 'One-time move clean';
    if(state.type==='deep' && state.frequency!=='once') return `Deep first visit, then ${PRICING.freqLabel[state.frequency].toLowerCase()}`;
    return PRICING.freqLabel[state.frequency];
  }
  if(state.service==='airbnb') return state.hostPlan ? 'Host Plan turnover' : 'Single turnover';
  if(state.service==='commercial') return state.contract ? (state.contractFreq==='multi' ? '2–5× weekly contract' : 'Weekly contract') : 'One-time visit';
  return '';
}

function calcBase(){
  const s = state.service;
  if(!s) return {base:0, label:''};

  if(s==='residential'){
    const table = PRICING[state.type];
    if(!table || !state.bedrooms) return {base:0,label:''};
    const row = table[state.bedrooms];
    const size = PRICING.bedroomLabel[state.bedrooms];
    if(!row) return {base:null, label:`${size} — Custom quote by phone`};
    if(state.type==='standard'){
      return {base:row[PRICING.freqCol[state.frequency]], label:`Standard clean · ${size}`};
    }
    if(state.type==='deep'){
      if(state.frequency==='once') return {base:row[0], label:`Deep clean · ${size}`};
      // Starting a plan: discounted deep clean first, standard recurring rate after that.
      const std = PRICING.standard[state.bedrooms];
      return {base:row[1], label:`Deep clean (first visit) · ${size}`,
              then: std ? std[PRICING.freqCol[state.frequency]] : null};
    }
    if(state.type==='move'){
      return {base:row[state.volume?1:0], label:`Move-in/out · ${size}${state.volume?' (volume rate)':''}`};
    }
  }

  if(s==='airbnb'){
    if(!state.bedrooms) return {base:0,label:''};
    const row = PRICING.airbnb[state.bedrooms];
    const size = PRICING.bedroomLabel[state.bedrooms];
    if(!row) return {base:null, label:`${size} — Custom quote by phone`};
    return {base: state.hostPlan ? row[1] : row[0], label:`Airbnb turnover · ${size}${state.hostPlan?' (Host Plan)':''}`};
  }

  if(s==='commercial'){
    if(!state.size) return {base:0,label:''};
    const row = PRICING.commercial[state.size];
    if(!row) return {base:null, label:`${PRICING.sqftLabel[state.size]} — Free walkthrough required`};
    let idx = 0;
    if(state.contract && state.contractFreq==='weekly') idx = 1;
    if(state.contract && state.contractFreq==='multi')  idx = 2;
    return {base:row[idx], label:`Commercial · ${PRICING.sqftLabel[state.size]}${state.contract?' (contract)':''}`};
  }
  return {base:0,label:''};
}

function calcAddons(){
  const lines = [];
  const onPlan = isOnPlan();

  if(state.service==='residential'){
    state.addons.forEach(k=>{
      const a = PRICING.addons[k]; if(!a) return;
      lines.push({label:a.label, price: onPlan ? a.plan : a.std});
    });
    Object.entries(state.qty).forEach(([k,q])=>{
      if(!q) return;
      const a = PRICING.qtyAddons[k]; if(!a) return;
      lines.push({label:`${a.label} × ${q}`, price:(onPlan ? a.plan : a.std)*q});
    });
  }
  if(state.service==='airbnb'){
    // Same-day surcharge is shown as its own line so the base rate stays recognisable.
    const {base} = calcBase();
    if(state.emergency && base) lines.push({label:'Same-day / emergency (+25%)', price:Math.round(base*EMERGENCY_RATE)});
    state.airbnbAddons.forEach(k=>{
      const a = PRICING.airbnbAddons[k]; if(!a) return;
      lines.push({label:a.label, price:a.price});
    });
  }
  if(state.service==='commercial'){
    state.commAddons.forEach(k=>{
      const a = PRICING.commAddons[k]; if(!a) return;
      if(a.unit) return; // handled by qty
      lines.push({label:a.label, price:a.price});
    });
    Object.entries(state.commQty).forEach(([k,q])=>{
      if(!q) return;
      const a = PRICING.commAddons[k]; if(!a) return;
      lines.push({label:`${a.label} × ${q}`, price:a.price*q});
    });
  }
  return lines;
}

function calcTotal(){
  const b = calcBase();
  const addons = calcAddons();
  return {...b, addons, total:(b.base||0) + addons.reduce((a,l)=>a+l.price,0)};
}

/* The add-on list shows the price this visitor will actually pay. */
function renderAddonPrices(){
  const onPlan = isOnPlan();
  $$('.addon-check').forEach(c=>{
    const a = PRICING.addons[c.value]; const cell = c.parentElement.querySelector('.c-price');
    if(!a || !cell) return;
    cell.innerHTML = onPlan ? `<s>${fmt(a.std)}</s>${fmt(a.plan)}` : `${fmt(a.std)}<small>${fmt(a.plan)} on a plan</small>`;
  });
  $$('.qty:not([data-group])').forEach(w=>{
    const a = PRICING.qtyAddons[w.dataset.key]; const note = w.parentElement.querySelector('.c-label small');
    if(!a || !note) return;
    const per = a.unit==='set' ? 'per set' : 'each';
    note.textContent = onPlan ? `${fmt(a.plan)} ${per} (plan rate)` : `${fmt(a.std)} ${per} · ${fmt(a.plan)} on a plan`;
  });
}

function updateSummary(){
  const {base,label,then,addons:addonLines,total} = calcTotal();
  renderAddonPrices();
  const sum = $('#summaryBody'); if(!sum) return;

  let html = '';
  const badge = planLabel();
  if(badge) html += `<div class="frequency-badge"><span>◆</span> ${badge}</div>`;

  if(!state.service){
    html += '<div class="empty">Choose a service to see live pricing.</div>';
  } else if(base===null){
    html += `<div class="line"><span class="l">${label}</span><span class="v">Quote</span></div>`;
    html += `<div class="empty">Call <a href="tel:${PHONE_TEL}">${PHONE_DISPLAY}</a> for a free walkthrough &amp; written quote.</div>`;
  } else {
    if(base>0) html += `<div class="line"><span class="l">${label}</span><span class="v">${fmt(base)}</span></div>`;
    else html += '<div class="empty">Pick a size to see your price.</div>';
    addonLines.forEach(l=> html += `<div class="line"><span class="l">${l.label}</span><span class="v">${fmt(l.price)}</span></div>`);
  }
  sum.innerHTML = html;

  // Total
  const tv = $('#totalValue');
  const tl = $('#totalLabel');
  const isRecur = isOnPlan() && state.type==='standard';
  if(tv && tl){
    if(base===null){
      tv.innerHTML = '<span style="font-size:1.4rem">Custom</span>';
      tl.textContent = 'Free walkthrough';
    } else if(total===0){
      tv.textContent = '$0';
      tl.textContent = 'Est. total';
    } else {
      tv.innerHTML = fmt(total) + (isRecur?'<small>/visit</small>':'');
      tl.textContent = isRecur ? 'Est. per-visit rate' : (then ? 'Est. first visit' : 'Estimated total');
    }
  }

  // Savings / follow-on note
  const disc = $('#discNote');
  if(disc){
    disc.textContent = '';
    if(isRecur && base){
      const save = PRICING.standard[state.bedrooms][0] - base;
      if(save>0) disc.textContent = `You save ${fmt(save)} per visit vs. one-time.`;
    }
    if(then && base){
      disc.textContent = `Then ${fmt(then)} per ${PRICING.freqLabel[state.frequency].replace(' recurring','').toLowerCase()} visit (plus any add-ons).`;
    }
    if(state.service==='airbnb' && state.hostPlan && base){
      const row = PRICING.airbnb[state.bedrooms];
      if(row){ const save = row[0]-row[1]; if(save>0) disc.textContent = `Host Plan saves ${fmt(save)} per turnover.`; }
    }
    if(state.service==='commercial' && state.contract && base){
      const row = PRICING.commercial[state.size];
      if(row){ const save = row[0]-base; if(save>0) disc.textContent = `Contract saves ${fmt(save)} per visit vs. one-time.`; }
    }
  }
}

/* Local YYYY-MM-DD → "Tue, Jan 5" (parsed as a local date, never UTC). */
function prettyDate(iso){
  const [y,m,d] = iso.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
}

/* Short reference so a text thread can be matched to a request. */
function quoteRef(){
  if(!state.ref){
    const d = new Date();
    state.ref = 'R' + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0') + '-' + Math.random().toString(36).slice(2,5).toUpperCase();
  }
  return state.ref;
}

/* Everything a cleaner needs for this job, packed into a link (no server: the details ride in the link itself). */
function jobLink(){
  const c = state.contact;
  const {base,label,then,addons,total} = calcTotal();
  const job = {r:quoteRef(), s:state.service, t:state.service==='residential' ? state.type : '', l:label, p:planLabel(),
    b:base, a:addons.map(a=>[a.label,a.price]), tot:total, th:then||0,
    d:c.date, w:c.window, ad:c.address.trim(), e:c.entry, n:c.name.trim(), o:c.notes.trim()};
  const bytes = new TextEncoder().encode(JSON.stringify(job));
  let bin = ''; bytes.forEach(x=>bin += String.fromCharCode(x));
  return SITE.url + 'job.html#' + btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

/* Calendar file for the requested visit (marked as awaiting confirmation). */
function calendarFile(){
  const c = state.contact; if(!c.date) return '';
  const ymd = c.date.replace(/-/g,'');
  const hours = {morning:['07','11'], midday:['11','15'], afternoon:['15','19']}[c.window];
  const next = (()=>{ const [y,m,d] = c.date.split('-').map(Number); const n = new Date(y,m-1,d+1);
    return `${n.getFullYear()}${String(n.getMonth()+1).padStart(2,'0')}${String(n.getDate()).padStart(2,'0')}`; })();
  const esc = t => String(t).replace(/([,;\\])/g,'\\$1').replace(/\n/g,'\\n');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Rainns Management//Booking//EN','BEGIN:VEVENT',
    `UID:${quoteRef()}@rainn.io`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').slice(0,15)}Z`,
    hours ? `DTSTART:${ymd}T${hours[0]}0000` : `DTSTART;VALUE=DATE:${ymd}`,
    hours ? `DTEND:${ymd}T${hours[1]}0000` : `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${esc('Rainns cleaning (requested — awaiting confirmation)')}`,
    `LOCATION:${esc(c.address.trim())}`,
    `DESCRIPTION:${esc('Requested through rainn.io, ref '+quoteRef()+'. Not confirmed until Rainns texts back. Questions: '+PHONE_DISPLAY)}`,
    'END:VEVENT','END:VCALENDAR'].join('\r\n');
}

/* The booking request as a text message — also used for copy and the email fallback. */
function buildQuoteText(withLink){
  const c = state.contact;
  const {base,label,then,addons,total} = calcTotal();
  const recurring = isOnPlan() && state.type==='standard';
  const lines = [
    `RAINNS BOOKING REQUEST · ${quoteRef()}`,
    label,
    `Plan: ${planLabel()}`,
    base===null ? 'Price: needs a free walkthrough' : `Base: ${fmt(base)}`,
    ...addons.map(a=>`+ ${a.label}: ${fmt(a.price)}`),
    total ? `Est. total: ${fmt(total)}${recurring?' per visit':''}${then?' first visit':''}` : null,
    then ? `Then ${fmt(then)} per visit` : null,
    '',
    `When: ${c.date ? prettyDate(c.date) : 'Flexible'} · ${WINDOWS[c.window] || WINDOWS.any}`,
    `Where: ${c.address.trim()}`,
    c.entry ? `Entry: ${c.entry}` : null,
    `Name: ${c.name.trim()}`,
    c.email.trim() ? `Email: ${c.email.trim()}` : null,
    c.notes.trim() ? `Notes: ${c.notes.trim()}` : null,
    withLink ? '' : null,
    withLink ? `Job details: ${jobLink()}` : null,
  ];
  return lines.filter(l=>l!==null).join('\n').trim();
}

/* ============================================================
   Event wiring
   ============================================================ */
function initQuote(){
  const root = $('#quoteWrap'); if(!root) return;

  // Start from what the form actually shows (browsers restore inputs on back/refresh).
  const checked = name => { const r = $(`input[name="${name}"]:checked`); return r ? r.value : ''; };
  state.service = checked('service');
  state.type = checked('restype') || 'standard';
  state.bedrooms = checked('bedrooms');
  state.size = checked('size');
  state.frequency = checked('frequency') || 'once';
  state.contractFreq = checked('contractFreq') || 'weekly';
  syncVisibility();

  showPanel(0, false);

  // Step 1: Service
  $$('input[name="service"]').forEach(r=>{
    r.addEventListener('change', ()=>{
      state.service = r.value;
      clearError();
      syncVisibility();
      updateSummary();
    });
  });

  // Residential type radios
  $$('input[name="restype"]').forEach(r=>{
    r.addEventListener('change',()=>{ state.type=r.value; syncVisibility(); updateSummary(); });
  });

  // Bedrooms
  $$('input[name="bedrooms"]').forEach(r=>{
    r.addEventListener('change',()=>{ state.bedrooms=r.value; clearError(); updateSummary(); });
  });

  // Sqft
  $$('input[name="size"]').forEach(r=>{
    r.addEventListener('change',()=>{ state.size=r.value; clearError(); updateSummary(); });
  });

  // Frequency
  $$('input[name="frequency"]').forEach(r=>{
    r.addEventListener('change',()=>{ state.frequency=r.value; updateSummary(); });
  });

  // Simple on/off choices
  const bindCheck = (id, key, after) => {
    const el = $('#'+id); if(!el) return;
    state[key] = el.checked;
    el.addEventListener('change',()=>{ state[key]=el.checked; if(after) after(); updateSummary(); });
  };
  bindCheck('volume','volume');
  bindCheck('hostPlan','hostPlan');
  bindCheck('emergency','emergency');
  // "Save …%" labels are worked out from the price list, so they stay true when prices change.
  const savingRange = (table, from, to) => {
    const pcts = Object.values(table).filter(Boolean).map(r => Math.round((r[from]-r[to])/r[from]*100));
    const lo = Math.min(...pcts), hi = Math.max(...pcts);
    return lo === hi ? `Save ${lo}%` : `Save ${lo}–${hi}%`;
  };
  const setSaving = (id, text) => { const el = $('#'+id); const cell = el && el.closest('.check').querySelector('.c-price'); if(cell) cell.textContent = text; };
  const refreshSavings = () => {
  setSaving('hostPlan', savingRange(PRICING.airbnb, 0, 1));
  setSaving('volume', savingRange(PRICING.move, 0, 1));
  setSaving('contract', (()=>{ const w = savingRange(PRICING.commercial,0,1).replace('Save ',''), m = savingRange(PRICING.commercial,0,2).replace('Save ','');
    return `Save ${w.split('–')[0].replace('%','')}–${m.split('–').pop()}`; })());
  };
  refreshSavings();
  const syncContract = () => { const w = $('#contractFreqWrap'); if(w) w.style.display = state.contract ? '' : 'none'; };
  bindCheck('contract','contract', syncContract);
  syncContract();

  $$('input[name="contractFreq"]').forEach(r=>{
    r.addEventListener('change',()=>{ state.contractFreq=r.value; updateSummary(); });
  });

  // Add-on tick boxes (home, Airbnb, business)
  const bindSet = (selector, set) => $$(selector).forEach(c=>{
    if(c.checked) set.add(c.value);
    c.addEventListener('change',()=>{
      if(c.checked) set.add(c.value); else set.delete(c.value);
      updateSummary();
    });
  });
  bindSet('.addon-check', state.addons);
  bindSet('.abnb-check', state.airbnbAddons);
  bindSet('.comm-check', state.commAddons);

  // Quantity add-ons
  $$('.qty').forEach(w=>{
    const key = w.dataset.key;
    const input = w.querySelector('input');
    const max = parseInt(input.max,10) || 99;
    const set = v => {
      v = Math.max(0, Math.min(max, parseInt(v,10)||0));
      input.value = v;
      if(w.dataset.group==='comm') state.commQty[key]=v; else state.qty[key]=v;
      updateSummary();
    };
    w.querySelector('.q-minus').addEventListener('click',()=>set(parseInt(input.value,10)-1));
    w.querySelector('.q-plus').addEventListener('click',()=>set((parseInt(input.value,10)||0)+1));
    input.addEventListener('change',()=>set(input.value));
    set(input.value);
  });

  // Booking details
  ['name','email','address','date','entry','notes'].forEach(k=>{
    const el = $('#f_'+k); if(!el) return;
    state.contact[k] = el.value;
    const upd = ()=>{ state.contact[k]=el.value; el.classList.remove('invalid'); };
    el.addEventListener('input',upd); el.addEventListener('change',upd);
  });
  state.contact.window = checked('window') || 'any';
  $$('input[name="window"]').forEach(r=>r.addEventListener('change',()=>{ state.contact.window=r.value; }));
  // No past dates
  const todayIso = (()=>{ const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
  const dateEl = $('#f_date');
  if(dateEl) dateEl.min = todayIso;

  // Open days: Sundays are closed, plus any day the owner has marked as full.
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const fromIso = t => { const [y,m,d] = t.split('-').map(Number); return new Date(y, m-1, d); };
  let bookedDays = new Set();
  const dayProblem = t => {
    if(t < todayIso) return 'That day has already passed';
    if(SITE.closedWeekdays.includes(fromIso(t).getDay())) return 'We clean Monday to Saturday';
    if(bookedDays.has(t)) return 'That day is fully booked';
    return '';
  };
  const nextOpenDays = (count, after) => {
    const out = []; const d = fromIso(after || todayIso);
    for(let i=0; i<90 && out.length<count; i++){ d.setDate(d.getDate()+1); if(!dayProblem(iso(d))) out.push(iso(d)); }
    return out;
  };
  const chips = $('#dayChips');
  const renderDayChips = () => {
    if(!chips) return;
    chips.innerHTML = nextOpenDays(7).map(t=>{
      const d = fromIso(t);
      return `<button type="button" class="day-chip${state.contact.date===t?' on':''}" data-day="${t}" aria-pressed="${state.contact.date===t}">`
        + `<small>${d.toLocaleDateString('en-US',{weekday:'short'})}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-US',{month:'short'})}</small></button>`;
    }).join('');
  };
  if(chips) chips.addEventListener('click', e=>{
    const b = e.target.closest('.day-chip'); if(!b) return;
    const pick = state.contact.date===b.dataset.day ? '' : b.dataset.day;   // tap again to clear
    dateEl.value = pick; state.contact.date = pick; dateEl.classList.remove('invalid'); clearError(); renderDayChips();
  });
  if(dateEl) dateEl.addEventListener('change', renderDayChips);
  renderDayChips();
  // Booked days and the note come from the owner page, through assets/live.js.
  const useLive = () => {
    const L = window.RAINN_LIVE || {};
    bookedDays = new Set((L.booked||[]).filter(t=>/^\d{4}-\d{2}-\d{2}$/.test(t)));
    renderDayChips();
    const note = $('#dayNote'); if(note){ note.textContent = L.note || ''; note.classList.toggle('hidden', !L.note); }
  };
  useLive();
  document.addEventListener('rainns:live', () => { useLive(); refreshSavings(); updateSummary(); });

  // Returning customer: offer the last booking again (kept on this device only).
  const LAST_KEY = 'rainns.lastBooking';
  const readLast = () => { try { return JSON.parse(localStorage.getItem(LAST_KEY)); } catch(e){ return null; } };
  const saveLast = () => { try {
    localStorage.setItem(LAST_KEY, JSON.stringify({
      service:state.service, type:state.type, bedrooms:state.bedrooms, size:state.size, frequency:state.frequency,
      volume:state.volume, hostPlan:state.hostPlan, emergency:state.emergency, contract:state.contract, contractFreq:state.contractFreq,
      addons:[...state.addons], airbnbAddons:[...state.airbnbAddons], commAddons:[...state.commAddons], qty:state.qty, commQty:state.commQty,
      contact:{name:state.contact.name, address:state.contact.address, entry:state.contact.entry, email:state.contact.email, window:state.contact.window},
      label:calcBase().label, at:Date.now()}));
  } catch(e){} };
  const applyLast = L => {
    const radio = (name,v) => { const r = v && $(`input[name="${name}"][value="${v}"]`); if(r){ r.checked = true; r.dispatchEvent(new Event('change',{bubbles:true})); } };
    const box = (el,on) => { if(el && el.checked !== !!on){ el.checked = !!on; el.dispatchEvent(new Event('change',{bubbles:true})); } };
    radio('service', L.service); radio('restype', L.type); radio('bedrooms', L.bedrooms); radio('size', L.size);
    radio('frequency', L.frequency); radio('contractFreq', L.contractFreq); radio('window', L.contact && L.contact.window);
    ['volume','hostPlan','emergency','contract'].forEach(k=>box($('#'+k), L[k]));
    $$('.addon-check').forEach(c=>box(c, (L.addons||[]).includes(c.value)));
    $$('.abnb-check').forEach(c=>box(c, (L.airbnbAddons||[]).includes(c.value)));
    $$('.comm-check').forEach(c=>box(c, (L.commAddons||[]).includes(c.value)));
    $$('.qty').forEach(w=>{ const src = w.dataset.group==='comm' ? L.commQty : L.qty; const i = w.querySelector('input');
      i.value = (src && src[w.dataset.key]) || 0; i.dispatchEvent(new Event('change',{bubbles:true})); });
    ['name','address','entry','email'].forEach(k=>{ const el = $('#f_'+k); if(el && L.contact){ el.value = L.contact[k] || ''; el.dispatchEvent(new Event('input',{bubbles:true})); } });
  };
  const rebook = $('#rebook'); const last = readLast();
  if(rebook && last && last.service){
    $('#rebookText').textContent = `${last.contact && last.contact.name ? 'Welcome back, '+last.contact.name.split(' ')[0]+'. ' : 'Welcome back. '}Book ${last.label ? '“'+last.label+'”' : 'the same clean'} again?`;
    rebook.classList.remove('hidden');
    $('#rebookYes').addEventListener('click',()=>{ applyLast(last); rebook.classList.add('hidden'); showPanel(stepTitles.length-1, true); });
    $('#rebookNo').addEventListener('click',()=>{ try { localStorage.removeItem(LAST_KEY); } catch(e){} rebook.classList.add('hidden'); });
  }

  // Navigation
  $$('.qnext').forEach(b=>b.addEventListener('click',()=>{
    const target = state.step+1;
    if(target>=stepTitles.length) return;
    if(state.step===0 && !state.service){ showError('Please choose a service to continue.'); return; }
    if(state.step===1){
      if(state.service==='residential' && !state.bedrooms){ showError('Please choose your home size.'); return; }
      if(state.service==='airbnb' && !state.bedrooms){ showError('Please choose the property size.'); return; }
      if(state.service==='commercial' && !state.size){ showError('Please choose the facility size.'); return; }
    }
    showPanel(target, true);
  }));
  $$('.qback').forEach(b=>b.addEventListener('click',()=>{ if(state.step>0) showPanel(state.step-1, true); }));

  // Submit
  const form = $('#quoteForm');
  if(form) form.addEventListener('submit', e=>{
    e.preventDefault();
    // Enter pressed on an earlier step: treat it as Continue.
    if(state.step < stepTitles.length-1){ const n = $$('.qpanel')[state.step].querySelector('.qnext'); if(n) n.click(); return; }
    clearError();
    const c = state.contact;
    const bad = [];
    if(!c.name.trim()) bad.push(['name','your name']);
    if(!c.address.trim()) bad.push(['address','the address or town']);
    if(c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) bad.push(['email','a valid email (or leave it blank)']);
    if(bad.length){
      bad.forEach(([k])=>$('#f_'+k).classList.add('invalid'));
      showError('Please add ' + bad.map(b=>b[1]).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.');
      $('#f_'+bad[0][0]).focus();
      return;
    }
    if(c.date){
      const why = dayProblem(c.date);
      if(why){
        const open = nextOpenDays(1, c.date > todayIso ? c.date : todayIso)[0];
        dateEl.classList.add('invalid');
        showError(`${why} — ${open ? 'the next opening is '+prettyDate(open)+'.' : 'please pick another day.'}`);
        dateEl.focus(); return;
      }
    }

    const text = buildQuoteText(false);          // shown on the page
    const full = buildQuoteText(true);           // sent: adds the job-details link for the cleaner
    const sms = smsHref(full);
    const mailto = `mailto:${QUOTE_EMAIL}?subject=${encodeURIComponent('Cleaning booking request — '+c.name.trim())}&body=${encodeURIComponent(full)}`;
    saveLast();

    // Always show the message on the page, so it is never lost if Messages does not open.
    const done = $('#quoteDone');
    $('#quoteText').textContent = text;
    done.dataset.full = full;
    const cal = $('#quoteCal'), ics = calendarFile();
    if(cal){
      cal.classList.toggle('hidden', !ics);
      if(ics){ if(cal.dataset.url) URL.revokeObjectURL(cal.dataset.url); cal.dataset.url = cal.href = URL.createObjectURL(new Blob([ics],{type:'text/calendar'})); }
    }
    $('#quoteSms').href = sms;
    $('#quoteMail').href = mailto;
    if(CAN_TEXT){
      $('#quoteDoneTitle').textContent = 'Press send in Messages';
      $('#quoteDoneMsg').textContent = "Your message is ready to send. We'll text back to confirm your day and arrival window.";
    } else {
      $('#quoteDoneTitle').textContent = `Text this to ${PHONE_DISPLAY}`;
      $('#quoteDoneMsg').textContent = "Copy the message and text it to us from your phone, or email it instead. We'll reply to confirm your day.";
      $('#quoteSms').classList.add('hidden');
    }
    done.classList.remove('hidden');
    done.scrollIntoView({behavior:'smooth',block:'start'});
    if(CAN_TEXT) window.location.href = sms;
  });

  // Copy button on the confirmation box
  const copyBtn = $('#quoteCopy');
  if(copyBtn) copyBtn.addEventListener('click', async ()=>{
    const text = $('#quoteDone').dataset.full || $('#quoteText').textContent;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch(err){
      const r = document.createRange(); r.selectNodeContents($('#quoteText'));
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { ok = document.execCommand('copy'); } catch(e2){ ok = false; }
    }
    copyBtn.textContent = ok ? 'Copied ✓' : 'Select the text above and copy';
    setTimeout(()=>{ copyBtn.textContent = 'Copy'; }, 2500);
  });
}

document.addEventListener('DOMContentLoaded', initQuote);

/* Current year in footer */
document.addEventListener('DOMContentLoaded',()=>{
  const y = document.getElementById('yr'); if(y) y.textContent = new Date().getFullYear();
});

/* Fill every price marked data-p="path" from PRICING (the deploy step writes the same numbers into the pages). */
function fillPrices(){
  document.querySelectorAll('[data-p]').forEach(el=>{
    const v = el.dataset.p.split('.').reduce((o,k)=>(o==null ? o : o[k]), PRICING);
    if(typeof v === 'number') el.textContent = fmt(v);
  });
}
document.addEventListener('DOMContentLoaded', fillPrices);
document.addEventListener('rainns:live', fillPrices);
