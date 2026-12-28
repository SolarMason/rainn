/* ============================================================
   RAINNS MANAGEMENT — Owner page: change prices, mark days full.
   The owner signs in with her password. The price service
   (worker/prices-worker.mjs) checks the password and keeps her
   changes; every page of the site reads them through assets/live.js.
   The password is never stored — it is held only while this page is open.
   ============================================================ */
(function(){
  const API = window.RAINN_LIVE.endpoint;
  const $ = (s,c=document)=>c.querySelector(s);
  const $$ = (s,c=document)=>Array.from(c.querySelectorAll(s));
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const fmt = n => '$' + Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
  const show = (el, on) => el.classList.toggle('hidden', !on);
  const fail = (el, msg) => { el.textContent = msg; show(el, !!msg); };

  /* ---------- Price service ---------- */
  let password = '';
  async function call(path, body){
    let res;
    try { res = await fetch(API + path, body ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)} : {cache:'no-store'}); }
    catch(e){ throw new Error(navigator.onLine === false ? 'You appear to be offline. Check your connection and try again.' : 'Could not reach the price service. Please try again in a moment.'); }
    let j = {}; try { j = await res.json(); } catch(e){}
    if(!res.ok) throw new Error(j.error || ('Something went wrong (' + res.status + '). Nothing was changed.'));
    return j;
  }

  /* ---------- Views ---------- */
  const views = {login:$('#viewLogin'), editor:$('#viewEditor')};
  function go(name){
    Object.entries(views).forEach(([k,el]) => show(el, k === name));
    show($('#lockBtn'), name === 'editor');
    if(name !== 'editor') show($('#saveBar'), false);
    window.scrollTo(0,0);
    if(name === 'login') $('#loginPass').focus();
  }

  /* ---------- Sign in ---------- */
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); const err = $('#loginErr'); fail(err, '');
    const pw = $('#loginPass').value;
    if(!pw){ fail(err, 'Type your password.'); return; }
    btn.disabled = true; btn.textContent = 'Checking…';
    try {
      await call('/check', {password:pw});
      password = pw; $('#loginPass').value = '';
      await openEditor();
    } catch(ex){ fail(err, ex.message); $('#loginPass').select(); }
    finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  });
  $('#lockBtn').addEventListener('click', () => { password = ''; state = null; $('#editorBody').innerHTML = ''; go('login'); });

  /* ---------- Editor ---------- */
  let state = null;   // {PRICING, base:{prices, booked, note}, booked:Set, note}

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

  // Current prices = the starting list (assets/data.js) with everything saved so far laid over it.
  function load(doc){
    const P = JSON.parse(JSON.stringify(window.RAINN_LIVE.base));
    Object.entries(doc.prices || {}).forEach(([path, v]) => { if(typeof getP(P, path) === 'number' && Number.isInteger(v)) setP(P, path, v); });
    const booked = (doc.booked || []).filter(t => /^\d{4}-\d{2}-\d{2}$/.test(t)).sort();
    state = {PRICING:P, base:{prices:JSON.stringify(P), booked, note:doc.note || ''}, booked:new Set(booked), note:doc.note || '', log:doc.log || []};
  }
  async function openEditor(){
    load(await call('/prices'));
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
    renderDays(); renderHistory();
  }

  function renderHistory(){
    const names = {}; $$('#editorBody input[data-path]').forEach(i => names[i.dataset.path] = i.getAttribute('aria-label'));
    const rows = (state.log || []).slice(0, 12).filter(l => names[l.key]);
    $('#history').innerHTML = rows.length ? '<span class="q-sub">Recent changes</span><div class="panel"><ul>' + rows.map(l => `<li>${esc(names[l.key])}: ${l.from == null ? 'starting price' : fmt(l.from)} → <b>${fmt(l.to)}</b> <small>${esc(new Date(l.at).toLocaleDateString('en-US',{month:'short',day:'numeric'}))}</small></li>`).join('') + '</ul></div>' : '';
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
    // Step 2: save. The service checks the password again with every save.
    btn.disabled = true; btn.textContent = 'Publishing…';
    try {
      const d = new Date(); const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const body = {password, changes:c.list.map(x => ({key:x.path, price:x.now}))};
      if(c.schedChanged){ body.booked = c.days.filter(t => t >= today); body.note = state.note.trim(); }
      load(await call('/save', body));
      render(); refresh();
      show($('#saveBar'), true); show(review, false);
      $('#saveSummary').textContent = 'Published ✓ The website now shows your changes.';
      btn.textContent = 'Done'; btn.disabled = true;
    } catch(ex){
      review.innerHTML = `<p class="admin-warn">${esc(ex.message)}</p>`; show(review, true);
      btn.disabled = false; btn.textContent = 'Try again'; btn.dataset.step = 'confirm';
    }
  });

  // Leaving with unpublished changes: let the browser ask first.
  window.addEventListener('beforeunload', e => { if(state && !$('#saveBar').classList.contains('hidden') && !$('#publishBtn').disabled){ e.preventDefault(); e.returnValue = ''; } });

  go('login');
})();
