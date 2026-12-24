// Xe khối hộp vẽ thẳng vào WebGL của bản đồ, luôn cỡ gần như cố định trên màn hình.
(() => {
  // [x, y, z, rộng, dài, cao, màu]; mũi xe hướng +y, mét
  const M = {
    truck: [[0, 0, .45, 1.95, 5.3, .7, '#07A283'], [0, .45, 1.15, 1.7, 2, .75, '#024450'], [0, .4, 1.9, 1.6, 1.75, .08, '#FFFFFF'],
      [-.9, -1.65, 1.15, .14, 1.95, .38, '#07A283'], [.9, -1.65, 1.15, .14, 1.95, .38, '#07A283'], [0, -2.58, 1.15, 1.95, .14, .38, '#07A283'], [0, -1.6, 1.15, 1.4, 1.5, .55, '#F0EE12'],
      ...[-1.65, 1.7].flatMap((y) => [-.95, .95].map((x) => [x, y, 0, .35, .9, .9, '#2A2D30']))],
    car: [[0, 0, .35, 1.9, 4.6, .75, '#07A283'], [0, -.25, 1.1, 1.6, 2.4, .7, '#024450'], [0, -.25, 1.8, 1.5, 2.1, .08, '#FFFFFF'],
      ...[-1.4, 1.4].flatMap((y) => [-.9, .9].map((x) => [x, y, 0, .3, .8, .8, '#2A2D30']))],
    moto: [[0, 0, .7, .55, 2.2, .55, '#07A283'], [0, 1.65, 0, .3, 1.1, 1.1, '#2A2D30'], [0, -1.5, 0, .3, 1.1, 1.1, '#2A2D30'], [0, 1.15, 1.2, 1.3, .25, .25, '#2A2D30'],
      [0, -.25, 1.25, .85, .6, 1.15, '#024450'], [0, -.2, 2.4, .6, .65, .6, '#F0EE12'], [0, -1.25, 1.25, .9, .8, .8, '#FFFFFF']],
    walk: [[-.35, .15, 0, .4, .5, 1.3, '#024450'], [.35, -.15, 0, .4, .5, 1.3, '#024450'], [0, 0, 1.3, 1.25, .7, 1.4, '#07A283'], [0, 0, 2.75, .7, .7, .75, '#F0EE12']],
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
  const build = (boxes) => {
    const tri = [], ln = [];
    for (const [x, y, z, w, l, h, c] of boxes) {
      const o = [x, y, z + h / 2], s = [w / 2, l / 2, h / 2], k = rgb(c);
      for (const [n, u, v] of F) {
        const shade = .74 + .26 * Math.max(0, n[0] * -.45 + n[1] * .35 + n[2] * .82) / .82;
        const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [0, 1, 2].map((i) => o[i] + s[i] * (n[i] + a * u[i] + b * v[i])));
        for (const i of [0, 1, 2, 0, 2, 3]) tri.push(...P[i], ...k.map((q) => q * shade), 1);
        for (const i of [0, 1, 1, 2, 2, 3, 3, 0]) ln.push(...P[i], .1, .12, .14, 1);
      }
    }
    return { tri, ln };
  };
  const shadow = (() => { // bóng tròn mềm dưới xe
    const v = [], n = 28, a = (i) => (i / n) * Math.PI * 2;
    for (let i = 0; i < n; i++) v.push(0, 0, .02, 0, 0, 0, .38, Math.cos(a(i)) * 2.2, Math.sin(a(i)) * 3.9, .02, 0, 0, 0, 0, Math.cos(a(i + 1)) * 2.2, Math.sin(a(i + 1)) * 3.9, .02, 0, 0, 0, 0);
    return v;
  })();
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

  window.Vehicle = class {
    constructor() { this.id = 'vehicle'; this.type = 'custom'; this.renderingMode = '3d'; this.pos = null; this.bearing = 0; this.kind = 'moto'; this.pop = 1; this.buf = {}; }
    onAdd(map, gl) {
      this.map = map; this.buf = {};
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const p = this.prog = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec4 c;uniform mat4 m;varying vec4 v;void main(){gl_Position=m*vec4(p,1.);v=c;}'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec4 v;void main(){gl_FragColor=vec4(v.rgb*v.a,v.a);}'));
      gl.linkProgram(p);
      this.a = gl.getAttribLocation(p, 'p'); this.c = gl.getAttribLocation(p, 'c'); this.m = gl.getUniformLocation(p, 'm');
      this.shadow = this.make(gl, shadow);
    }
    make(gl, arr) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); return { b, n: arr.length / 7 }; }
    render(gl, args) {
      if (!this.pos || this.pop <= 0) return;
      const g = this.buf[this.kind] ||= (() => { const q = build(M[this.kind]); return { tri: this.make(gl, q.tri), ln: this.make(gl, q.ln) }; })();
      const mc = maplibregl.MercatorCoordinate.fromLngLat(this.pos, 0), u = mc.meterInMercatorCoordinateUnits();
      const mpp = 40075016.7 * Math.cos(this.pos[1] * Math.PI / 180) / (512 * 2 ** this.map.getZoom());
      const s = u * this.pop * Math.max(mpp * (this.kind === 'walk' ? 17 : 14), .9), b = this.bearing * Math.PI / 180, co = Math.cos(b) * s, si = Math.sin(b) * s;
      // trục y của Mercator hướng xuống nam
      const model = [co, si, 0, 0, si, -co, 0, 0, 0, 0, s, 0, mc.x, mc.y, 0, 1];
      gl.useProgram(this.prog);
      gl.uniformMatrix4fv(this.m, false, new Float32Array(mul(Array.from(args.defaultProjectionData.mainMatrix), model)));
      gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const draw = (o, mode) => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.enableVertexAttribArray(this.a); gl.vertexAttribPointer(this.a, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(this.c); gl.vertexAttribPointer(this.c, 4, gl.FLOAT, false, 28, 12); gl.drawArrays(mode, 0, o.n); };
      gl.disable(gl.DEPTH_TEST); draw(this.shadow, gl.TRIANGLES);
      // xoá chiều sâu để nhà cao không che mất xe
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthRange(0, 1); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); draw(g.tri, gl.TRIANGLES); gl.disable(gl.POLYGON_OFFSET_FILL); draw(g.ln, gl.LINES);
    }
  };
})();
