/*
 * dash-runtime.js
 * A tiny stand-in for the dashboard platform API the chart scripts were written against,
 * so the project runs as a plain static page. It provides:
 *   dash.loader(id, {fn})        turn a raw source into rows
 *   dash.calc(id, {inputs, fn})  derived datasets, recomputed when filters change
 *   dash.data(id)                {status, data} for a dataset or calc
 *   dash.params() / setParams() / resetParams()   the shared filter state
 *   dash.draw(name, fn | {mount, update})         render into every [data-draw="name"]
 *   dash.onData(fn)              run after every recompute
 * Filters are also mirrored to the URL hash, so a filtered view can be shared as a link.
 */
(function () {
  const DEFAULTS = {region: '', state: '', category: '', from: '', to: ''};
  const loaders = {}, calcs = {}, draws = {}, data = {}, listeners = [];
  let params = {...DEFAULTS};

  function readHash() {
    const q = new URLSearchParams(location.hash.slice(1));
    const p = {...DEFAULTS};
    for (const k of Object.keys(DEFAULTS)) if (q.get(k)) p[k] = q.get(k);
    return p;
  }
  function writeHash() {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    const h = q.toString();
    history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
  }

  function runDraw(name) {
    const d = draws[name];
    if (!d) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => {
      try {
        if (typeof d.fn === 'function') d.fn(el);
        else {
          if (!d.made.has(el)) { el.replaceChildren(); d.made.set(el, d.fn.mount(el)); }
          d.fn.update(el, d.made.get(el));
        }
      } catch (e) { console.error('[draw ' + name + ']', e); }
    });
  }

  function recompute() {
    const base = {};
    for (const id of Object.keys(loaders)) base[id] = data[id] ? data[id].data : [];
    for (const [id, c] of Object.entries(calcs)) {
      try { data[id] = {status: 'ok', data: c.fn(...c.inputs.map((i) => base[i] ?? (data[i] && data[i].data)))}; }
      catch (e) { console.error('[calc ' + id + ']', e); data[id] = {status: 'error', data: null, message: String(e)}; }
    }
    listeners.forEach((f) => f());
    Object.keys(draws).forEach(runDraw);
  }

  window.dash = {
    colors: ['var(--dem-blue)'],
    loader: (id, o) => { loaders[id] = o; },
    calc: (id, o) => { calcs[id] = o; },
    data: (id) => data[id] || {status: 'loading', data: []},
    params: () => ({...params}),
    setParams: (patch) => { for (const k in patch) params[k] = patch[k] == null ? '' : patch[k]; writeHash(); recompute(); },
    resetParams: () => { params = {...DEFAULTS}; writeHash(); recompute(); },
    onData: (fn) => { listeners.push(fn); },
    draw: (name, fn) => { if (fn === undefined) { runDraw(name); return; } draws[name] = {fn, made: new Map()}; },
    setLink: () => {}, refresh: () => {}
  };

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => Object.keys(draws).forEach(runDraw), 120); });
  window.addEventListener('hashchange', () => { params = readHash(); recompute(); });

  window.dashRuntime = {
    start(cube) {
      params = readHash();
      for (const [id, l] of Object.entries(loaders)) {
        const out = l.fn({answer: cube});
        data[id] = {status: 'ok', data: Array.isArray(out) ? out : out.rows, columns: out.columns};
      }
      recompute();
    }
  };
})();
