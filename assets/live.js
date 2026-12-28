/* ============================================================
   RAINNS MANAGEMENT — live prices and booked days.
   assets/data.js holds the starting price list. The owner changes
   prices on /admin.html; her changes are kept by the price service
   (worker/prices-worker.mjs) and laid over the starting list here,
   on every page, for every visitor.
   ============================================================ */
(function(){
  const ENDPOINT = 'https://rainn-prices.noel-segui.workers.dev';
  const CACHE = 'rainns.live.v1';
  const live = window.RAINN_LIVE = {endpoint:ENDPOINT, booked:[], note:'', loaded:false, base:JSON.parse(JSON.stringify(PRICING))};

  // Lay saved prices over the list. Only existing whole-dollar prices can be replaced.
  function apply(doc){
    let changed = false;
    Object.entries((doc && doc.prices) || {}).forEach(([path, v]) => {
      const ks = path.split('.'); const last = ks.pop();
      const at = ks.reduce((o,k)=>(o == null ? o : o[k]), PRICING);
      if(at && typeof at[last] === 'number' && Number.isInteger(v) && v >= 1 && v <= 9999 && at[last] !== v){ at[last] = v; changed = true; }
    });
    const booked = Array.isArray(doc && doc.booked) ? doc.booked : []; const note = (doc && typeof doc.note === 'string') ? doc.note : '';
    if(JSON.stringify(booked) !== JSON.stringify(live.booked) || note !== live.note) changed = true;
    live.booked = booked; live.note = note;
    return changed;
  }
  // Last known prices first (instant), then the current ones.
  try { const c = JSON.parse(localStorage.getItem(CACHE)); if(c) apply(c); } catch(e){}
  live.ready = fetch(ENDPOINT + '/prices', {cache:'no-store'}).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(doc => {
    const changed = apply(doc); live.loaded = true;
    try { localStorage.setItem(CACHE, JSON.stringify({prices:doc.prices, booked:doc.booked, note:doc.note})); } catch(e){}
    if(changed) document.dispatchEvent(new CustomEvent('rainns:live'));
    return doc;
  }).catch(() => null);   // service unreachable: the starting list stays in place
})();
