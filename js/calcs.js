dash.loader('orders', {
  description: 'Turns the aggregated cube (month × state × category × day relative to promise) into one row per cell, with the count of each star rating.',
  fn: ({answer}) => {
    const st2r = {};
    for (const [r, list] of Object.entries(answer.regions)) for (const s of list) st2r[s] = r;
    const rows = answer.rows.map((x) => ({
      month: answer.months[x[0]], state: answer.states[x[1]], region: st2r[answer.states[x[1]]],
      category: answer.cats[x[2]], day: x[3] - 14,
      s1: x[4], s2: x[5], s3: x[6], s4: x[7], s5: x[8], orders: x[4] + x[5] + x[6] + x[7] + x[8]
    }));
    return {columns: ['month', 'state', 'region', 'category', 'day', 's1', 's2', 's3', 's4', 's5', 'orders'], rows};
  }
});

dash.calc('kpi', {
  inputs: ['orders'],
  title: 'Headline figures for the current filters',
  description: 'Orders, on-time and late rates, average ratings and the share of 1–2★ reviews that came from late orders, for the selected region, state, category and period. Brazil benchmark uses every order.',
  fn: (orders) => {
    const p = dash.params();
    const keep = (r) => (!p.region || r.region === p.region) && (!p.state || r.state === p.state) && (!p.category || r.category === p.category) && (!p.from || r.month >= p.from) && (!p.to || r.month <= p.to);
    const t = {n: 0, late: 0, sOn: 0, sLate: 0, low: 0, lowLate: 0, p4: 0, sp4: 0}, nat = {n: 0, late: 0};
    for (const r of orders) {
      const sum = r.s1 + 2 * r.s2 + 3 * r.s3 + 4 * r.s4 + 5 * r.s5, late = r.day > 0;
      nat.n += r.orders; if (late) nat.late += r.orders;
      if (!keep(r)) continue;
      t.n += r.orders; t.low += r.s1 + r.s2;
      if (late) { t.late += r.orders; t.sLate += sum; t.lowLate += r.s1 + r.s2; } else t.sOn += sum;
      if (r.day >= 4) { t.p4 += r.orders; t.sp4 += sum; }
    }
    const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
    const avgOn = t.n - t.late ? t.sOn / (t.n - t.late) : null, avgLate = t.late ? t.sLate / t.late : null;
    const late = t.n ? 100 * t.late / t.n : null, natLate = 100 * nat.late / nat.n;
    return [{
      orders: t.n, totalOrders: nat.n, ontime: t.n ? r1(100 - late) : null, late: late == null ? null : r1(late),
      natLate: r1(natLate), deltaLate: late == null ? null : r1(late - natLate),
      avg: t.n ? r2((t.sOn + t.sLate) / t.n) : null, avgOn: avgOn == null ? null : r2(avgOn), avgLate: avgLate == null ? null : r2(avgLate),
      gap: avgOn != null && avgLate != null ? r2(avgOn - avgLate) : null,
      lowShare: t.low ? Math.round(100 * t.lowLate / t.low) : null,
      plus4: t.p4, plus4Avg: t.p4 ? r2(t.sp4 / t.p4) : null
    }];
  }
});

dash.calc('byDay', {
  inputs: ['orders'],
  title: 'Average rating by day relative to the promised date',
  description: 'For each day early (negative) or late (positive), clipped at −14 and +21, the order count, average rating and 95% confidence interval, for the current filters.',
  fn: (orders) => {
    const p = dash.params();
    const keep = (r) => (!p.region || r.region === p.region) && (!p.state || r.state === p.state) && (!p.category || r.category === p.category) && (!p.from || r.month >= p.from) && (!p.to || r.month <= p.to);
    const m = new Map();
    for (let d = -14; d <= 21; d++) m.set(d, {day: d, orders: 0, sum: 0, sq: 0});
    for (const r of orders) {
      if (!keep(r)) continue;
      const a = m.get(r.day); a.orders += r.orders;
      for (let k = 1; k <= 5; k++) { a.sum += k * r['s' + k]; a.sq += k * k * r['s' + k]; }
    }
    return [...m.values()].map((a) => {
      const avg = a.orders ? a.sum / a.orders : null;
      const sd = a.orders > 1 ? Math.sqrt(Math.max(0, (a.sq - a.orders * avg * avg) / (a.orders - 1))) : null;
      return {day: a.day, orders: a.orders, avg: avg == null ? null : Math.round(avg * 100) / 100, ci: sd == null ? null : Math.round(196 * sd / Math.sqrt(a.orders)) / 100};
    });
  }
});

dash.calc('byBand', {
  inputs: ['orders'],
  title: 'Star mix by delay band',
  description: 'Share of each star rating within five delay bands (on time or early, 1–3, 4–7, 8–14, 15+ days late), for the current filters.',
  fn: (orders) => {
    const p = dash.params();
    const keep = (r) => (!p.region || r.region === p.region) && (!p.state || r.state === p.state) && (!p.category || r.category === p.category) && (!p.from || r.month >= p.from) && (!p.to || r.month <= p.to);
    const bands = [['On time', -99, 0], ['1–3 days', 1, 3], ['4–7 days', 4, 7], ['8–14 days', 8, 14], ['15+ days', 15, 99]];
    const acc = bands.map((b) => ({band: b[0], lo: b[1], hi: b[2], orders: 0, s1: 0, s2: 0, s3: 0, s4: 0, s5: 0}));
    for (const r of orders) {
      if (!keep(r)) continue;
      const a = acc.find((x) => r.day >= x.lo && r.day <= x.hi);
      a.orders += r.orders; for (let k = 1; k <= 5; k++) a['s' + k] += r['s' + k];
    }
    return acc.map((a) => {
      const o = {band: a.band, orders: a.orders, avg: a.orders ? Math.round(100 * (a.s1 + 2 * a.s2 + 3 * a.s3 + 4 * a.s4 + 5 * a.s5) / a.orders) / 100 : null};
      for (let k = 1; k <= 5; k++) o['p' + k] = a.orders ? Math.round(1000 * a['s' + k] / a.orders) / 10 : 0;
      return o;
    });
  }
});

dash.calc('byMonth', {
  inputs: ['orders'],
  title: 'Late rate and rating by purchase month',
  description: 'Orders, % late and average rating per purchase month for the current region, state and category (the period filter is shown as a highlight, not applied). Months with fewer than 700 orders across Brazil are left out.',
  fn: (orders) => {
    const p = dash.params();
    const keep = (r) => (!p.region || r.region === p.region) && (!p.state || r.state === p.state) && (!p.category || r.category === p.category);
    const m = new Map(), nat = new Map();
    for (const r of orders) {
      nat.set(r.month, (nat.get(r.month) || 0) + r.orders);
      if (!keep(r)) continue;
      const a = m.get(r.month) || {month: r.month, orders: 0, lateN: 0, sum: 0};
      a.orders += r.orders; if (r.day > 0) a.lateN += r.orders;
      a.sum += r.s1 + 2 * r.s2 + 3 * r.s3 + 4 * r.s4 + 5 * r.s5; m.set(r.month, a);
    }
    return [...nat.keys()].filter((k) => nat.get(k) >= 700).sort().map((k) => {
      const a = m.get(k) || {month: k, orders: 0, lateN: 0, sum: 0};
      return {month: k, orders: a.orders, lateN: a.lateN, late: a.orders ? Math.round(1000 * a.lateN / a.orders) / 10 : null, avg: a.orders ? Math.round(100 * a.sum / a.orders) / 100 : null};
    });
  }
});

dash.calc('byState', {
  inputs: ['orders'],
  title: 'Delivery performance by state',
  description: 'Orders, % late, late orders and average rating per customer state for the current category and period (the region and state filters are shown as highlights, not applied).',
  fn: (orders) => {
    const p = dash.params();
    const keep = (r) => (!p.category || r.category === p.category) && (!p.from || r.month >= p.from) && (!p.to || r.month <= p.to);
    const m = new Map();
    for (const r of orders) {
      const a = m.get(r.state) || {state: r.state, region: r.region, orders: 0, lateN: 0, sum: 0};
      m.set(r.state, a);
      if (!keep(r)) continue;
      a.orders += r.orders; if (r.day > 0) a.lateN += r.orders;
      a.sum += r.s1 + 2 * r.s2 + 3 * r.s3 + 4 * r.s4 + 5 * r.s5;
    }
    return [...m.values()].sort((a, b) => a.state.localeCompare(b.state)).map((a) => ({
      state: a.state, region: a.region, orders: a.orders, lateN: a.lateN,
      late: a.orders ? Math.round(1000 * a.lateN / a.orders) / 10 : null, avg: a.orders ? Math.round(100 * a.sum / a.orders) / 100 : null
    }));
  }
});

dash.calc('byCat', {
  inputs: ['orders'],
  title: 'Delivery performance by product category',
  description: 'Orders, % late and average rating per product category (first item in the order) for the current region, state and period (the category filter is shown as a highlight, not applied).',
  fn: (orders) => {
    const p = dash.params();
    const keep = (r) => (!p.region || r.region === p.region) && (!p.state || r.state === p.state) && (!p.from || r.month >= p.from) && (!p.to || r.month <= p.to);
    const m = new Map();
    for (const r of orders) {
      const a = m.get(r.category) || {category: r.category, orders: 0, lateN: 0, sum: 0};
      m.set(r.category, a);
      if (!keep(r)) continue;
      a.orders += r.orders; if (r.day > 0) a.lateN += r.orders;
      a.sum += r.s1 + 2 * r.s2 + 3 * r.s3 + 4 * r.s4 + 5 * r.s5;
    }
    return [...m.values()].map((a) => ({
      category: a.category, orders: a.orders, lateN: a.lateN,
      late: a.orders ? Math.round(1000 * a.lateN / a.orders) / 10 : null, avg: a.orders ? Math.round(100 * a.sum / a.orders) / 100 : null
    }));
  }
});
