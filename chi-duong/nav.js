// Hình học tuyến, lời chỉ dẫn tiếng Việt và gọi dịch vụ. Không đụng tới giao diện.
window.Nav = (() => {
  const R = 6371008.8, rad = Math.PI / 180;
  const dist = (a, b) => { const x = (b[0] - a[0]) * rad * Math.cos((a[1] + b[1]) / 2 * rad), y = (b[1] - a[1]) * rad; return Math.hypot(x, y) * R; };
  const bearing = (a, b) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] + b[1]) / 2 * rad), b[1] - a[1]) / rad + 360) % 360;
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

  const decode = (str, prec = 6) => { // polyline mã hoá
    const out = [], f = 10 ** prec; let i = 0, la = 0, lo = 0;
    const next = () => { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
    while (i < str.length) { la += next(); lo += next(); out.push([lo / f, la / f]); }
    return out;
  };

  class Path {
    constructor(pts) {
      this.pts = pts.length > 1 ? pts : [pts[0], pts[0]]; this.cum = [0];
      for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + dist(this.pts[i - 1], this.pts[i]));
      this.len = this.cum.at(-1);
    }
    seg(s) { let a = 0, b = this.cum.length - 2; while (a < b) { const m = (a + b + 1) >> 1; this.cum[m] <= s ? a = m : b = m - 1; } return a; }
    at(s) { s = Math.min(this.len, Math.max(0, s)); const i = this.seg(s), d = this.cum[i + 1] - this.cum[i]; return lerp(this.pts[i], this.pts[i + 1], d ? (s - this.cum[i]) / d : 0); }
    dir(s, span = 14) { const a = Math.max(0, Math.min(s, this.len - span)), p = this.at(a), q = this.at(a + span); return bearing(p, q); }
    slice(a, b) { const i = this.seg(a), j = this.seg(b); return [this.at(a), ...this.pts.slice(i + 1, j + 1), this.at(b)]; }
    project(p, from = 0, to = this.len) { // điểm gần nhất trên tuyến trong khoảng [from, to]
      const kx = R * rad * Math.cos(p[1] * rad), ky = R * rad; let best = { d: Infinity, s: from };
      for (let i = this.seg(Math.max(0, from)); i < this.pts.length - 1 && this.cum[i] <= to; i++) {
        const ax = (this.pts[i][0] - p[0]) * kx, ay = (this.pts[i][1] - p[1]) * ky, bx = (this.pts[i + 1][0] - p[0]) * kx, by = (this.pts[i + 1][1] - p[1]) * ky;
        const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / l)) : 0;
        const d = Math.hypot(ax + dx * k, ay + dy * k);
        if (d < best.d) best = { d, s: this.cum[i] + (this.cum[i + 1] - this.cum[i]) * k };
      }
      return best;
    }
  }

  // mã động tác theo Valhalla -> [biểu tượng, lời]
  const T = { 1: ['up', 'Đi thẳng'], 2: ['up', 'Xuất phát, đường bên phải'], 3: ['up', 'Xuất phát, đường bên trái'], 4: ['flag', 'Tới nơi'], 5: ['flag', 'Tới nơi, ở bên phải'], 6: ['flag', 'Tới nơi, ở bên trái'],
    8: ['up', 'Đi thẳng'], 9: ['sr', 'Chếch phải'], 10: ['r', 'Rẽ phải'], 11: ['hr', 'Rẽ ngoặt phải'], 12: ['ur', 'Quay đầu bên phải'], 13: ['ul', 'Quay đầu'], 14: ['hl', 'Rẽ ngoặt trái'], 15: ['l', 'Rẽ trái'], 16: ['sl', 'Chếch trái'],
    17: ['up', 'Đi thẳng vào đường dẫn'], 18: ['sr', 'Vào đường dẫn bên phải'], 19: ['sl', 'Vào đường dẫn bên trái'], 20: ['sr', 'Ra lối thoát bên phải'], 21: ['sl', 'Ra lối thoát bên trái'], 22: ['up', 'Giữ hướng thẳng'], 23: ['sr', 'Đi về bên phải'], 24: ['sl', 'Đi về bên trái'],
    25: ['up', 'Nhập làn'], 37: ['sr', 'Nhập làn bên phải'], 38: ['sl', 'Nhập làn bên trái'], 26: ['round', 'Vào vòng xuyến'], 28: ['boat', 'Lên phà'], 29: ['up', 'Rời phà'], 39: ['up', 'Đi thang máy'], 40: ['up', 'Đi cầu thang'], 41: ['up', 'Đi thang cuốn'] };
  const step = (type, street, i, exit) => {
    const [icon, say] = T[type] || ['up', 'Đi tiếp'];
    const street_ = street && ![4, 5, 6].includes(type) ? street : '';
    const text = type === 26 && exit ? `Vào vòng xuyến, ra lối thứ ${exit}` : say;
    const link = [10, 15, 9, 16, 11, 14].includes(type) ? ' vào ' : type === 26 ? ' sang ' : ', ';
    return { type, icon, text, street: street_, full: text + (street_ ? link + street_ : ''), i };
  };
  const finish = (pts, raw, time) => {
    const path = new Path(pts), steps = raw.filter((s) => s.type !== 27 && s.type !== 7).map((s) => ({ ...s, s: path.cum[Math.min(s.i, path.cum.length - 1)] }));
    steps.at(-1).s = path.len;
    return { path, steps, time, len: path.len };
  };
  const fromValhalla = (trip) => {
    const leg = trip.legs[0];
    return finish(decode(leg.shape), leg.maneuvers.map((m) => step(m.type, (m.begin_street_names || m.street_names || [])[0], m.begin_shape_index, m.roundabout_exit_count)), trip.summary.time);
  };
  const OS = { left: 15, right: 10, 'slight left': 16, 'slight right': 9, 'sharp left': 14, 'sharp right': 11, uturn: 13, straight: 8 };
  const fromOsrm = (r) => {
    const pts = []; const steps = [];
    for (const st of r.legs[0].steps) {
      const m = st.maneuver, k = m.type;
      const type = k === 'depart' ? 1 : k === 'arrive' ? 4 : k === 'roundabout' || k === 'rotary' ? 26 : k.startsWith('exit r') ? 27 : k === 'new name' ? 7 : OS[m.modifier] || 8;
      steps.push(step(type, st.name || st.ref, pts.length ? pts.length - 1 : 0, m.exit));
      pts.push(...(pts.length ? st.geometry.coordinates.slice(1) : st.geometry.coordinates));
    }
    return finish(pts, steps, r.duration);
  };

  const get = async (url, ms = 15000) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    try { const r = await fetch(url, { signal: c.signal }); const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error('http ' + r.status), { status: r.status, body: j }); return j; } finally { clearTimeout(t); }
  };
  const route = async (from, to, mode, heading, single) => {
    const M = CONFIG.modes[mode], loc = (p, h) => ({ lon: +p[0].toFixed(6), lat: +p[1].toFixed(6), ...(h != null ? { heading: Math.round(h), heading_tolerance: 60 } : {}) });
    const body = { locations: [loc(from, heading), loc(to)], costing: M.costing, units: 'kilometers', ...(single ? {} : { alternates: 2 }) };
    if (mode === 'truck') body.costing_options = { [M.costing]: CONFIG.truck };
    try {
      const j = await get(CONFIG.route + '?json=' + encodeURIComponent(JSON.stringify(body)));
      return [j.trip, ...(j.alternates || []).map((a) => a.trip)].map(fromValhalla);
    } catch (e) {
      if (e.status === 400) throw Object.assign(new Error('noroute'), { noroute: true });
      const base = CONFIG.routeBackup[M.costing === 'auto' ? 'car' : mode]; if (!base) throw e;
      const j = await get(`${base}/route/v1/driving/${from.map((v) => v.toFixed(6))};${to.map((v) => v.toFixed(6))}?overview=full&geometries=geojson&steps=true${single ? '' : '&alternatives=2'}`);
      if (!j.routes?.length) throw Object.assign(new Error('noroute'), { noroute: true });
      return j.routes.map(fromOsrm);
    }
  };

  const uniq = (a) => a.filter((v, i) => v && a.indexOf(v) === i);
  const place = (f) => {
    const p = f.properties, st = [p.housenumber, p.street].filter(Boolean).join(' '), name = p.name || st || p.district || p.city || 'Điểm trên bản đồ';
    return { name, addr: uniq([st, p.locality, p.district, p.city, p.county, p.state]).filter((v) => v !== name).slice(0, 4).join(', '), at: f.geometry.coordinates };
  };
  const search = async (q, near) => (await get(`${CONFIG.search}/api?limit=8&q=${encodeURIComponent(q)}&lon=${near[0].toFixed(3)}&lat=${near[1].toFixed(3)}`, 9000)).features.map(place);
  const reverse = async (p) => { const f = (await get(`${CONFIG.search}/reverse?lon=${p[0].toFixed(6)}&lat=${p[1].toFixed(6)}`, 7000)).features[0]; return f ? place(f) : null; };

  // toạ độ gõ tay hoặc link bản đồ dạng đầy đủ
  const parse = (q) => {
    const ok = (la, lo) => (Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? [+lo, +la] : null);
    const m = q.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || q.match(/[?&](?:q|query|ll|destination|daddr)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i) || q.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || q.match(/^\s*(-?\d{1,3}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/);
    return m && ok(m[1], m[2]);
  };

  const meters = (m) => m < 1000 ? `${m < 100 ? Math.max(0, Math.round(m / 10) * 10) : Math.round(m / 50) * 50} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',')} km`;
  const spoken = (m) => { const t = meters(m); return t.endsWith(' km') ? t.replace(' km', ' ki lô mét') : t.replace(' m', ' mét'); };
  const time = (s) => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ${m % 60 ? ' ' + (m % 60) + "'" : ''}`; };
  return { dist, bearing, Path, decode, route, search, reverse, parse, meters, spoken, time, fromValhalla, fromOsrm };
})();
