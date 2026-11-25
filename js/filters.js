(() => {
  const W = window.DEM;
  // filter controls
  const periods = {all: [null, null], '2017': ['2017-01', '2017-12'], '2018': ['2018-01', '2018-08'], bf: ['2017-11', '2017-11'], peak18: ['2018-02', '2018-03']};
  document.querySelectorAll('#region-filter button').forEach((b) => b.addEventListener('click', () => W.setFilter({region: b.dataset.region || null, state: null})));
  document.querySelectorAll('#period').forEach((s) => s.addEventListener('change', () => { const v = periods[s.value]; if (v) W.setFilter({from: v[0], to: v[1]}); }));
  document.querySelectorAll('#reset').forEach((b) => b.addEventListener('click', () => dash.resetParams()));
  document.querySelectorAll('#map-metric button').forEach((b) => b.addEventListener('click', () => {
    W.mapMetric = b.dataset.metric;
    document.querySelectorAll('#map-metric button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    dash.draw('map');
  }));
  dash.onData(() => {
    const p = dash.params();
    document.querySelectorAll('#region-filter button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.region || '') === (p.region || '') && !p.state)));
    document.querySelectorAll('#period').forEach((s) => {
      if (document.activeElement === s) return;
      const hit = Object.entries(periods).find(([, v]) => (v[0] || '') === (p.from || '') && (v[1] || '') === (p.to || ''));
      s.value = hit ? hit[0] : 'custom';
    });
  });
  dash.draw('state-select', (sel) => {
    const g = dash.data('byState'); const p = dash.params();
    const rows = g.status === 'ok' ? g.data.filter((r) => !p.region || r.region === p.region) : [];
    sel.replaceChildren(new Option(p.region ? 'All states in the ' + p.region : 'All states', ''), ...rows.map((r) => new Option(W.stateName[r.state] + ' (' + r.state + ')', r.state)));
    sel.value = p.state || '';
    sel.onchange = () => W.setFilter({state: sel.value || null});
  });
  dash.draw('cat-select', (sel) => {
    const g = dash.data('byCat'); const p = dash.params();
    const rows = g.status === 'ok' ? [...g.data].sort((a, b) => W.catName(a.category).localeCompare(W.catName(b.category))) : [];
    sel.replaceChildren(new Option('All categories', ''), ...rows.map((r) => new Option(W.catName(r.category), r.category)));
    sel.value = p.category || '';
    sel.onchange = () => W.setFilter({category: sel.value || null});
  });
  dash.draw('chips', (el) => {
    const p = dash.params(); const chips = [];
    if (p.region) chips.push(['Region: ' + p.region, {region: null}]);
    if (p.state) chips.push(['State: ' + W.stateName[p.state], {state: null}]);
    if (p.category) chips.push(['Category: ' + W.catName(p.category), {category: null}]);
    if (p.from) chips.push(['Period: ' + (p.from === p.to ? W.monthLabel(p.from) : W.monthLabel(p.from) + ' – ' + W.monthLabel(p.to)), {from: null, to: null}]);
    el.replaceChildren(...chips.map(([label, patch]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dem-chip'; b.textContent = label + '  ✕'; b.setAttribute('aria-label', 'Clear ' + label); b.onclick = () => W.setFilter(patch); return b; }));
  });
})();
