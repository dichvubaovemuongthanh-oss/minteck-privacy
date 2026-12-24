// Cây khối thấp mang tính minh hoạ: rải trong công viên, thảm cỏ và dọc phố lớn. Không phải vị trí cây thật.
(() => {
  const R = 620, LAT = 111195, HALF = { motorway: 15, trunk: 14, primary: 11, secondary: 10, tertiary: 7.5, minor: 5, service: 3 };
  const hash = (a, b, k) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const inside = (p, rings) => { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

  const mesh = (() => { // thân hộp + tán hai khối tám cạnh, tô phẳng từng mặt
    const v = [], face = (P, base) => { // base: 0 thân, 1 tán
      const [a, b, c] = P, u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1;
      n = n.map((q) => q / l); const s = .8 + .2 * (n[0] * -.45 + n[1] * .35 + n[2] * .82); for (const p of P) v.push(...p, s, base); };
    const ring = (r, z, t = 0) => Array.from({ length: 7 }, (_, i) => [Math.cos((i / 7 + t) * 6.2832) * r, Math.sin((i / 7 + t) * 6.2832) * r, z]);
    const skin = (A, B, k) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; face([A[i], A[j], B[j]], k); face([A[i], B[j], B[i]], k); } };
    const cap = (A, top, k) => A.forEach((p, i) => face([p, A[(i + 1) % A.length], top], k));
    skin(ring(.28, 0), ring(.2, 2.2), 0);
    const a = ring(1.2, 1.9), b = ring(2.25, 3.2, .07), c = ring(1.7, 4.8, .14); skin(a, b, 1); skin(b, c, 1); cap(c, [0, 0, 5.9], 1); cap(a.slice().reverse(), [0, 0, 1.8], 1);
    return new Float32Array(v);
  })();

  window.Trees = class {
    constructor() { this.id = 'trees'; this.type = 'custom'; this.renderingMode = '3d'; this.n = 0; this.at = null; this.route = null; }
    onAdd(map, gl) {
      this.map = map; if (!gl.createVertexArray) return; this.gl = gl;
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = this.prog = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, `attribute vec3 p;attribute vec2 q;attribute vec4 i;uniform mat4 m;uniform vec3 g;varying vec3 c;
        void main(){float s=i.z*g.z*(1.-smoothstep(${(R * .78).toFixed(1)},${R.toFixed(1)},distance(i.xy,g.xy)));
        vec3 leaf=mix(vec3(.49,.70,.36),vec3(.66,.81,.47),i.w);c=mix(vec3(.55,.44,.33),leaf,q.y)*q.x;gl_Position=m*vec4(p.xy*s+i.xy,p.z*s,1.);}`));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}')); gl.linkProgram(p);
      const A = (n) => gl.getAttribLocation(p, n); this.um = gl.getUniformLocation(p, 'm'); this.ug = gl.getUniformLocation(p, 'g');
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(A('p')); gl.vertexAttribPointer(A('p'), 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(A('q')); gl.vertexAttribPointer(A('q'), 2, gl.FLOAT, false, 20, 12);
      this.inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.enableVertexAttribArray(A('i')); gl.vertexAttribPointer(A('i'), 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(A('i'), 1);
      gl.bindVertexArray(null);
      let last = 0; const check = () => { const t = performance.now(); if (t - last < 1200) return; last = t; this.refresh(); };
      map.on('move', check); map.on('idle', () => this.refresh()); map.on('sourcedata', (e) => { if (e.sourceId === 'omt' && e.tile) this.stale = true; });
    }
    setRoute(pts) { this.route = pts; this.at = null; this.refresh(); }
    refresh() {
      if (!this.gl || this.map.getZoom() < 14.9) return; const c = this.map.getCenter(), o = [c.lng, c.lat];
      const now = performance.now(); if (this.at && (!this.stale || now - this.made < 1500) && Nav.dist(this.at, o) < 160) return;
      this.stale = false; this.made = now; this.at = o; this.plant(o);
    }
    plant(o) {
      const kx = LAT * Math.cos(o[1] * Math.PI / 180), xy = (p) => [(p[0] - o[0]) * kx, (p[1] - o[1]) * LAT], q = (sourceLayer, filter) => this.map.querySourceFeatures('omt', { sourceLayer, filter });
      const near = (b) => b[0] < R && b[2] > -R && b[1] < R && b[3] > -R, polys = (fs) => fs.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [])).map((r) => { const rings = r.map((l) => l.map(xy)), X = rings[0].map((p) => p[0]), Y = rings[0].map((p) => p[1]); return { rings, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; }).filter((p) => near(p.b));
      const hit = (p, list) => list.some(({ b, rings }) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && inside(p, rings));
      const walk = (line, step, fn) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!l || Math.min(Math.hypot(...a), Math.hypot(...b)) > R + l) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let d = 0; d <= l; d += step) { const x = a[0] + ux * d, y = a[1] + uy * d; if (Math.abs(x) < R && Math.abs(y) < R) fn(x, y, ux, uy); } } };
      // ô đường và ô tuyến: cây không được mọc vào
      const S = 3, N = Math.ceil(2 * R / S), busy = new Uint8Array(N * N), mark = (x, y, r) => { const e = Math.ceil(r / S), cx = Math.floor((x + R) / S), cy = Math.floor((y + R) / S); for (let j = -e; j <= e; j++) for (let i = -e; i <= e; i++) { const a = cx + i, b = cy + j; if (a >= 0 && b >= 0 && a < N && b < N && Math.hypot(i, j) * S <= r) busy[b * N + a] = 1; } };
      const free = (x, y) => Math.abs(x) < R && Math.abs(y) < R && !busy[Math.floor((y + R) / S) * N + Math.floor((x + R) / S)];
      const roads = q('transportation', ['all', ['!=', ['get', 'brunnel'], 'tunnel'], ['match', ['get', 'class'], Object.keys(HALF), true, false]]).flatMap((f) => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : []).map((l) => ({ k: f.properties.class, bridge: f.properties.brunnel === 'bridge', l: l.map(xy) })));
      for (const r of roads) walk(r.l, 4, (x, y) => mark(x, y, HALF[r.k] - 1));
      if (this.route) walk(this.route.map(xy), 4, (x, y) => mark(x, y, 17));
      const water = polys(q('water')), green = polys([...q('landcover', ['match', ['get', 'class'], ['grass', 'wood'], true, false]), ...q('park')]);
      const out = [], used = new Set(), gx = Math.round(o[0] * 1e5 / 13), gy = Math.round(o[1] * 1e5 / 13);
      const put = (x, y, size) => { // khoá theo toạ độ thật nên cây đứng yên khi bản đồ dịch
        if (out.length >= 4500 * 4 || !free(x, y)) return; const X = Math.round((o[0] + x / kx) * 1e5 / 6), Y = Math.round((o[1] + y / LAT) * 1e5 / 6), key = X + '_' + Y; if (used.has(key)) return;
        if (hit([x, y], water)) return; used.add(key); out.push(x, y, size * (.8 + .5 * hash(X, Y, 3)), hash(X, Y, 5)); };
      for (const r of roads) if (!r.bridge && HALF[r.k] >= 7 && r.k !== 'motorway') walk(r.l, 20, (x, y, ux, uy) => { const d = HALF[r.k] + 2.5; put(x - uy * d, y + ux * d, .85); put(x + uy * d, y - ux * d, .85); });
      const M = Math.ceil(R / 13); if (green.length) for (let j = -M; j <= M; j++) for (let i = -M; i <= M; i++) { const a = gx + i, b = gy + j; if (hash(a, b, 1) < .3) continue; const p = xy([(a + hash(a, b, 7) * .8) * 13 / 1e5, (b + hash(a, b, 9) * .8) * 13 / 1e5]); if (free(...p) && hit(p, green)) put(p[0], p[1], 1.1); }
      const gl = this.gl, old = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, old);
      this.n = out.length / 4; this.origin = o; this.map.triggerRepaint();
    }
    render(gl, args) {
      const grow = Math.min(1, Math.max(0, (this.map.getZoom() - 14.9) / .8)); if (!this.n || !grow) return;
      const mc = maplibregl.MercatorCoordinate.fromLngLat(this.origin, 0), u = mc.meterInMercatorCoordinateUnits(), a = args.defaultProjectionData.mainMatrix, m = new Float32Array(16);
      for (let r = 0; r < 4; r++) { m[r] = a[r] * u; m[4 + r] = -a[4 + r] * u; m[8 + r] = a[8 + r] * u; m[12 + r] = a[r] * mc.x + a[4 + r] * mc.y + a[12 + r]; }
      const c = this.map.getCenter(), kx = LAT * Math.cos(this.origin[1] * Math.PI / 180);
      // phóng cây theo tỉ lệ bản đồ để nhìn xa vẫn thấy
      const size = Math.min(2.6, Math.max(1.25, 1.9 * 40075016.7 * Math.cos(c.lat * Math.PI / 180) / (512 * 2 ** this.map.getZoom())));
      gl.useProgram(this.prog); gl.uniformMatrix4fv(this.um, false, m); gl.uniform3f(this.ug, (c.lng - this.origin[0]) * kx * .5, (c.lat - this.origin[1]) * LAT * .5, grow * size);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
      gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 5, this.n); gl.bindVertexArray(null); gl.enable(gl.BLEND);
    }
  };

  // hoạ tiết cửa sổ: 5 cột x 5 tầng, vài ô sáng đèn
  window.windowPattern = () => {
    const n = 5, s = 20, c = Object.assign(document.createElement('canvas'), { width: n * s, height: n * s }), g = c.getContext('2d'), lit = [3, 11, 17, 24];
    g.fillStyle = C.wall; g.fillRect(0, 0, n * s, n * s);
    for (let i = 0; i < n * n; i++) { const x = (i % n) * s, y = Math.floor(i / n) * s; g.fillStyle = lit.includes(i) ? '#F6D978' : '#9DB4BA'; g.fillRect(x + 5, y + 4, 10, 11); g.strokeStyle = '#6E7D82'; g.lineWidth = 1.4; g.strokeRect(x + 5, y + 4, 10, 11); g.beginPath(); g.moveTo(x + 10, y + 4); g.lineTo(x + 10, y + 15); g.stroke(); }
    return g.getImageData(0, 0, n * s, n * s);
  };
})();
