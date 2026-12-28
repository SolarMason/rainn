/* ============================================================
   RAINNS MANAGEMENT — Job card for the cleaner
   The booking text ends with a link to this page. Every detail of
   the job is inside that link, so there is no server and no login.
   Ticks are remembered on the phone that made them.
   ============================================================ */
(function(){
  const $ = (s,c=document)=>c.querySelector(s);
  const fmt = n => '$' + Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const WINDOWS = {any:'Any time', morning:'Morning 7–11am', midday:'Midday 11am–3pm', afternoon:'Afternoon 3–7pm'};

  /* ---- Read the job out of the link ---- */
  function readJob(){
    const raw = location.hash.slice(1);
    if(!raw) return null;
    try {
      const b64 = raw.replace(/-/g,'+').replace(/_/g,'/');
      const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
      const job = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))));
      return job && typeof job === 'object' && job.r ? job : null;
    } catch(e){ return null; }
  }
  const job = readJob();
  if(!job){ $('#jobEmpty').classList.remove('hidden'); return; }
  $('#job').classList.remove('hidden');

  const prettyDate = iso => {
    const [y,m,d] = String(iso).split('-').map(Number);
    return new Date(y, m-1, d).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  };
  const when = (job.d ? prettyDate(job.d) : 'Day to be agreed') + ' · ' + (WINDOWS[job.w] || WINDOWS.any);
  const first = (job.n || '').trim().split(/\s+/)[0] || 'there';

  /* ---- Header + facts ---- */
  document.title = `${job.r} — Job card`;
  $('#jobRef').textContent = `Booking ${job.r}`;
  $('#jobTitle').textContent = job.l || 'Cleaning';
  $('#jobPlan').textContent = job.p || '';

  const row = (label, value, href) => value ? `<div class="check job-fact"><span class="c-label"><small>${esc(label)}</small><br>${esc(value)}</span>${href ? `<a class="btn btn-glass btn-sm" href="${esc(href.url)}"${href.newTab ? ' target="_blank" rel="noopener"' : ''}>${esc(href.text)}</a>` : ''}</div>` : '';
  $('#jobFacts').innerHTML =
      row('When', when)
    + row('Where', job.ad, job.ad ? {url:'https://maps.apple.com/?q=' + encodeURIComponent(job.ad), text:'Directions', newTab:true} : null)
    + row('Customer', job.n)
    + row('Getting in', job.e)
    + row('Notes', job.o);

  /* ---- Price ---- */
  const lines = [];
  if(job.b) lines.push([job.l, job.b]);
  (job.a || []).forEach(a => lines.push(a));
  $('#jobLines').innerHTML = lines.length
    ? lines.map(([l,p]) => `<div class="line"><span class="l">${esc(l)}</span><span class="v">${fmt(p)}</span></div>`).join('')
    : '<div class="empty">Custom quote — price agreed after a walkthrough.</div>';
  $('#jobTotal').textContent = job.tot ? fmt(job.tot) : 'Quote';
  if(job.th){ $('#jobTotalLabel').textContent = 'First visit'; $('#jobThen').textContent = `Then ${fmt(job.th)} per visit`; }

  /* ---- Ready-made texts to the customer ---- */
  const store = {
    get(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
    set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
  };
  const KEY = 'rainns.job.' + job.r;
  const saved = store.get(KEY, {phone:'', ticks:{}});
  const phoneEl = $('#custPhone');
  phoneEl.value = saved.phone || '';

  const texts = {
    msgConfirm: `Hi ${first}, this is ${SITE.name}. You're confirmed for ${job.d ? prettyDate(job.d) : 'your clean'}${job.d ? ', ' + (WINDOWS[job.w] || WINDOWS.any).toLowerCase() : ''}.${job.tot ? ' Estimate: ' + fmt(job.tot) + '.' : ''} Reply here if anything changes. (Ref ${job.r})`,
    msgOmw: `Hi ${first}, ${SITE.name} here — we're on our way and should arrive in about 20 minutes.`,
    msgDone: `Hi ${first}, we're all done${job.ad ? ' at ' + job.ad : ''}. If we missed anything, tell us within 24 hours and we'll come back and fix it free. Thank you!${SITE.reviewUrl ? ' If you were happy, a quick review means a lot: ' + SITE.reviewUrl : ''}`,
  };
  const smsTo = (num, body) => `sms:${num}?&body=${encodeURIComponent(body)}`;
  function syncLinks(){
    const digits = phoneEl.value.replace(/\D/g,'');
    const num = digits.length === 10 ? '+1' + digits : digits.length === 11 && digits[0] === '1' ? '+' + digits : '';
    Object.entries(texts).forEach(([id, body]) => { $('#'+id).href = smsTo(num, body); });
  }
  phoneEl.addEventListener('input', ()=>{ saved.phone = phoneEl.value; store.set(KEY, saved); syncLinks(); });
  syncLinks();

  /* ---- Checklist: read from the public checklist page so there is one list to maintain ---- */
  const deep = job.t === 'deep' || job.t === 'move';
  const WANT = job.s === 'commercial' ? ['Office & Commercial','Bathrooms'] : ['Kitchen','Bathrooms','Bedrooms','Living Areas & Entryway'];
  const extra = [];
  if(job.s === 'airbnb') extra.push({title:'Guest turnover', items:['Photo inspection and condition report','Linens changed and beds staged','Guest damage report sent to the host','Rainns welcome card placed']});
  if(job.t === 'move') extra.push({title:'Move-in / move-out', items:['Inside every cabinet and drawer','Inside the oven and refrigerator','Closets emptied and wiped','Garage swept','Photos taken of every room']});
  if((job.a || []).length) extra.push({title:'Add-ons on this job', items:job.a.map(a => a[0])});

  const listEl = $('#jobChecklist');
  let total = 0;
  function progress(){
    const done = listEl.querySelectorAll('input:checked').length;
    $('#jobCount').textContent = total ? `${done} of ${total} done` : 'Checklist';
    $('#jobPct').textContent = total && done === total ? 'Complete ✓' : '';
    $('#jobBar').style.width = total ? Math.round(done/total*100) + '%' : '0';
  }
  function render(sections){
    total = 0;
    listEl.innerHTML = sections.filter(s => s.items.length).map(sec => {
      const rows = sec.items.map(text => {
        total++;
        const id = sec.title + '|' + text;
        return `<label class="check"><input type="checkbox" data-id="${esc(id)}"${saved.ticks[id] ? ' checked' : ''}><span class="c-label">${esc(text)}</span></label>`;
      }).join('');
      return `<span class="q-sub">${esc(sec.title)}</span><div class="check-list">${rows}</div>`;
    }).join('');
    progress();
  }
  listEl.addEventListener('change', e => {
    const box = e.target.closest('input[data-id]'); if(!box) return;
    if(box.checked) saved.ticks[box.dataset.id] = 1; else delete saved.ticks[box.dataset.id];
    store.set(KEY, saved); progress();
  });

  fetch('checklist.html').then(r => { if(!r.ok) throw new Error(r.status); return r.text(); }).then(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rooms = [];
    doc.querySelectorAll('.cl-card').forEach(card => {
      const title = (card.querySelector('h3') || {}).textContent || '';
      if(!WANT.includes(title.trim())) return;
      const items = [];
      card.querySelectorAll('.cl-row').forEach(r => {
        const standard = !!r.querySelector('.cl-b.s');
        if(standard || deep) items.push(r.querySelector('.cl-t').textContent.trim());
      });
      rooms.push({title:title.trim(), items});
    });
    rooms.sort((a,b) => WANT.indexOf(a.title) - WANT.indexOf(b.title));
    render(rooms.concat(extra));
  }).catch(() => {
    $('#jobChecklistErr').classList.remove('hidden');
    render(extra);
  });

  /* ---- Share / reset ---- */
  $('#jobShare').addEventListener('click', async () => {
    const data = {title:`Rainns job ${job.r}`, text:`${job.l} — ${when}`, url:location.href};
    if(navigator.share){ try { await navigator.share(data); return; } catch(e){ if(e && e.name === 'AbortError') return; } }
    location.href = `sms:?&body=${encodeURIComponent(data.text + '\n' + data.url)}`;
  });
  const resetBtn = $('#jobReset');
  let armed = false;
  resetBtn.addEventListener('click', () => {
    if(!armed){ armed = true; resetBtn.textContent = 'Tap again to clear'; setTimeout(() => { armed = false; resetBtn.textContent = 'Clear all ticks'; }, 3000); return; }
    saved.ticks = {}; store.set(KEY, saved);
    listEl.querySelectorAll('input:checked').forEach(i => { i.checked = false; });
    armed = false; resetBtn.textContent = 'Clear all ticks'; progress();
  });
})();
