/* ============================================================
   RAINNS MANAGEMENT — Owner page: change prices, mark days full
   No server. Saving writes assets/data.js and assets/schedule.json
   straight to this website's GitHub repository, which republishes
   the site. GitHub only accepts that with an access key, so the key
   is entered ONCE (by whoever manages the GitHub account), locked
   with the owner's password, and stored on the website in that
   locked form (assets/owner-key.json). From then on the owner signs
   in on any device with the password alone. The password itself is
   never stored anywhere.
   ============================================================ */
(function(){
  const REPO = 'SolarMason/rainn';
  const BRANCH = 'main';
  const API = 'https://api.github.com';
  const STORE = 'rainns.owner.v1';
  const FILES = {data:'assets/data.js', schedule:'assets/schedule.json'};
  const KEYFILE = 'assets/owner-key.json';

  const $ = (s,c=document)=>c.querySelector(s);
  const $$ = (s,c=document)=>Array.from(c.querySelectorAll(s));
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt = n => '$' + Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
  const show = (el, on) => el.classList.toggle('hidden', !on);
  const fail = (el, msg) => { el.textContent = msg; show(el, !!msg); };

  /* ---------- Bytes / text ---------- */
  const b64 = bytes => { let s = ''; new Uint8Array(bytes).forEach(b => s += String.fromCharCode(b)); return btoa(s); };
  const unb64 = str => Uint8Array.from(atob(str.replace(/\s/g,'')), ch => ch.charCodeAt(0));
  const utf8 = t => new TextEncoder().encode(t);
  const text = bytes => new TextDecoder().decode(bytes);

  /* ---------- Lock the access key with the password (AES-GCM, key from PBKDF2) ---------- */
  const ROUNDS = 600000;
  async function keyFrom(password, salt){
    const base = await crypto.subtle.importKey('raw', utf8(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:ROUNDS, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  }
  async function seal(secret, password){
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const box = await crypto.subtle.encrypt({name:'AES-GCM', iv}, await keyFrom(password, salt), utf8(secret));
    return {v:1, s:b64(salt), i:b64(iv), c:b64(box)};
  }
  async function unseal(saved, password){
    const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(saved.i)}, await keyFrom(password, unb64(saved.s)), unb64(saved.c));
    return text(plain);   // throws if the password is wrong
  }
  const localSaved = () => { try { const v = JSON.parse(localStorage.getItem(STORE)); return v && v.c ? v : null; } catch(e){ return null; } };
  // The locked key published with the website wins over an older copy left on this device.
  let sealed = null;
  async function findSealed(){
    try { const r = await fetch(KEYFILE + '?t=' + Date.now(), {cache:'no-store'}); if(r.ok){ const v = await r.json(); if(v && v.c) return v; } } catch(e){}
    return localSaved();
  }

  /* ---------- GitHub ---------- */
  let token = '';
  async function gh(path, opts){
    const res = await fetch(API + path, Object.assign({}, opts, {
      headers:Object.assign({'Accept':'application/vnd.github+json', 'Authorization':'Bearer ' + token, 'X-GitHub-Api-Version':'2022-11-28'}, opts && opts.body ? {'Content-Type':'application/json'} : {}),
      cache:'no-store',
    }));
    if(!res.ok){ const e = new Error('GitHub ' + res.status); e.status = res.status; throw e; }
    return res.json();
  }
  const explain = e => !navigator.onLine ? 'You appear to be offline. Check your connection and try again.'
    : e.status === 401 ? 'The access key was not accepted — it may have expired. Set up sign-in again with a new key.'
    : e.status === 403 || e.status === 404 ? 'This access key is not allowed to change the website. It needs “Contents: Read and write” on ' + REPO + '.'
    : e.status === 409 || e.status === 422 ? 'The prices were changed somewhere else while you were editing. Reload this page and make your changes again.'
    : 'Something went wrong talking to GitHub (' + (e.status || e.message) + '). Nothing was changed — please try again.';
  const getFile = async path => { const j = await gh(`/repos/${REPO}/contents/${path}?ref=${BRANCH}`); return {sha:j.sha, body:text(unb64(j.content))}; };
  const putFile = async (path, body, sha, message) => (await gh(`/repos/${REPO}/contents/${path}`, {method:'PUT', body:JSON.stringify({message, content:b64(utf8(body)), sha, branch:BRANCH})})).content.sha;

  /* ---------- Views ---------- */
  const views = {login:$('#viewLogin'), setup:$('#viewSetup'), editor:$('#viewEditor')};
  function go(name){
    Object.entries(views).forEach(([k,el]) => show(el, k === name));
    show($('#lockBtn'), name === 'editor');
    if(name !== 'editor') show($('#saveBar'), false);
    window.scrollTo(0,0);
    const first = views[name].querySelector('input'); if(first && name !== 'editor') first.focus();
  }
  if(!window.crypto || !crypto.subtle){
    go('setup'); fail($('#setupErr'), 'This browser cannot lock the key safely. Open this page over https in a current browser.');
    $('#setupForm').querySelector('button').disabled = true; return;
  }

  /* ---------- Sign in ---------- */
  let tries = 0;
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); const err = $('#loginErr'); fail(err, '');
    const saved = sealed; if(!saved){ go('setup'); return; }
    btn.disabled = true; btn.textContent = 'Checking…';
    try {
      await new Promise(r => setTimeout(r, Math.min(tries, 5) * 800));   // slow down repeated guesses
      token = await unseal(saved, $('#loginPass').value);
      tries = 0; $('#loginPass').value = '';
      await openEditor();
    } catch(ex){
      if(ex.status){ fail(err, explain(ex)); }
      else { tries++; fail(err, 'That password is not right.'); $('#loginPass').select(); }
    } finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  });
  let resetArmed = false;
  $('#resetBtn').addEventListener('click', () => {
    const b = $('#resetBtn');
    if(!resetArmed){ resetArmed = true; b.textContent = 'Tap again to set up again (needs the website access key)'; setTimeout(()=>{ resetArmed = false; b.textContent = 'Forgot the password, or setting up again?'; }, 5000); return; }
    resetArmed = false; b.textContent = 'Forgot the password, or setting up again?'; token = ''; go('setup');
  });

  /* ---------- First-time set-up ---------- */
  $('#setupForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); const err = $('#setupErr'); fail(err, '');
    const key = $('#setupKey').value.trim(), p1 = $('#setupPass').value, p2 = $('#setupPass2').value;
    if(!key){ fail(err, 'Paste the website access key.'); return; }
    if(p1.length < 8){ fail(err, 'Choose a password of at least 8 characters.'); return; }
    if(p1 !== p2){ fail(err, 'The two passwords do not match.'); return; }
    btn.disabled = true; btn.textContent = 'Checking the key…';
    try {
      token = key;
      const repo = await gh(`/repos/${REPO}`);
      if(!(repo.permissions && repo.permissions.push)){ const x = new Error('no push'); x.status = 403; throw x; }
      const box = await seal(key, p1);
      // Publish the locked key with the website, so every device can sign in with the password alone.
      btn.textContent = 'Saving…';
      let sha; try { sha = (await gh(`/repos/${REPO}/contents/${KEYFILE}?ref=${BRANCH}`)).sha; } catch(ex){ if(ex.status !== 404) throw ex; }
      await putFile(KEYFILE, JSON.stringify(box) + '\n', sha, 'Set up owner sign-in');
      sealed = box;
      try { localStorage.setItem(STORE, JSON.stringify(box)); } catch(ex){}
      e.target.reset();
      await openEditor();
    } catch(ex){ token = ''; fail(err, ex.status ? explain(ex) : 'Could not save on this device (' + ex.message + ').'); }
    finally { btn.disabled = false; btn.textContent = 'Save and sign in'; }
  });

  $('#lockBtn').addEventListener('click', () => { token = ''; state = null; $('#editorBody').innerHTML = ''; go(sealed ? 'login' : 'setup'); });

  /* ---------- Editor ---------- */
  let state = null;   // {SITE, PRICING, base:{prices, booked, note}, sha:{data, schedule}, booked:Set, note}

  const BED = ['studio','br1','br2','br3','br4','br5'];
  const SQFT = ['sqft1000','sqft2500','sqft5000','sqft10k','sqft10kp'];
  function tables(P){
    const rowsOf = (table, keys, labels, n) => keys.map(k => ({label:labels[k], paths:table[k] ? Array.from({length:n}, (_,i)=>`${k}.${i}`) : null}));
    const named = (table, fields) => Object.keys(table).map(k => ({label:table[k].label + (table[k].unit ? ` (per ${table[k].unit})` : ''), paths:fields.map(f=>`${k}.${f}`)}));
    return [
      {group:'Home cleaning', title:'Standard clean', root:'standard', cols:['One-time','Weekly / biweekly','Monthly'], rows:rowsOf(P.standard, BED, P.bedroomLabel, 3)},
      {title:'Deep clean', root:'deep', cols:['One-time','First visit on a plan'], rows:rowsOf(P.deep, BED, P.bedroomLabel, 2)},
      {title:'Move-in / move-out', root:'move', cols:['One-time','Volume (4+ a year)'], rows:rowsOf(P.move, BED, P.bedroomLabel, 2)},
      {group:'Airbnb', title:'Guest turnover', root:'airbnb', cols:['Single','Host Plan'], rows:rowsOf(P.airbnb, BED, P.bedroomLabel, 2)},
      {title:'Host add-ons', root:'airbnbAddons', cols:['Price'], rows:named(P.airbnbAddons, ['price'])},
      {group:'Business', title:'Office & retail', root:'commercial', cols:['One-time','Weekly contract','2–5× weekly'], rows:rowsOf(P.commercial, SQFT, P.sqftLabel, 3)},
      {title:'Business add-ons', root:'commAddons', cols:['Price'], rows:named(P.commAddons, ['price'])},
      {group:'Home add-ons', title:'Flat price', root:'addons', cols:['One-time','On a plan'], rows:named(P.addons, ['std','plan'])},
      {title:'Priced each', root:'qtyAddons', cols:['One-time','On a plan'], rows:named(P.qtyAddons, ['std','plan'])},
    ];
  }
  const getP = (P, path) => path.split('.').reduce((o,k)=>(o == null ? o : o[k]), P);
  const setP = (P, path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o,k)=>o[k], P)[last] = v; };

  async function openEditor(){
    const [d, s] = await Promise.all([getFile(FILES.data), getFile(FILES.schedule)]);
    // data.js is this website's own file; read SITE and PRICING out of it.
    const parsed = new Function(d.body + '\n;return {SITE:SITE, PRICING:PRICING};')();
    let sched = {}; try { sched = JSON.parse(s.body) || {}; } catch(e){}
    const booked = (sched.booked || []).filter(t => /^\d{4}-\d{2}-\d{2}$/.test(t));
    state = {SITE:parsed.SITE, PRICING:parsed.PRICING, sha:{data:d.sha, schedule:s.sha},
             base:{prices:JSON.stringify(parsed.PRICING), booked:booked.slice().sort(), note:sched.note || ''},
             booked:new Set(booked), note:sched.note || ''};
    render(); go('editor'); refresh();
  }

  function render(){
    const P = state.PRICING;
    $('#editorBody').innerHTML = tables(P).map(t => {
      const head = `<div class="pe-row pe-head" style="--n:${t.cols.length}"><span></span>${t.cols.map(c=>`<span>${esc(c)}</span>`).join('')}</div>`;
      const rows = t.rows.map(r => `<div class="pe-row" style="--n:${t.cols.length}"><span class="pe-label">${esc(r.label)}</span>`
        + (r.paths ? r.paths.map((p,i) => { const full = t.root + '.' + p; return `<label class="pe-cell"><span class="pe-col">${esc(t.cols[i])}</span><span class="pe-in"><i>$</i><input type="number" inputmode="numeric" min="1" max="9999" step="1" data-path="${esc(full)}" value="${esc(getP(P, full))}" aria-label="${esc(r.label + ' — ' + t.cols[i])}"></span><small class="pe-was"></small></label>`; }).join('')
                   : `<span class="pe-quote" style="grid-column:span ${t.cols.length}">Quoted by phone</span>`)
        + '</div>').join('');
      return (t.group ? `<h2 class="pe-group">${esc(t.group)}</h2>` : '') + `<span class="q-sub">${esc(t.title)}</span><div class="panel pe-table">${head}${rows}</div>`;
    }).join('');
    $('#dayNoteIn').value = state.note;
    const d = new Date(); $('#dayAdd').min = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    renderDays();
  }

  const prettyDay = iso => { const [y,m,d] = iso.split('-').map(Number); return new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'}); };
  function renderDays(){
    const days = [...state.booked].sort();
    $('#dayList').innerHTML = days.length ? days.map(t => `<span class="admin-day">${esc(prettyDay(t))}<button type="button" data-day="${t}" aria-label="Remove ${esc(prettyDay(t))}">×</button></span>`).join('')
      : '<p class="fine" style="text-align:left;margin:12px 0 0">No days are marked as full.</p>';
  }
  $('#dayAddBtn').addEventListener('click', () => { const v = $('#dayAdd').value; if(!v) return; state.booked.add(v); $('#dayAdd').value = ''; renderDays(); refresh(); });
  $('#dayList').addEventListener('click', e => { const b = e.target.closest('button[data-day]'); if(!b) return; state.booked.delete(b.dataset.day); renderDays(); refresh(); });
  $('#dayNoteIn').addEventListener('input', e => { state.note = e.target.value; refresh(); });

  /* Work out what changed and whether it can be published. */
  function changes(){
    const before = JSON.parse(state.base.prices); const list = []; let invalid = 0;
    $$('#editorBody input[data-path]').forEach(inp => {
      const was = getP(before, inp.dataset.path); const raw = inp.value.trim(); const now = Number(raw);
      const ok = raw !== '' && Number.isInteger(now) && now >= 1 && now <= 9999;
      const cell = inp.closest('.pe-cell');
      cell.classList.toggle('bad', !ok); cell.classList.toggle('changed', ok && now !== was);
      cell.querySelector('.pe-was').textContent = !ok ? 'Whole dollars, 1–9999' : now !== was ? 'was ' + fmt(was) : '';
      if(!ok) invalid++; else if(now !== was) list.push({path:inp.dataset.path, label:inp.getAttribute('aria-label'), was, now});
    });
    // A recurring/plan price above the one-time price is almost always a typo: point it out, do not block.
    const warn = [];
    $$('#editorBody .pe-row').forEach(row => {
      const ins = $$('input[data-path]', row); if(ins.length < 2) return;
      const first = Number(ins[0].value);
      if(ins.slice(1).some(i => Number(i.value) > first)) warn.push($('.pe-label', row).textContent);
      row.classList.toggle('warn', ins.slice(1).some(i => Number(i.value) > first));
    });
    const days = [...state.booked].sort();
    const schedChanged = JSON.stringify(days) !== JSON.stringify(state.base.booked) || state.note.trim() !== state.base.note;
    return {list, invalid, warn, days, schedChanged};
  }
  function refresh(){
    if(!state) return;
    const c = changes(); const any = c.list.length || c.schedChanged;
    show($('#saveBar'), any || c.invalid > 0);
    show($('#saveReview'), false); $('#publishBtn').textContent = 'Publish'; $('#publishBtn').dataset.step = '';
    $('#publishBtn').disabled = c.invalid > 0 || !any;
    $('#saveSummary').textContent = c.invalid ? `${c.invalid} price${c.invalid>1?'s need':' needs'} fixing before you can publish.`
      : [c.list.length ? `${c.list.length} price change${c.list.length>1?'s':''}` : '', c.schedChanged ? 'schedule change' : ''].filter(Boolean).join(' · ');
  }
  $('#editorBody').addEventListener('input', refresh);

  $('#discardBtn').addEventListener('click', () => {
    state.PRICING = JSON.parse(state.base.prices); state.booked = new Set(state.base.booked); state.note = state.base.note;
    render(); refresh();
  });

  /* The file the whole website reads its prices from. */
  function dataFile(SITE, PRICING){
    return `/* ============================================================
   RAINNS MANAGEMENT — the one place for prices and business details.
   The calculator, the pricing page, the booking text and the cleaner's
   job card all read from here. Prices are normally changed from the
   owner page (/admin.html). Last saved there: ${new Date().toISOString().slice(0,10)}.
   ============================================================ */
const SITE = ${JSON.stringify(SITE, null, 2)};

const PRICING = ${JSON.stringify(PRICING, null, 2)};

if (typeof module !== 'undefined') module.exports = { SITE, PRICING };
`;
  }

  $('#publishBtn').addEventListener('click', async () => {
    const btn = $('#publishBtn'); const c = changes(); const review = $('#saveReview');
    if(c.invalid || !(c.list.length || c.schedChanged)) return;
    // Step 1: show exactly what will change.
    if(btn.dataset.step !== 'confirm'){
      review.innerHTML = '<b>You are about to publish:</b><ul>'
        + c.list.map(x => `<li>${esc(x.label)}: ${fmt(x.was)} → <b>${fmt(x.now)}</b></li>`).join('')
        + (c.schedChanged ? `<li>Days marked full: ${c.days.length ? c.days.map(prettyDay).map(esc).join(', ') : 'none'}${state.note.trim() ? ' · note: “' + esc(state.note.trim()) + '”' : ''}</li>` : '')
        + '</ul>' + (c.warn.length ? `<p class="admin-warn">Check: a plan price is higher than the one-time price for ${esc(c.warn.join(', '))}.</p>` : '');
      show(review, true); btn.textContent = 'Yes, publish'; btn.dataset.step = 'confirm'; return;
    }
    // Step 2: write to the website.
    btn.disabled = true; btn.textContent = 'Publishing…';
    try {
      if(c.list.length){
        const P = JSON.parse(state.base.prices); c.list.forEach(x => setP(P, x.path, x.now));
        state.sha.data = await putFile(FILES.data, dataFile(state.SITE, P), state.sha.data, `Update prices from the owner page (${c.list.length} change${c.list.length>1?'s':''})`);
        state.PRICING = P; state.base.prices = JSON.stringify(P);
      }
      if(c.schedChanged){
        const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        const days = c.days.filter(t => t >= today); const note = state.note.trim();
        state.sha.schedule = await putFile(FILES.schedule, JSON.stringify({booked:days, note}, null, 2) + '\n', state.sha.schedule, 'Update booked days from the owner page');
        state.booked = new Set(days); state.base.booked = days; state.base.note = note; state.note = note;
      }
      render(); refresh();
      show($('#saveBar'), true); show(review, false);
      $('#saveSummary').textContent = 'Published ✓ The website updates in about a minute.';
      btn.textContent = 'Done'; btn.disabled = true;
    } catch(ex){
      review.innerHTML = `<p class="admin-warn">${esc(explain(ex))}</p>`; show(review, true);
      btn.disabled = false; btn.textContent = 'Try again'; btn.dataset.step = 'confirm';
    }
  });

  // Leaving with unpublished changes: let the browser ask first.
  window.addEventListener('beforeunload', e => { if(state && !$('#saveBar').classList.contains('hidden') && !$('#publishBtn').disabled){ e.preventDefault(); e.returnValue = ''; } });

  findSealed().then(v => { sealed = v; go(sealed ? 'login' : 'setup'); });
})();
