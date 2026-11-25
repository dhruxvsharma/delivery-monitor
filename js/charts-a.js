(() => {
  const W = window.DEM;
  // ---------- The cliff ----------
  dash.draw('cliff', {
    mount(el) {
      const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Line chart of average rating by days early or late, with a sharp drop after the promised date');
      const m = {svg, el};
      m.zone = svg.append('rect').attr('fill', 'var(--dem-red)').attr('opacity', 0.07);
      m.grid = svg.append('g').attr('class', 'grid'); m.xa = svg.append('g'); m.ya = svg.append('g');
      m.band = svg.append('path').attr('opacity', 0.14);
      m.lineE = svg.append('path').attr('fill', 'none').attr('stroke', 'var(--dem-blue)').attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
      m.lineL = svg.append('path').attr('fill', 'none').attr('stroke', 'var(--dem-red)').attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
      m.promise = svg.append('line').attr('stroke', 'var(--color-fg)').attr('stroke-width', 1);
      m.pLab = svg.append('text').attr('class', 'lab').style('font-weight', 600).style('fill', 'var(--color-fg)').text('Promised date');
      m.dots = svg.append('g'); m.annot = svg.append('g');
      m.cross = svg.append('line').attr('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '3 3').attr('opacity', 0);
      m.hit = svg.append('rect').attr('fill', 'transparent');
      m.tip = W.tip(el); m.first = true;
      return m;
    },
    update(el, m) {
      const g = dash.data('byDay');
      if (g.status === 'error') { m.svg.attr('opacity', 0.3); return; }
      if (g.status !== 'ok') return;
      m.svg.attr('opacity', 1);
      const rows = g.data.map((r) => ({...r, ok: r.orders >= 30 && r.avg != null}));
      const w = el.clientWidth, h = 360, mg = {l: 34, r: 12, t: 24, b: 40};
      m.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
      const x = d3.scaleLinear([-14, 21], [mg.l, w - mg.r]), y = d3.scaleLinear([1, 5], [h - mg.b, mg.t]);
      const dur = W.dur(700);
      const px = (x(0) + x(1)) / 2;
      m.zone.attr('x', px).attr('y', mg.t).attr('width', Math.max(0, w - mg.r - px)).attr('height', h - mg.b - mg.t);
      m.grid.call(d3.axisLeft(y).ticks(4).tickSize(-(w - mg.l - mg.r)).tickFormat('')).attr('transform', `translate(${mg.l},0)`).call((s) => s.select('.domain').remove());
      m.ya.attr('transform', `translate(${mg.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat((d) => d + '★').tickSize(0).tickPadding(8)).call((s) => s.select('.domain').remove());
      const step = w < 520 ? 7 : 3;
      m.xa.attr('transform', `translate(0,${h - mg.b})`).call(d3.axisBottom(x).tickValues(d3.range(-14, 22).filter((d) => d === -14 || d === 21 || (d % step === 0 && d > -13 && d < 20))).tickFormat((d) => (d === -14 ? '≤−14' : d === 21 ? '21+' : d > 0 ? '+' + d : d === 0 ? '0' : '−' + -d)).tickSizeOuter(0));
      m.xa.selectAll('.xl').data([0]).join('text').attr('class', 'xl lab').attr('x', (mg.l + w - mg.r) / 2).attr('y', 34).attr('text-anchor', 'middle').text('days early (−) or late (+)');
      m.promise.attr('x1', px).attr('x2', px).attr('y1', mg.t - 8).attr('y2', h - mg.b);
      m.pLab.attr('x', px + 6).attr('y', mg.t - 10);
      const ok = (r) => r.ok;
      const area = d3.area().defined(ok).x((r) => x(r.day)).y0((r) => y(Math.max(1, r.avg - r.ci))).y1((r) => y(Math.min(5, r.avg + r.ci)));
      const lineF = d3.line().defined(ok).x((r) => x(r.day)).y((r) => y(r.avg));
      const early = rows.filter((r) => r.day <= 0), late = rows.filter((r) => r.day >= 0);
      m.band.attr('fill', 'var(--dem-blue)');
      if (m.first) { m.band.attr('d', area(rows)); m.lineE.attr('d', lineF(early)); m.lineL.attr('d', lineF(late)); }
      else { m.band.transition().duration(dur).ease(d3.easeCubicOut).attr('d', area(rows)); m.lineE.transition().duration(dur).ease(d3.easeCubicOut).attr('d', lineF(early)); m.lineL.transition().duration(dur).ease(d3.easeCubicOut).attr('d', lineF(late)); }
      if (m.first && W.motion()) {
        m.band.attr('opacity', 0).transition().delay(700).duration(600).attr('opacity', 0.14);
        for (const p of [m.lineE, m.lineL]) { const n = p.node(); setTimeout(() => { const L = n.getTotalLength(); d3.select(n).interrupt().attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().duration(1200).ease(d3.easeCubicInOut).attr('stroke-dashoffset', 0).on('end', () => d3.select(n).attr('stroke-dasharray', null)); }, 0); }
      }
      m.first = false;
      m.dots.selectAll('circle').data(rows.filter(ok), (r) => r.day).join(
        (en) => en.append('circle').attr('r', 0).attr('cx', (r) => x(r.day)).attr('cy', (r) => y(r.avg)),
        (up) => up, (ex) => ex.transition().duration(dur).attr('r', 0).remove())
        .attr('fill', (r) => (r.day > 0 ? 'var(--dem-red)' : 'var(--dem-blue)')).attr('stroke', 'var(--color-panel)').attr('stroke-width', 2)
        .transition().duration(dur).ease(d3.easeCubicOut).attr('r', 4).attr('cx', (r) => x(r.day)).attr('cy', (r) => y(r.avg));
      // annotations from data
      const on = rows.filter((r) => r.ok && r.day <= 0), lt = rows.filter((r) => r.ok && r.day >= 8);
      const onAvg = on.length ? d3.sum(on, (r) => r.avg * r.orders) / d3.sum(on, (r) => r.orders) : null;
      const ltAvg = lt.length ? d3.sum(lt, (r) => r.avg * r.orders) / d3.sum(lt, (r) => r.orders) : null;
      const ann = [];
      if (onAvg != null) ann.push({k: 'on', x: x(-13), y: y(onAvg) + 26, t: 'Early or on time: ~' + onAvg.toFixed(1) + '★', c: 'var(--dem-blue)', a: 'start'});
      if (ltAvg != null) ann.push({k: 'lt', x: w - mg.r - 4, y: y(ltAvg) - 16, t: '8+ days late: ~' + ltAvg.toFixed(1) + '★', c: 'var(--dem-red)', a: 'end'});
      m.annot.selectAll('text').data(ann, (d) => d.k).join('text').attr('text-anchor', (d) => d.a).style('font-size', '12px').style('font-weight', 600).style('fill', (d) => d.c)
        .text((d) => d.t).transition().duration(dur).attr('x', (d) => d.x).attr('y', (d) => d.y);
      // hover crosshair
      m.hit.attr('x', mg.l).attr('y', mg.t).attr('width', w - mg.l - mg.r).attr('height', h - mg.t - mg.b)
        .on('pointermove', (ev) => {
          const [mx] = d3.pointer(ev); const d = Math.max(-14, Math.min(21, Math.round(x.invert(mx)))); const r = rows.find((q) => q.day === d);
          m.cross.attr('x1', x(d)).attr('x2', x(d)).attr('y1', mg.t).attr('y2', h - mg.b).attr('opacity', 1);
          const label = d === -14 ? '14+ days early' : d === 21 ? '21+ days late' : d < 0 ? -d + ' day' + (d === -1 ? '' : 's') + ' early' : d === 0 ? 'On the promised day' : d + ' day' + (d === 1 ? '' : 's') + ' late';
          W.showTip(m.tip, el, x(d), r && r.ok ? y(r.avg) : mg.t + 40, label, r && r.ok ? [['Average', r.avg.toFixed(2) + '★', d > 0 ? 'var(--dem-red)' : 'var(--dem-blue)'], ['95% CI', '±' + r.ci.toFixed(2)], ['Orders', W.fmtInt(r.orders)]] : [['Orders', W.fmtInt(r ? r.orders : 0)], ['Too few to rate', '']]);
        })
        .on('pointerleave', () => { m.cross.attr('opacity', 0); W.hideTip(m.tip); });
    }
  });

  // ---------- Star mix ----------
  const SC = ['var(--dem-red)', 'var(--dem-red-soft)', 'var(--dem-neutral)', 'var(--dem-blue-soft)', 'var(--dem-blue)'];
  const SL = ['#fff', 'var(--color-fg)', '#1b2430', '#1b2430', '#fff'];
  dash.draw('mix', {
    mount(el) { const svg = d3.select(el).append('svg').attr('role', 'img').attr('aria-label', 'Stacked bars of star rating shares for each delay band'); return {svg, rows: svg.append('g'), tip: W.tip(el)}; },
    update(el, m) {
      const g = dash.data('byBand'); if (g.status !== 'ok') return;
      const w = el.clientWidth, rh = 30, gap = 34, top = 18, lw = 104, rw = 92, h = top + g.data.length * (rh + gap);
      m.svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
      const bw = Math.max(80, w - lw - rw), dur = W.dur(700);
      m.svg.selectAll('.hdr').data(['Orders', 'Avg']).join('text').attr('class', 'hdr lab').attr('x', (d, i) => (i ? w : w - 44)).attr('y', 10).attr('text-anchor', 'end').text((d) => d);
      const rowG = m.rows.selectAll('g.row').data(g.data, (d) => d.band).join((en) => { const gg = en.append('g').attr('class', 'row'); gg.append('text').attr('class', 'bl'); gg.append('g').attr('class', 'segs'); gg.append('text').attr('class', 'on'); gg.append('text').attr('class', 'av'); return gg; });
      rowG.attr('transform', (d, i) => `translate(0,${top + i * (rh + gap)})`);
      rowG.select('.bl').attr('x', 0).attr('y', rh / 2).attr('dy', '0.35em').style('font-size', '12px').style('font-weight', 600).style('fill', 'var(--color-fg)').text((d) => (d.band === 'On time' ? 'On time' : d.band + ' late'));
      rowG.select('.on').attr('x', w - 44).attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').style('font-size', '12px').style('fill', 'var(--color-fg-muted)').text((d) => W.fmtInt(d.orders));
      rowG.select('.av').attr('x', w).attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'end').style('font-size', '13px').style('font-weight', 700).style('fill', (d) => (d.avg != null && d.avg < 3 ? 'var(--dem-red)' : 'var(--color-fg)')).text((d) => (d.avg == null ? '—' : d.avg.toFixed(2)));
      rowG.each(function (d) {
        let acc = 0; const segs = [1, 2, 3, 4, 5].map((k) => { const s = {k, p: d['p' + k], x0: acc}; acc += d['p' + k]; return s; });
        const sg = d3.select(this).select('.segs').attr('transform', `translate(${lw},0)`);
        const seg = sg.selectAll('g.seg').data(segs, (s) => s.k).join((en) => { const q = en.append('g').attr('class', 'seg'); q.append('rect').attr('height', rh).attr('rx', 3).attr('width', 0); q.append('text').attr('y', rh / 2).attr('dy', '0.35em').attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', 600); return q; });
        seg.select('rect').attr('fill', (s) => SC[s.k - 1]).transition().duration(dur).ease(d3.easeCubicOut).delay((s) => s.k * 40).attr('x', (s) => (bw * s.x0) / 100).attr('width', (s) => Math.max(0, (bw * s.p) / 100 - 2));
        seg.select('text').style('fill', (s) => SL[s.k - 1]).text((s) => ((bw * s.p) / 100 >= 34 ? Math.round(s.p) + '%' : '')).transition().duration(dur).attr('x', (s) => (bw * (s.x0 + s.p / 2)) / 100);
        seg.on('pointermove', (ev, s) => { const [mx, my] = d3.pointer(ev, el); W.showTip(m.tip, el, mx, my, (d.band === 'On time' ? 'On time' : d.band + ' late') + ' · ' + s.k + '★', [['Share', s.p.toFixed(1) + '%', SC[s.k - 1]], ['Orders in band', W.fmtInt(d.orders)]]); d3.select(this).selectAll('rect').attr('opacity', (q) => (q.k === s.k ? 1 : 0.55)); })
          .on('pointerleave', () => { W.hideTip(m.tip); d3.select(this).selectAll('rect').attr('opacity', 1); });
      });
    }
  });
})();
