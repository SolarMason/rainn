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

  let scrollY = 0;
  const openMenu = () => {
    scrollY = window.scrollY;
    nav.classList.add('open');
    nav.setAttribute('aria-hidden','false');
    btn.setAttribute('aria-expanded','true');
    document.body.classList.add('menu-open');
    document.body.style.top = -scrollY + 'px';
  };
  const closeMenu = () => {
    nav.classList.remove('open');
    nav.setAttribute('aria-hidden','true');
    btn.setAttribute('aria-expanded','false');
    document.body.classList.remove('menu-open');
    document.body.style.top = '';
    window.scrollTo(0, scrollY);
  };
  const toggleMenu = () => nav.classList.contains('open') ? closeMenu() : openMenu();

  btn.addEventListener('click', e => { e.preventDefault(); toggleMenu(); });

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

/* ============================================================
   QUOTE CALCULATOR
   ============================================================ */
const PRICING = {
  // Residential — Standard (Whole Home) [one-time, weekly/biweekly, monthly]
  standard:{
    studio:[185,149,155],
    br1   :[235,189,199],
    br2   :[285,229,239],
    br3   :[365,289,305],
    br4   :[445,359,375],
    br5   :null,
  },
  // Deep Clean [standard, as first visit on a plan]
  deep:{
    studio:[315,249],
    br1:[385,309],
    br2:[465,375],
    br3:[565,455],
    br4:[685,549],
    br5:null,
  },
  // Move-in/out [standard, 4+/yr volume]
  move:{
    studio:[305,275],
    br1:[365,329],
    br2:[445,399],
    br3:[545,489],
    br4:[665,599],
    br5:null,
  },
  // Airbnb turnover [single, host plan]
  airbnb:{
    studio:[135,115],
    br1:[165,129],
    br2:[215,169],
    br3:[285,229],
    br4:[355,289],
    br5:null,
  },
  // Commercial [one-time, weekly contract, 2-5x weekly contract]
  commercial:{
    sqft1000:[225,179,159],
    sqft2500:[385,309,279],
    sqft5000:[595,479,429],
    sqft10k :null,
    sqft10kp:null,
  },
  // Add-ons — Kitchen [standard, on-a-plan]
  addons:{
    fridge      :{label:'Inside refrigerator', std:65, plan:49},
    oven        :{label:'Inside oven', std:70, plan:55},
    freezer     :{label:'Inside freezer', std:45, plan:35},
    cabFront    :{label:'Cabinet fronts', std:65, plan:49},
    cabInt      :{label:'Cabinet interiors (emptied)', std:85, plan:69},
    hood        :{label:'Range hood & filter degrease', std:55, plan:45},
    dishes      :{label:'Dishwashing / put-away', std:35, plan:29},
    baseboards  :{label:'Baseboards (whole home)', std:60, plan:49},
    doors       :{label:'Interior doors & frames', std:45, plan:35},
    walls       :{label:'Wall spot-washing', std:50, plan:40},
    vents       :{label:'Vents & registers', std:40, plan:32},
    laundry     :{label:'Laundry (wash/dry/fold, per load)', std:45, plan:35},
    petHair     :{label:'Pet hair removal treatment', std:75, plan:59},
    petOdor     :{label:'Pet odor treatment', std:85, plan:69},
    sanitize    :{label:'High-touch sanitization', std:95, plan:75},
  },
  // Per-unit add-ons (quantity)
  qtyAddons:{
    windows     :{label:'Interior windows', std:12, plan:10, unit:'window'},
    fans        :{label:'Ceiling fans', std:18, plan:15, unit:'fan'},
    blinds      :{label:'Blinds', std:15, plan:12, unit:'set'},
  },
  // Airbnb host add-ons (fixed price, plan discount doesn't apply)
  airbnbAddons:{
    laundryOn  :{label:'Laundry — on-site', price:45},
    laundryOff :{label:'Laundry — off-site pickup', price:65},
    restock    :{label:'Consumables restocking', price:35},
    hottub     :{label:'Hot tub visual inspection', price:20},
    walkthrough:{label:'Property walkthrough (owner check)', price:30},
  },
  // Commercial add-ons
  commAddons:{
    windows:{label:'Interior window cleaning', price:10, unit:'window'},
    restroom:{label:'Restroom deep sanitization', price:95, unit:'restroom'},
    breakroom:{label:'Break room / kitchenette detail', price:75},
  },
  // Frequency discount labels
  freqCol:{once:0, weekly:1, biweekly:1, monthly:2},
  freqLabel:{once:'One-time', weekly:'Weekly recurring', biweekly:'Biweekly recurring', monthly:'Monthly recurring'},
  bedroomLabel:{studio:'Studio / 1 Bath',br1:'1 Bedroom',br2:'2 Bedroom',br3:'3 Bedroom',br4:'4 Bedroom',br5:'5+ Bedroom / Estate'},
  sqftLabel:{sqft1000:'Under 1,000 sq ft',sqft2500:'1,000 – 2,500 sq ft',sqft5000:'2,500 – 5,000 sq ft',sqft10k:'5,000 – 10,000 sq ft',sqft10kp:'Over 10,000 sq ft'},
};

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
  contact:{name:'',email:'',phone:'',address:'',date:'',notes:''},
};

const PHONE_DISPLAY = '570.468.4396';
const PHONE_TEL = '+15704684396';
const QUOTE_EMAIL = 'aresivan15@icloud.com';
const EMERGENCY_RATE = 0.25;

/* ---- Panel definitions ---- */
const stepTitles = ['Service','Property','Frequency','Add-ons','Contact'];

/* ---- Helpers ---- */
const $ = (s,c=document)=>c.querySelector(s);
const $$ = (s,c=document)=>Array.from(c.querySelectorAll(s));

function renderSteps(){
  const wrap = $('#qsteps'); if(!wrap) return;
  wrap.innerHTML = stepTitles.map((t,i)=>{
    let cls = 'qstep';
    if(i===state.step) cls+=' active';
    else if(i<state.step) cls+=' done';
    return `<div class="${cls}"${i===state.step?' aria-current="step"':''}>${i+1}. ${t}</div>`;
  }).join('');
  // Keep the current step visible when the row of steps scrolls sideways on phones.
  const cur = $('.qstep.active', wrap);
  if(cur) wrap.scrollLeft = Math.max(0, cur.offsetLeft - wrap.offsetLeft - 16);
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

/* Plain-text version of the quote, used for the email and the copy button. */
function buildQuoteText(){
  const c = state.contact;
  const {base,label,then,addons,total} = calcTotal();
  const svcName = {residential:'Home cleaning', airbnb:'Airbnb turnover', commercial:'Business cleaning'}[state.service] || state.service;
  return [
    'Hi Rainns Management — I would like to request the following service:',
    '',
    `Service: ${svcName}${label?' ('+label+')':''}`,
    `Plan: ${planLabel()}`,
    base===null ? 'Base: Requires a walkthrough / custom quote.' : `Base price: ${fmt(base)}`,
    ...addons.map(a=>`  + ${a.label} — ${fmt(a.price)}`),
    total ? `Estimated total: ${fmt(total)}${then?' (first visit)':''}` : '',
    then ? `Following visits: ${fmt(then)} each` : '',
    '',
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `Email: ${c.email}`,
    c.address ? `Address: ${c.address}` : '',
    c.date ? `Preferred date: ${c.date}` : '',
    c.notes ? `Notes: ${c.notes}` : '',
  ].filter((l,i,arr)=> l!=='' || (i>0 && arr[i-1]!=='')).join('\n').trim();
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

  // Contact fields
  ['name','email','phone','address','date','notes'].forEach(k=>{
    const el = $('#f_'+k); if(!el) return;
    state.contact[k] = el.value;
    el.addEventListener('input',()=>{ state.contact[k]=el.value; el.classList.remove('invalid'); });
  });
  // No past dates
  const dateEl = $('#f_date');
  if(dateEl){
    const d = new Date();
    dateEl.min = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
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
    if(c.phone.replace(/\D/g,'').length < 10) bad.push(['phone','a 10-digit phone number']);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) bad.push(['email','a valid email address']);
    if(bad.length){
      bad.forEach(([k])=>$('#f_'+k).classList.add('invalid'));
      showError('Please add ' + bad.map(b=>b[1]).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' so we can send your quote.');
      $('#f_'+bad[0][0]).focus();
      return;
    }
    const text = buildQuoteText();
    const mailto = `mailto:${QUOTE_EMAIL}?subject=${encodeURIComponent('Cleaning quote request — '+c.name.trim())}&body=${encodeURIComponent(text)}`;

    // Show the quote on the page too, so it is never lost if no email app opens.
    const done = $('#quoteDone');
    if(done){
      $('#quoteText').textContent = text;
      $('#quoteMail').href = mailto;
      done.classList.remove('hidden');
      done.scrollIntoView({behavior:'smooth',block:'center'});
    }
    window.location.href = mailto;
  });

  // Copy button on the confirmation box
  const copyBtn = $('#quoteCopy');
  if(copyBtn) copyBtn.addEventListener('click', async ()=>{
    const text = $('#quoteText').textContent;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch(err){
      const r = document.createRange(); r.selectNodeContents($('#quoteText'));
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { ok = document.execCommand('copy'); } catch(e2){ ok = false; }
    }
    copyBtn.textContent = ok ? 'Copied ✓' : 'Select the text above and copy';
    setTimeout(()=>{ copyBtn.textContent = 'Copy quote'; }, 2500);
  });
}

document.addEventListener('DOMContentLoaded', initQuote);

/* Current year in footer */
document.addEventListener('DOMContentLoaded',()=>{
  const y = document.getElementById('yr'); if(y) y.textContent = new Date().getFullYear();
});
