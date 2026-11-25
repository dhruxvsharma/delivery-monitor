(() => {
  const W = window.DEM = {};
  W.motion = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  W.dur = (ms) => (W.motion() ? ms : 0);
  W.fmtInt = d3.format(',');
  W.catName = (c) => ({bed_bath_table: 'Bed, bath & table', health_beauty: 'Health & beauty', sports_leisure: 'Sports & leisure', computers_accessories: 'Computers & accessories', furniture_decor: 'Furniture & decor', housewares: 'Housewares', watches_gifts: 'Watches & gifts', telephony: 'Telephony', auto: 'Auto', toys: 'Toys', cool_stuff: 'Cool stuff', garden_tools: 'Garden tools', perfumery: 'Perfumery', baby: 'Baby', electronics: 'Electronics', other: 'Other categories'})[c] || c;
  W.stateName = {AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', SP: 'São Paulo', TO: 'Tocantins'};
  W.monthLabel = (m) => { const [y, mm] = m.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+mm - 1] + ' ' + y; };
  W.cssVar = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
  W.tip = (host) => { const t = document.createElement('div'); t.className = 'dem-tip'; t.setAttribute('role', 'status'); host.appendChild(t); return t; };
  W.showTip = (tip, host, x, y, title, rows) => {
    tip.replaceChildren();
    const h = document.createElement('div'); h.className = 't'; h.textContent = title; tip.appendChild(h);
    for (const [label, value, color] of rows) {
      const r = document.createElement('div'); r.className = 'r';
      const l = document.createElement('span');
      if (color) { const k = document.createElement('i'); k.className = 'k'; k.style.background = color; l.appendChild(k); }
      l.appendChild(document.createTextNode(label));
      const v = document.createElement('b'); v.textContent = value; r.append(l, v); tip.appendChild(r);
    }
    const w = host.clientWidth, tw = tip.offsetWidth || 170, th = tip.offsetHeight || 60;
    tip.style.left = Math.max(0, Math.min(w - tw, x + 14)) + 'px';
    tip.style.top = Math.max(0, y - th - 10) + 'px';
    tip.classList.add('on');
  };
  W.hideTip = (tip) => tip.classList.remove('on');
  W.ready = (...ids) => ids.every((id) => dash.data(id).status === 'ok');
  W.failed = (...ids) => ids.find((id) => dash.data(id).status === 'error');
  // animated number
  W.countTo = (el, value, fmt) => {
    const prev = el.__dv;
    el.__dv = value;
    if (value == null || Number.isNaN(value)) { el.textContent = '—'; return; }
    if (prev == null || !W.motion()) { el.textContent = fmt(value); return; }
    d3.select(el).transition().duration(700).ease(d3.easeCubicOut).tween('text', () => { const i = d3.interpolateNumber(prev, value); return (t) => { el.textContent = fmt(i(t)); }; });
  };
  W.setFilter = (patch) => dash.setParams(patch);
})();
