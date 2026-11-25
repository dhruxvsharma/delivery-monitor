(() => {
  const W = window.DEM;
  const kpi = () => { const k = dash.data('kpi'); return k.status === 'ok' && k.data && k.data[0] ? k.data[0] : null; };
  const pct = (d) => (v) => v.toFixed(d) + '%';
  const star = (v) => v.toFixed(2) + '★';
  const num = [
    ['k-orders', 'orders', (v) => W.fmtInt(Math.round(v))],
    ['k-ontime', 'ontime', pct(1)], ['k-late', 'late', pct(1)], ['k-avg', 'avg', star], ['k-gap', 'gap', (v) => v.toFixed(2) + '★'],
    ['k-low', 'lowShare', (v) => Math.round(v) + '%'], ['t-late', 'late', pct(1)], ['t-low', 'lowShare', (v) => Math.round(v) + '%'],
    ['t-on', 'avgOn', star], ['t-off', 'avgLate', star], ['a-plus4', 'plus4', (v) => W.fmtInt(Math.round(v))], ['a-plus4avg', 'plus4Avg', star]
  ];
  for (const [name, field, fmt] of num) dash.draw(name, (el) => {
    const k = kpi();
    if (!k) { el.__dv = null; el.textContent = '—'; return; }
    W.countTo(el, k[field], fmt);
    if (name === 'k-late') el.style.color = k.late > k.natLate + 0.05 ? 'var(--dem-red)' : 'var(--color-fg)';
  });
  dash.draw('k-late-d', (el) => {
    const k = kpi(); if (!k || k.deltaLate == null) { el.textContent = '—'; return; }
    const d = k.deltaLate;
    el.textContent = (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toFixed(1);
    const c = d > 0.05 ? 'var(--dem-red)' : d < -0.05 ? 'var(--dem-blue)' : 'var(--color-fg-muted)';
    el.style.color = c; if (el.parentElement) el.parentElement.style.color = c;
  });
  dash.draw('k-nat', (el) => { const k = kpi(); el.textContent = k ? k.natLate.toFixed(1) + '%' : '—'; });
  dash.draw('t-scope', (el) => {
    const p = dash.params(); const bits = [];
    bits.push(p.state ? W.stateName[p.state] : p.region ? 'the ' + p.region : 'all of Brazil');
    if (p.category) bits.push(W.catName(p.category).toLowerCase());
    if (p.from) bits.push(p.from === p.to ? W.monthLabel(p.from) : W.monthLabel(p.from) + '–' + W.monthLabel(p.to));
    el.textContent = bits.join(', ');
  });
  // sparkline of monthly late %
  dash.draw('k-spark', {
    mount(el) { const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Monthly share of late orders'); return {svg, p: svg.append('path').attr('fill', 'none').attr('stroke', 'var(--dem-red)').attr('stroke-width', 1.6), a: svg.append('path').attr('fill', 'var(--dem-red)').attr('opacity', 0.1), dot: svg.append('circle').attr('r', 3).attr('fill', 'var(--dem-red)')}; },
    update(el, m) {
      const g = dash.data('byMonth'); if (g.status !== 'ok') return;
      const rows = g.data.filter((r) => r.late != null), w = el.clientWidth, h = 34;
      m.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
      const x = d3.scalePoint(rows.map((r) => r.month), [3, w - 3]), y = d3.scaleLinear([0, d3.max(rows, (r) => r.late) || 1], [h - 3, 4]);
      const line = d3.line().x((r) => x(r.month)).y((r) => y(r.late)), area = d3.area().x((r) => x(r.month)).y0(h).y1((r) => y(r.late));
      m.p.transition().duration(W.dur(600)).attr('d', line(rows)); m.a.transition().duration(W.dur(600)).attr('d', area(rows));
      const pk = rows.reduce((a, b) => (b.late > a.late ? b : a), rows[0] || {});
      if (pk.month) m.dot.transition().duration(W.dur(600)).attr('cx', x(pk.month)).attr('cy', y(pk.late));
    }
  });
})();
