(() => {
  const W = window.DEM;
  // ---------- Monthly trend: two panels on one time axis ----------
  dash.draw('trend', {
    mount(el) {
      const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Monthly share of late orders as columns, and average rating as a line below, on a shared month axis');
      const m = {svg, tip: W.tip(el)};
      m.g1 = svg.append('g'); m.g2 = svg.append('g'); m.ax = svg.append('g'); m.ya1 = svg.append('g'); m.ya2 = svg.append('g');
      m.bars = svg.append('g'); m.line = svg.append('path').attr('fill', 'none').attr('stroke', 'var(--dem-blue)').attr('stroke-width', 2).attr('stroke-linejoin', 'round');
      m.dots = svg.append('g'); m.labs = svg.append('g'); m.ref = svg.append('line').attr('stroke', 'var(--color-fg)').attr('stroke-dasharray', '4 4').attr('opacity', 0.5);
      m.refLab = svg.append('text').attr('class', 'lab'); m.cross = svg.append('line').attr('stroke', 'var(--cds-chart-reference)').attr('opacity', 0);
      m.hits = svg.append('g'); m.t1 = svg.append('text').attr('class', 'lab').style('font-weight', 600).style('fill', 'var(--dem-red)').text('% of orders late');
      m.t2 = svg.append('text').attr('class', 'lab').style('font-weight', 600).style('fill', 'var(--dem-blue)').text('Average rating (axis 3.4–4.6★)');
      return m;
    },
    update(el, m) {
      const g = dash.data('byMonth'), k = dash.data('kpi'); if (g.status !== 'ok') return;
      const p = dash.params(), rows = g.data, w = el.clientWidth, h = 560, mg = {l: 40, r: 10};
      const p1 = [24, 330], p2 = [384, 512];
      m.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
      const x = d3.scaleBand(rows.map((r) => r.month), [mg.l, w - mg.r]).padding(0.28);
      const ymax = Math.max(25, Math.ceil((d3.max(rows, (r) => r.late) || 0) / 5) * 5);
      const y1 = d3.scaleLinear([0, ymax], [p1[1], p1[0]]), y2 = d3.scaleLinear([3.4, 4.6], [p2[1], p2[0]]).clamp(true), dur = W.dur(700);
      const inSel = (r) => (!p.from || r.month >= p.from) && (!p.to || r.month <= p.to);
      m.t1.attr('x', mg.l).attr('y', 12); m.t2.attr('x', mg.l).attr('y', p2[0] - 12);
      m.ya1.attr('transform', `translate(${mg.l},0)`).call(d3.axisLeft(y1).ticks(4).tickFormat((d) => d + '%').tickSize(-(w - mg.l - mg.r))).call((s) => { s.select('.domain').remove(); s.selectAll('.tick line').attr('stroke', 'var(--cds-chart-grid)'); });
      m.ya2.attr('transform', `translate(${mg.l},0)`).call(d3.axisLeft(y2).tickValues([3.5, 4, 4.5]).tickFormat((d) => d + '★').tickSize(-(w - mg.l - mg.r))).call((s) => { s.select('.domain').remove(); s.selectAll('.tick line').attr('stroke', 'var(--cds-chart-grid)'); });
      const showLab = (r, i) => w > 700 || r.month.endsWith('-01') || r.month.endsWith('-07');
      m.ax.attr('transform', `translate(0,${p2[1] + 6})`).call(d3.axisBottom(x).tickSize(0).tickFormat((d, i) => (showLab({month: d}, i) ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+d.slice(5) - 1] + (d.endsWith('-01') ? ' ’' + d.slice(2, 4) : '') : ''))).call((s) => s.select('.domain').remove());
      const bw = Math.min(24, x.bandwidth());
      m.bars.selectAll('path').data(rows, (r) => r.month).join((en) => en.append('path').attr('class', 'clickable').attr('d', (r) => roundTop(x(r.month) + (x.bandwidth() - bw) / 2, p1[1], bw, 0)))
        .attr('fill', (r) => (r.orders < 100 ? 'var(--dem-neutral)' : 'var(--dem-red)')).attr('opacity', (r) => (p.from ? (inSel(r) ? 1 : 0.28) : 1))
        .on('click', (ev, r) => (p.from === r.month && p.to === r.month ? W.setFilter({from: null, to: null}) : W.setFilter({from: r.month, to: r.month})))
        .transition().duration(dur).ease(d3.easeCubicOut).delay((r, i) => (W.motion() ? i * 18 : 0)).attr('d', (r) => roundTop(x(r.month) + (x.bandwidth() - bw) / 2, p1[1], bw, r.late == null ? 0 : p1[1] - y1(r.late)));
      const natLate = k.status === 'ok' ? k.data[0].natLate : 8;
      m.ref.attr('x1', mg.l).attr('x2', w - mg.r).attr('y1', y1(natLate)).attr('y2', y1(natLate)); m.refLab.attr('x', mg.l + 4).attr('y', y1(natLate) - 5).attr('text-anchor', 'start').style('font-weight', 600).text('Brazil ' + natLate.toFixed(1) + '%');
      const valid = rows.filter((r) => r.avg != null && r.orders >= 30);
      const line = d3.line().x((r) => x(r.month) + x.bandwidth() / 2).y((r) => y2(r.avg));
      m.line.transition().duration(dur).ease(d3.easeCubicOut).attr('d', line(valid));
      m.dots.selectAll('circle').data(valid, (r) => r.month).join((en) => en.append('circle').attr('r', 0).attr('cx', (r) => x(r.month) + x.bandwidth() / 2).attr('cy', (r) => y2(r.avg)))
        .attr('fill', 'var(--dem-blue)').attr('stroke', 'var(--color-panel)').attr('stroke-width', 2).attr('opacity', (r) => (p.from ? (inSel(r) ? 1 : 0.3) : 1))
        .transition().duration(dur).attr('r', 4).attr('cx', (r) => x(r.month) + x.bandwidth() / 2).attr('cy', (r) => y2(r.avg));
      const top = [...rows].filter((r) => r.late != null && r.orders >= 100).sort((a, b) => b.late - a.late).slice(0, 2);
      m.labs.selectAll('text').data(top, (r) => r.month).join('text').attr('text-anchor', 'middle').style('font-size', '12px').style('font-weight', 700).style('fill', 'var(--color-fg)')
        .text((r) => Math.round(r.late) + '%').transition().duration(dur).attr('x', (r) => x(r.month) + x.bandwidth() / 2).attr('y', (r) => y1(r.late) - 6);
      m.hits.selectAll('rect').data(rows, (r) => r.month).join('rect').attr('class', 'clickable').attr('fill', 'transparent')
        .attr('x', (r) => x(r.month) - (x.step() - x.bandwidth()) / 2).attr('width', x.step()).attr('y', p1[0]).attr('height', p2[1] - p1[0])
        .on('pointermove', (ev, r) => { const cx = x(r.month) + x.bandwidth() / 2; m.cross.attr('x1', cx).attr('x2', cx).attr('y1', p1[0]).attr('y2', p2[1]).attr('opacity', 1);
          W.showTip(m.tip, el, cx, y1(r.late || 0), W.monthLabel(r.month), [['Late', r.late == null ? '—' : r.late.toFixed(1) + '%', 'var(--dem-red)'], ['Avg rating', r.avg == null ? '—' : r.avg.toFixed(2) + '★', 'var(--dem-blue)'], ['Orders', W.fmtInt(r.orders) + (r.orders < 100 ? ' (few)' : '')], ['', 'Click to focus']]); })
        .on('pointerleave', () => { m.cross.attr('opacity', 0); W.hideTip(m.tip); })
        .on('click', (ev, r) => (p.from === r.month && p.to === r.month ? W.setFilter({from: null, to: null}) : W.setFilter({from: r.month, to: r.month})));
    }
  });
  function roundTop(x, base, w, hgt) { const r = Math.min(4, hgt, w / 2); const y = base - hgt; return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${base}Z`; }

  // ---------- Tile map ----------
  const TILE = {RR: [2, 0], AP: [4, 0], AM: [1, 1], PA: [3, 1], MA: [4, 1], CE: [5, 1], RN: [6, 1], AC: [0, 2], RO: [1, 2], MT: [2, 2], TO: [3, 2], PI: [4, 2], PE: [5, 2], PB: [6, 2], MS: [2, 3], GO: [3, 3], BA: [4, 3], AL: [5, 3], SE: [6, 3], DF: [3, 4], MG: [4, 4], ES: [5, 4], PR: [2, 5], SP: [3, 5], RJ: [4, 5], SC: [2, 6], RS: [2, 7]};
  W.mapMetric = W.mapMetric || 'late';
  dash.draw('map', {
    mount(el) { const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Tile map of Brazilian states coloured by delivery performance'); return {svg, tiles: svg.append('g'), leg: svg.append('g'), tip: W.tip(el)}; },
    update(el, m) {
      const g = dash.data('byState'); if (g.status !== 'ok') return;
      const p = dash.params(), metric = W.mapMetric, w = el.clientWidth;
      const s = Math.min(58, (w - 8) / 7), gap = 4, h = 8 * s + 56;
      m.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
      const ox = (w - 7 * s) / 2, dur = W.dur(600);
      const vals = g.data.filter((r) => r.orders >= 100).map((r) => r[metric]);
      const lo = d3.min(vals) ?? 0, hi = d3.max(vals) ?? 1;
      const ramp = metric === 'avg' ? d3.interpolateRgb('#d9392b', '#e8edf4') : d3.interpolateRgb('#fbe9e6', '#b3261e');
      const t = (v) => (hi === lo ? 0.5 : (v - lo) / (hi - lo));
      const col = (r) => (r.orders === 0 || r[metric] == null ? 'var(--color-panel)' : metric === 'avg' ? ramp(t(r.avg)) : metric === 'lateN' ? ramp(Math.sqrt(t(r.lateN))) : ramp(t(r.late)));
      const fmt = (r) => (r.orders === 0 ? '—' : metric === 'late' ? r.late.toFixed(0) + '%' : metric === 'avg' ? r.avg.toFixed(1) : d3.format('~s')(r.lateN));
      const tg = m.tiles.selectAll('g.dem-tile').data(g.data, (r) => r.state).join((en) => { const q = en.append('g').attr('class', 'dem-tile').attr('tabindex', 0).attr('role', 'button'); q.append('rect').attr('rx', 8).attr('fill', '#eef1f5').attr('opacity', 1); q.append('text').attr('class', 'c'); q.append('text').attr('class', 'v'); return q; });
      tg.attr('transform', (r) => `translate(${ox + TILE[r.state][0] * s},${TILE[r.state][1] * s})`).attr('aria-label', (r) => W.stateName[r.state] + ', ' + fmt(r));
      const dim = (r) => (p.state ? r.state !== p.state : p.region ? r.region !== p.region : false);
      tg.select('rect').attr('width', s - gap).attr('height', s - gap)
        .attr('stroke', (r) => (r.state === p.state ? 'var(--color-fg)' : r.orders < 100 ? 'var(--cds-chart-axis)' : 'none')).attr('stroke-width', (r) => (r.state === p.state ? 2.5 : 1)).attr('stroke-dasharray', (r) => (r.orders < 100 && r.state !== p.state ? '3 3' : null))
        .transition().duration(dur).ease(d3.easeCubicOut).attr('fill', col).attr('opacity', (r) => (dim(r) ? 0.25 : 1));
      const dark = (r) => r.orders > 0 && r[metric] != null && (metric === 'avg' ? t(r.avg) < 0.45 : metric === 'lateN' ? Math.sqrt(t(r.lateN)) > 0.55 : t(r.late) > 0.55);
      tg.select('.c').attr('x', (s - gap) / 2).attr('y', (s - gap) / 2 - 3).attr('text-anchor', 'middle').style('font-size', Math.max(9, s / 5) + 'px').style('font-weight', 700).style('fill', (r) => (dark(r) ? '#fff' : '#1b2430')).text((r) => r.state);
      tg.select('.v').attr('x', (s - gap) / 2).attr('y', (s - gap) / 2 + Math.max(10, s / 4.2)).attr('text-anchor', 'middle').style('font-size', Math.max(8, s / 6.2) + 'px').style('fill', (r) => (dark(r) ? '#fff' : '#1b2430')).text(fmt);
      tg.attr('opacity', (r) => (dim(r) ? 0.6 : 1));
      const go = (r) => W.setFilter(p.state === r.state ? {state: null} : {state: r.state, region: null});
      tg.on('click', (ev, r) => go(r)).on('keydown', (ev, r) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(r); } })
        .on('pointermove', (ev, r) => { const [mx, my] = d3.pointer(ev, el); W.showTip(m.tip, el, mx, my, W.stateName[r.state] + ' · ' + r.region, [['Late', r.late == null ? '—' : r.late.toFixed(1) + '%', 'var(--dem-red)'], ['Late orders', W.fmtInt(r.lateN)], ['Avg rating', r.avg == null ? '—' : r.avg.toFixed(2) + '★'], ['Orders', W.fmtInt(r.orders) + (r.orders < 100 ? ' (few)' : '')]]); })
        .on('pointerleave', () => W.hideTip(m.tip));
      // legend
      const lw = Math.min(220, w - 20), lx = (w - lw) / 2, ly = 8 * s + 14;
      const stops = d3.range(0, 1.01, 0.1);
      m.leg.selectAll('rect').data(stops).join('rect').attr('x', (d) => lx + d * lw * 0.909).attr('y', ly).attr('width', lw / 11 + 0.5).attr('height', 8).attr('fill', (d) => ramp(d));
      const lab = metric === 'late' ? [lo.toFixed(0) + '% late', hi.toFixed(0) + '%'] : metric === 'avg' ? [lo.toFixed(2) + '★', hi.toFixed(2) + '★'] : [d3.format('~s')(lo) + ' late orders', d3.format('~s')(hi)];
      m.leg.selectAll('text').data(lab).join('text').attr('class', 'lab').attr('x', (d, i) => (i ? lx + lw : lx)).attr('y', ly + 22).attr('text-anchor', (d, i) => (i ? 'end' : 'start')).text((d) => d);
    }
  });

  // ---------- Category bubbles ----------
  dash.draw('cats', {
    mount(el) { const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Bubble chart of product categories by late rate and average rating'); const m = {svg, tip: W.tip(el)}; m.q = svg.append('g'); m.ax = svg.append('g'); m.ay = svg.append('g'); m.ref = svg.append('g'); m.b = svg.append('g'); m.l = svg.append('g'); return m; },
    update(el, m) {
      const g = dash.data('byCat'), k = dash.data('kpi'); if (g.status !== 'ok' || k.status !== 'ok') return;
      const p = dash.params(), kp = k.data[0], w = el.clientWidth, h = 360, mg = {l: 44, r: 16, t: 14, b: 40};
      m.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
      const rows = g.data.filter((r) => r.orders >= 150 && r.category !== 'other');
      if (!rows.length) { m.b.selectAll('*').remove(); m.l.selectAll('*').remove(); return; }
      const lateAvg = d3.sum(rows, (r) => r.lateN) / d3.sum(rows, (r) => r.orders) * 100, rAvg = d3.sum(rows, (r) => r.avg * r.orders) / d3.sum(rows, (r) => r.orders);
      const x = d3.scaleLinear(d3.extent(rows, (r) => r.late), [mg.l, w - mg.r]).nice(), y = d3.scaleLinear(d3.extent(rows, (r) => r.avg), [h - mg.b, mg.t]).nice();
      const rr = d3.scaleSqrt([0, d3.max(rows, (r) => r.orders)], [0, Math.min(26, w / 28)]), dur = W.dur(750);
      m.q.selectAll('rect').data([0, 1]).join('rect').attr('x', (d) => (d ? x(lateAvg) : mg.l)).attr('y', (d) => (d ? y(rAvg) : mg.t)).attr('width', (d) => Math.max(0, d ? w - mg.r - x(lateAvg) : x(lateAvg) - mg.l)).attr('height', (d) => Math.max(0, d ? h - mg.b - y(rAvg) : y(rAvg) - mg.t))
        .attr('fill', (d) => (d ? 'var(--dem-red)' : 'var(--dem-blue)')).attr('opacity', 0.06);
      m.ax.attr('transform', `translate(0,${h - mg.b})`).call(d3.axisBottom(x).ticks(w < 520 ? 4 : 7).tickFormat((d) => d + '%').tickSizeOuter(0));
      m.ax.selectAll('.xl').data([0]).join('text').attr('class', 'xl lab').attr('x', (mg.l + w - mg.r) / 2).attr('y', 34).attr('text-anchor', 'middle').text('% of orders delivered late →');
      m.ay.attr('transform', `translate(${mg.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((d) => d.toFixed(2) + '★').tickSize(-(w - mg.l - mg.r))).call((s) => { s.select('.domain').remove(); s.selectAll('.tick line').attr('stroke', 'var(--cds-chart-grid)'); });
      m.ref.selectAll('line').data([0, 1]).join('line').attr('stroke', 'var(--color-fg)').attr('stroke-dasharray', '4 4').attr('opacity', 0.45)
        .transition().duration(dur).attr('x1', (d) => (d ? mg.l : x(lateAvg))).attr('x2', (d) => (d ? w - mg.r : x(lateAvg))).attr('y1', (d) => (d ? y(rAvg) : mg.t)).attr('y2', (d) => (d ? y(rAvg) : h - mg.b));
      const kind = (r) => (r.late > lateAvg && r.avg < rAvg ? 'var(--dem-red)' : r.late < lateAvg && r.avg > rAvg ? 'var(--dem-blue)' : 'var(--dem-neutral)');
      m.b.selectAll('circle').data(rows.sort((a, b) => b.orders - a.orders), (r) => r.category).join((en) => en.append('circle').attr('class', 'clickable').attr('r', 0).attr('cx', (r) => x(r.late)).attr('cy', (r) => y(r.avg)), (u) => u, (ex) => ex.transition().duration(dur).attr('r', 0).remove())
        .attr('stroke', (r) => (r.category === p.category ? 'var(--color-fg)' : 'var(--color-panel)')).attr('stroke-width', (r) => (r.category === p.category ? 3 : 2))
        .on('click', (ev, r) => W.setFilter({category: p.category === r.category ? null : r.category}))
        .on('pointermove', (ev, r) => { const [mx, my] = d3.pointer(ev, el); W.showTip(m.tip, el, mx, my, W.catName(r.category), [['Late', r.late.toFixed(1) + '%', 'var(--dem-red)'], ['Avg rating', r.avg.toFixed(2) + '★', 'var(--dem-blue)'], ['Orders', W.fmtInt(r.orders)], ['', p.category === r.category ? 'Click to clear' : 'Click to filter']]); })
        .on('pointerleave', () => W.hideTip(m.tip))
        .transition().duration(dur).ease(d3.easeBackOut.overshoot(1.1)).attr('cx', (r) => x(r.late)).attr('cy', (r) => y(r.avg)).attr('r', (r) => Math.max(4, rr(r.orders))).attr('fill', kind).attr('fill-opacity', (r) => (p.category && r.category !== p.category ? 0.3 : 0.85));
      const boxes = [], lab = [];
      for (const r of [...rows].sort((a, b) => b.orders - a.orders)) {
        if (lab.length >= (w < 520 ? 3 : 7)) break;
        const rad = Math.max(4, rr(r.orders)), tw = W.catName(r.category).length * 6.4;
        let left = r.late < lateAvg || x(r.late) > w * 0.75;
        if (left && x(r.late) - rad - 5 - tw < mg.l + 4) left = false;
        if (!left && x(r.late) + rad + 5 + tw > w - mg.r) left = true;
        const lx = x(r.late) + (left ? -1 : 1) * (rad + 5), ly = y(r.avg) + 4;
        const b = {x0: left ? lx - tw : lx, x1: left ? lx : lx + tw, y0: ly - 11, y1: ly + 3};
        const hitsBubble = rows.some((o) => o !== r && Math.max(b.x0, x(o.late) - Math.max(4, rr(o.orders))) < Math.min(b.x1, x(o.late) + Math.max(4, rr(o.orders))) && Math.max(b.y0, y(o.avg) - Math.max(4, rr(o.orders))) < Math.min(b.y1, y(o.avg) + Math.max(4, rr(o.orders))));
        if (hitsBubble || boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)) continue;
        boxes.push(b); lab.push({...r, lx, ly, left});
      }
      m.l.selectAll('text').data(lab, (r) => r.category).join('text').style('font-size', '11px').style('font-weight', 600).style('fill', 'var(--color-fg)').attr('pointer-events', 'none').text((r) => W.catName(r.category))
        .attr('text-anchor', (r) => (r.left ? 'end' : 'start'))
        .transition().duration(dur).attr('x', (r) => r.lx).attr('y', (r) => r.ly);
    }
  });

  // ---------- Next actions ----------
  const pickState = () => { const g = dash.data('byState'); if (g.status !== 'ok') return null; const p = dash.params(); const rows = g.data.filter((r) => r.orders >= 150 && (!p.region || r.region === p.region) && (!p.state || r.state === p.state)); return rows.sort((a, b) => b.late - a.late)[0] || null; };
  const pickMonth = () => { const g = dash.data('byMonth'); if (g.status !== 'ok') return null; const p = dash.params(); return g.data.filter((r) => r.orders >= 100 && (!p.from || (r.month >= p.from && r.month <= p.to))).sort((a, b) => b.late - a.late)[0] || null; };
  const pickCat = () => { const g = dash.data('byCat'), k = dash.data('kpi'); if (g.status !== 'ok' || k.status !== 'ok') return null; const kp = k.data[0]; const p = dash.params(); const rows = g.data.filter((r) => r.orders >= 150 && r.category !== 'other' && (!p.category || r.category === p.category)); const bad = rows.filter((r) => r.late > kp.late && r.avg < kp.avg); return (bad.length ? bad : rows).sort((a, b) => b.lateN - a.lateN)[0] || null; };
  dash.draw('a-state', (el) => { const r = pickState(); el.textContent = r ? W.stateName[r.state] : 'not enough orders'; });
  dash.draw('a-state-late', (el) => { const r = pickState(); el.textContent = r ? r.late.toFixed(1) + '%' : '—'; if (r) el.setAttribute('data-where', 'state=' + r.state); });
  dash.draw('a-month', (el) => { const r = pickMonth(); el.textContent = r ? W.monthLabel(r.month) : 'not enough orders'; });
  dash.draw('a-month-late', (el) => { const r = pickMonth(); el.textContent = r ? r.late.toFixed(1) + '%' : '—'; if (r) el.setAttribute('data-where', 'month=' + r.month); });
  dash.draw('a-cat', (el) => { const r = pickCat(); el.textContent = r ? W.catName(r.category) : 'not enough orders'; });
  dash.draw('a-cat-late', (el) => { const r = pickCat(); el.textContent = r ? r.late.toFixed(1) + '%' : '—'; if (r) el.setAttribute('data-where', 'category=' + r.category); });
  dash.draw('a-cat-avg', (el) => { const r = pickCat(); el.textContent = r ? r.avg.toFixed(2) + '★' : '—'; if (r) el.setAttribute('data-where', 'category=' + r.category); });
  dash.draw('a-cat-n', (el) => { const r = pickCat(); el.textContent = r ? W.fmtInt(r.orders) : '—'; if (r) el.setAttribute('data-where', 'category=' + r.category); });

  // ---------- Table view ----------
  dash.draw('state-table', (tb) => {
    const g = dash.data('byState'); if (g.status !== 'ok') { tb.replaceChildren(); return; }
    const rows = [...g.data].sort((a, b) => (b.late ?? -1) - (a.late ?? -1));
    tb.replaceChildren(...rows.map((r) => { const tr = document.createElement('tr'); tr.dataset.key = r.state;
      for (const v of [r.state, r.region, W.fmtInt(r.orders), r.late == null ? '—' : r.late.toFixed(1), W.fmtInt(r.lateN), r.avg == null ? '—' : r.avg.toFixed(2)]) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
      return tr; }));
  });
})();
