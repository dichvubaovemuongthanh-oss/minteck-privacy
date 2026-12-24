(() => {
const $ = (id) => document.getElementById(id), C = window.C, N = window.Nav, body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const P = { search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5 21 21', back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6 6 18', swap: 'M8 4v15M8 19l-4-4M8 19l4-4M16 20V5M16 5l-4 4M16 5l4 4', me: 'M12 3l8 18-8-5-8 5z', pin: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.800 12 21 12 21zM12 7.500a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400z', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.500V12l3 2', on: 'M4 9.500v5h3.500L12 18V6L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', off: 'M4 9.500v5h3.500L12 18V6L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  up: 'M12 20V5M6 11l6-6 6 6', r: 'M6 20v-7a4 4 0 0 1 4-4h9M14.500 4.500 19 9l-4.500 4.500', l: 'M18 20v-7a4 4 0 0 0-4-4H5M9.500 4.500 5 9l4.500 4.500', sr: 'M8 20v-6l8-8M10 5.500h6.500V12', sl: 'M16 20v-6L8 6M14 5.500H7.500V12', hr: 'M7 20V5l9 10M16.500 9v6.500H10', hl: 'M17 20V5L8 15M7.500 9v6.500H14', ur: 'M7 20V9a4.500 4.500 0 0 1 9 0v7M12 12.500l4 4 4-4', ul: 'M17 20V9a4.500 4.500 0 0 0-9 0v7M12 12.500l-4 4-4-4', round: 'M12 21v-4a5.500 5.500 0 1 0-5.200-3.700M3.600 10.600l3.200 2.700 2.600-3.200', flag: 'M6 21V4M6 4.500h12l-3 4 3 4H6', boat: 'M4 14h16l-2.500 5h-11zM12 14V4l6 7h-6' };
const icon = (k) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', P[k] || P.up); s.append(p); return s; };
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
document.querySelectorAll('[data-i]').forEach((e) => e.append(icon(e.dataset.i)));
document.querySelectorAll('.x').forEach((e) => e.append(icon('x')));
$('back').append(icon('back')); $('swap').append(icon('swap')); $('recenter').append(icon('me')); $('mute').append(icon('on'));

const S = { view: 'home', me: null, from: null, to: null, picking: 'to', mode: store.get('mode', 'moto'), routes: [], pick: 0, muted: store.get('muted', false), drive: null, follow: true };
if (!CONFIG.modes[S.mode]) S.mode = 'moto';
const ME = { me: true, name: 'Vị trí của tôi' };

let toastT; const toast = (t) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200); };
const sheetH = () => $('sheet').offsetHeight;
new ResizeObserver(() => document.documentElement.style.setProperty('--sheet', sheetH() + 'px')).observe($('sheet'));
const show = (v) => { S.view = v; body.dataset.view = v; document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === v)); $('sheet').scrollTop = 0; };

// ---------- bản đồ
const last = store.get('last', null), hash = location.hash.match(/^#to=(-?[\d.]+),(-?[\d.]+)(?:,(.*))?$/);
const map = new maplibregl.Map({ container: 'map', style: mapStyle(), center: last || CONFIG.center, zoom: 12.6, pitch: 0, maxPitch: 68, attributionControl: false, fadeDuration: 150, pixelRatio: Math.min(devicePixelRatio, 2) });
map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Tìm đường: Valhalla / FOSSGIS · Tìm kiếm: Photon · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Báo lỗi bản đồ</a>' }), 'bottom-left');
map.touchZoomRotate.enableRotation();
map.on('styleimagemissing', (e) => { if (e.id === 'windows' && !map.hasImage('windows')) map.addImage('windows', windowPattern(), { pixelRatio: 2 }); });
const car = new Vehicle(), trees = new Trees(); let ready = false, bad = false;
const fc = (...f) => ({ type: 'FeatureCollection', features: f }), line = (c, p = {}) => ({ type: 'Feature', properties: p, geometry: { type: 'LineString', coordinates: c } });
map.on('error', (e) => { if (!bad && e.sourceId === 'omt') { bad = true; toast('Chưa tải được bản đồ. Kiểm tra mạng rồi mở lại.'); } });
map.on('load', () => {
  const cv = Object.assign(document.createElement('canvas'), { width: 36, height: 36 }), g = cv.getContext('2d');
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(13, 8); g.lineTo(23, 18); g.lineTo(13, 28); g.stroke();
  map.addImage('chev', g.getImageData(0, 0, 36, 36), { pixelRatio: 2 });
  for (const s of ['alt', 'route', 'done']) map.addSource(s, { type: 'geojson', data: fc(), lineMetrics: s === 'route', tolerance: .2 });
  const w = (k) => ['interpolate', ['linear'], ['zoom'], 8, 4 * k, 14, 7 * k, 17, 15 * k, 19, 24 * k], lay = { 'line-cap': 'round', 'line-join': 'round' };
  const add = (id, source, paint) => map.addLayer({ id, type: 'line', source, layout: lay, paint }, 'names');
  add('alt-ink', 'alt', { 'line-color': C.deep, 'line-width': w(1.05), 'line-opacity': .55 }); add('alt', 'alt', { 'line-color': C.alt, 'line-width': w(.75) });
  add('route-ink', 'route', { 'line-color': C.deep, 'line-width': w(1.35) }); add('route', 'route', { 'line-color': C.route, 'line-width': w(1) });
  add('done', 'done', { 'line-color': C.done, 'line-width': w(1) });
  map.addLayer({ id: 'chev', type: 'symbol', source: 'route', layout: { 'symbol-placement': 'line', 'symbol-spacing': 70, 'icon-image': 'chev', 'icon-size': ['interpolate', ['linear'], ['zoom'], 12, .5, 17, .9], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'map' } }, 'names');
  map.addLayer(trees, 'poi'); map.addLayer(car);
  map.on('click', 'alt', (e) => { if (S.view === 'route') choose(+e.features[0].properties.i); });
  setTimeout(() => document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'), 6000);
  ready = true; if (S.routes.length) draw(true);
});
map.on('dragstart', () => { S.follow = false; $('recenter').classList.add('off'); });
const pinEl = (color, inner) => { const e = el('div', 'pin'); e.innerHTML = `<svg viewBox="0 0 46 58"><path d="M23 56S43 36 43 22A20 20 0 0 0 3 22c0 14 20 34 20 34z" fill="${color}" stroke="#024450" stroke-width="3"/><circle cx="23" cy="22" r="8" fill="${inner}"/></svg>`; return e; };
const pinTo = new maplibregl.Marker({ element: pinEl(C.yellow, C.deep), anchor: 'bottom' }), pinFrom = new maplibregl.Marker({ element: pinEl('#fff', C.route), anchor: 'bottom' });
const meDot = new maplibregl.Marker({ element: el('div', 'dot') }), rings = new maplibregl.Marker({ element: el('div', 'rings', el('i'), el('i'), el('i')) });

// ---------- mở màn: logo co thành chấm, sóng màu mở bản phác, máy lao xuống
const wave = (at) => { if (calm) return; const i = $('ink'), p = map.project(at); i.style.setProperty('--x', p.x + 'px'); i.style.setProperty('--y', p.y + 'px'); i.className = 'on'; void i.offsetWidth; i.classList.add('wave'); setTimeout(() => { i.className = ''; }, 1750); };
$('ink').className = 'on';
const intro = () => {
  $('splash').classList.add('go'); setTimeout(() => $('splash').remove(), 600);
  setTimeout(() => { $('ink').className = ''; wave(map.getCenter()); if (S.view === 'home') map.flyTo({ zoom: 15.9, pitch: 52, bearing: -18, duration: calm ? 0 : 2400, padding: { top: 0, bottom: sheetH(), left: 0, right: 0 } }); }, 380);
};
const idle = new Promise((r) => { map.once('idle', r); setTimeout(r, 4500); });
Promise.all([idle, new Promise((r) => setTimeout(r, 500))]).then(async () => {
  intro();
  if (hash) { let n = ''; try { n = decodeURIComponent(hash[3] || ''); } catch {} setTimeout(() => openPlace({ name: n || 'Điểm được gửi', addr: `${hash[1]}, ${hash[2]}`, at: [+hash[2], +hash[1]] }), 900); return; }
  // chỉ tự lấy vị trí khi người dùng đã từng cho phép
  try { if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') { const p = await locate(); if (S.view === 'home') map.easeTo({ center: p, duration: 1200 }); } } catch {}
});

// ---------- vị trí
const setMe = (c) => { S.me = { p: [c.longitude, c.latitude], acc: c.accuracy, v: c.speed, h: c.heading, t: performance.now() }; store.set('last', S.me.p); if (S.view !== 'drive') meDot.setLngLat(S.me.p).addTo(map); return S.me.p; };
const geoErr = (e) => Object.assign(new Error(!window.isSecureContext ? 'Định vị chỉ chạy khi app mở bằng địa chỉ https.' : e?.code === 1 ? 'Chưa có quyền vị trí. Bật Dịch vụ định vị cho trình duyệt trong Cài đặt, hoặc chọn điểm đi bằng tay.' : 'Chưa bắt được vị trí. Ra chỗ thoáng rồi thử lại, hoặc chọn điểm đi bằng tay.'), { geo: true });
const locate = () => S.me && performance.now() - S.me.t < 20000 ? Promise.resolve(S.me.p) : new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((r) => ok(setMe(r.coords)), (e) => no(geoErr(e)), { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }) : no(geoErr()));
$('recenter').onclick = async () => {
  S.follow = true; $('recenter').classList.remove('off');
  if (S.view === 'drive') return;
  try { map.flyTo({ center: await locate(), zoom: 16.2, pitch: 52, duration: 1300 }); } catch (e) { toast(e.message); }
};

// ---------- tìm địa điểm
let seq = 0, typing;
const hit = (p, ic, fn) => { const b = el('button', 'hit', el('span', '', icon(ic)), el('span', '', el('b', '', p.name), p.addr ? el('small', '', p.addr) : null)); b.onclick = fn; return b; };
const recents = () => store.get('recent', []);
const remember = (p) => { if (!p.me) store.set('recent', [{ name: p.name, addr: p.addr, at: p.at }, ...recents().filter((r) => N.dist(r.at, p.at) > 30)].slice(0, 8)); };
const home = () => { $('recent').replaceChildren(...recents().slice(0, 3).map((p) => hit(p, 'clock', () => openPlace(p)))); };
const pickPlace = (p) => { $('search').hidden = true; $('q').blur(); if (S.view === 'route') { S[S.picking] = p; remember(p); plan(); } else openPlace(p); };
const idleHits = () => $('hits').replaceChildren(...(S.view === 'route' ? [hit({ name: ME.name, addr: 'Dùng định vị của máy' }, 'me', () => pickPlace(ME))] : []), ...recents().map((p) => hit(p, 'clock', () => pickPlace(p))));
const openSearch = (which) => { S.picking = which; $('search').hidden = false; $('q').value = ''; $('q').placeholder = which === 'from' ? 'Đi từ đâu?' : 'Tên đường, địa điểm, link hoặc tọa độ'; idleHits(); $('q').focus(); };
const note = (t) => el('p', 'msg', t);
const find = async () => {
  const q = $('q').value.trim(), id = ++seq; if (q.length < 2) return idleHits();
  const at = N.parse(q); if (at) return $('hits').replaceChildren(hit({ name: 'Điểm theo tọa độ', addr: `${at[1]}, ${at[0]}` }, 'pin', async () => pickPlace(await named(at))));
  if (/goo\.gl|maps\.app/i.test(q)) return $('hits').replaceChildren(note('Link rút gọn chưa đọc được tọa độ. Mở link đó trong trình duyệt rồi dán địa chỉ đầy đủ vào đây.'));
  try { const c = S.me?.p || map.getCenter().toArray(), r = await N.search(q, c); if (id !== seq) return; $('hits').replaceChildren(...(r.length ? r.map((p) => hit(p, 'pin', () => pickPlace(p))) : [note('Không thấy địa điểm này. Thử tên đường kèm quận, hoặc nhấn giữ trên bản đồ để chọn điểm.')])); }
  catch { if (id === seq) $('hits').replaceChildren(note('Chưa tìm được. Kiểm tra mạng rồi thử lại.')); }
};
$('q').oninput = () => { clearTimeout(typing); seq++; typing = setTimeout(find, 450); };
$('q').onkeydown = (e) => { if (e.key === 'Enter') { clearTimeout(typing); find(); } };
$('open').onclick = () => openSearch('to'); $('back').onclick = () => { seq++; $('search').hidden = true; };
$('from').onclick = () => openSearch('from'); $('to').onclick = () => openSearch('to');
const named = async (at) => { try { const r = await N.reverse(at); if (r) return { ...r, at }; } catch {} return { name: 'Điểm đã chọn', addr: `${at[1].toFixed(5)}, ${at[0].toFixed(5)}`, at }; };

let hold; const cancel = () => clearTimeout(hold);
const press = (e) => { cancel(); if (e.originalEvent.touches?.length > 1 || !['home', 'place'].includes(S.view)) return; const at = e.lngLat.toArray(); hold = setTimeout(async () => { navigator.vibrate?.(12); const p = { name: 'Đang xem địa chỉ…', addr: '', at }; openPlace(p, true); const r = await named(at); if (S.cur === p) openPlace(r, true); }, 520); };
map.on('touchstart', press); map.on('mousedown', press); for (const k of ['touchend', 'touchcancel', 'mouseup', 'move', 'touchmove']) map.on(k, cancel);

const openPlace = (p, still) => {
  S.cur = p; $('pname').textContent = p.name; $('paddr').textContent = p.addr || ''; show('place'); pinTo.setLngLat(p.at).addTo(map);
  if (!still) map.flyTo({ center: p.at, zoom: 16.3, pitch: 52, duration: calm ? 0 : 1700, padding: { top: 60, bottom: sheetH(), left: 0, right: 0 } });
};
$('go').onclick = () => { S.to = S.cur; S.from = ME; remember(S.cur); show('route'); plan(); };
$('share').onclick = async () => {
  const p = S.cur, url = `${location.href.split('#')[0]}#to=${p.at[1].toFixed(6)},${p.at[0].toFixed(6)},${encodeURIComponent(p.name)}`;
  try { if (navigator.share) await navigator.share({ title: p.name, url }); else { await navigator.clipboard.writeText(url); toast('Đã chép link địa điểm.'); } } catch (e) { if (e.name !== 'AbortError') toast('Máy không cho chép link.'); }
};

// ---------- tính tuyến
let planId = 0;
const enable = (on) => ['start', 'preview', 'list'].forEach((k) => { $(k).disabled = !on; });
const setRoutes = (r) => { S.routes = r; S.pick = 0; };
const plan = async () => {
  const id = ++planId; $('from').textContent = S.from.name; $('to').textContent = S.to.name; $('steps').hidden = true; $('list').textContent = 'Các chặng'; setRoutes([]); draw(); enable(false);
  $('result').replaceChildren(el('div', 'wait'));
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-checked', b.dataset.m === S.mode));
  try {
    const at = async (p) => (p.me ? await locate() : p.at), a = await at(S.from), b = await at(S.to); if (id !== planId) return;
    S.a = a; S.b = b; pinTo.setLngLat(b).addTo(map); S.from.me ? pinFrom.remove() : pinFrom.setLngLat(a).addTo(map);
    if (N.dist(a, b) < 15) throw Object.assign(new Error(), { same: true });
    const r = await N.route(a, b, S.mode); if (id !== planId || S.view !== 'route') return;
    setRoutes(r); enable(true); options(); fit(); draw(true);
  } catch (e) {
    if (id !== planId || S.view !== 'route') return; const again = el('button', '', 'Thử lại'); again.onclick = plan;
    $('result').replaceChildren(el('div', 'msg', e.geo ? e.message : e.same ? 'Điểm đi và điểm đến trùng nhau.' : e.noroute ? 'Không có đường nối hai điểm này cho phương tiện đã chọn. Đổi phương tiện hoặc dời điểm ra sát đường.' : 'Chưa tính được đường. Dịch vụ đang bận hoặc mất mạng.', el('br'), again));
  }
};
const clock = (sec) => new Date(Date.now() + sec * 1000).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const options = () => $('result').replaceChildren(...S.routes.map((r, i) => {
  const via = r.steps.filter((s) => s.street).map((s, k, a) => [s.street, (r.steps[r.steps.indexOf(s) + 1]?.s ?? r.len) - s.s]).sort((x, y) => y[1] - x[1])[0]?.[0];
  const b = el('button', 'opt', el('b', '', N.time(r.time)), el('span', '', `${N.meters(r.len)}, đến lúc ${clock(r.time)}`, via ? el('br') : null, via ? `qua ${via}` : null)); b.setAttribute('aria-pressed', i === S.pick); b.onclick = () => choose(i); return b;
}));
const choose = (i) => { if (i === S.pick) return; S.pick = i; options(); $('steps').hidden = true; $('list').textContent = 'Các chặng'; draw(true); };
const cur = () => S.routes[S.pick];
const fit = () => { const b = new maplibregl.LngLatBounds(); S.routes.forEach((r) => r.path.pts.forEach((p) => b.extend(p))); const old = map.getPadding(), zero = { top: 0, bottom: 0, left: 0, right: 0 }; map.setPadding(zero); const cam = map.cameraForBounds(b, { padding: { top: 90, bottom: Math.min(sheetH() + 40, innerHeight * .68), left: 46, right: 60 }, bearing: 0, maxZoom: 16.5 }); map.setPadding(old); if (cam) map.easeTo({ ...cam, zoom: cam.zoom - .15, pitch: 28, padding: zero, duration: calm ? 0 : 1300 }); };
let grow = 0;
const gradient = (k) => { const v = k >= 1 ? null : (c) => ['step', ['line-progress'], c, Math.max(1e-4, k), 'rgba(0,0,0,0)']; map.setPaintProperty('route', 'line-gradient', v && v(C.route)); map.setPaintProperty('route-ink', 'line-gradient', v && v(C.deep)); map.setLayoutProperty('chev', 'visibility', v ? 'none' : 'visible'); };
const draw = (anim) => {
  if (!ready) return; const r = cur(), id = ++grow; trees.setRoute(r ? r.path.pts : null);
  map.getSource('alt').setData(fc(...S.routes.map((q, i) => line(q.path.pts, { i })).filter((_, i) => i !== S.pick)));
  map.getSource('done').setData(fc()); if (!r) { map.getSource('route').setData(fc()); return; }
  gradient(anim && !calm ? 0 : 1); map.getSource('route').setData(fc(line(r.path.pts)));
  if (!anim || calm) return; const t0 = performance.now() + 250; // tuyến tự vẽ
  const tick = (t) => { if (id !== grow) return; const x = Math.max(0, Math.min(1, (t - t0) / 1100)); gradient(x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2); if (x < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
};
$('modes').append(...Object.entries(CONFIG.modes).map(([k, m]) => { const b = el('button', '', m.label); b.dataset.m = k; b.setAttribute('role', 'radio'); b.onclick = () => { S.mode = k; store.set('mode', k); plan(); }; return b; }));
$('swap').onclick = () => { [S.from, S.to] = [S.to, S.from]; plan(); };
$('list').onclick = () => { const o = $('steps'); o.hidden = !o.hidden; $('list').textContent = o.hidden ? 'Các chặng' : 'Thu gọn'; if (o.hidden) return; const st = cur().steps; o.replaceChildren(...st.map((s, i) => el('li', '', icon(s.icon), el('span', '', s.full), el('span', '', st[i + 1] ? N.meters(st[i + 1].s - s.s) : '')))); };
const reset = () => { planId++; setRoutes([]); draw(); [pinTo, pinFrom, rings].forEach((m) => m.remove()); car.pos = null; map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); map.triggerRepaint(); home(); show('home'); if (S.me) meDot.setLngLat(S.me.p).addTo(map); };
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = reset; });

// ---------- giọng đọc
let voice; const loadVoice = () => { voice = window.speechSynthesis?.getVoices().find((v) => /^vi/i.test(v.lang)); }; loadVoice(); window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoice);
const say = (t) => { if (S.muted || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'vi-VN'; if (voice) u.voice = voice; speechSynthesis.cancel(); speechSynthesis.speak(u); };
const muteUi = () => { $('mute').replaceChildren(icon(S.muted ? 'off' : 'on')); $('mute').setAttribute('aria-pressed', S.muted); }; muteUi();
$('mute').onclick = () => { S.muted = !S.muted; store.set('muted', S.muted); if (S.muted) window.speechSynthesis?.cancel(); muteUi(); };

// ---------- dẫn đường và xem trước dùng chung một vòng lặp
let raf, watch, lock;
const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.drive && !S.drive.sim) wake(); });
const begin = (sim) => {
  const r = cur(); if (!r) return; show('drive'); S.follow = true; $('recenter').classList.remove('off'); [meDot, pinFrom, rings].forEach((m) => m.remove());
  map.getSource('alt')?.setData(fc()); draw(); car.kind = S.mode;
  const c = map.getCenter();
  S.drive = { r, sim, s: 0, target: 0, v: 0, tFix: performance.now(), i: 1, said: {}, off: 0, offT: 0, last: 0, t0: performance.now(), t: performance.now(), dur: Math.min(55, Math.max(14, r.len / 90)), cam: { c: [c.lng, c.lat], z: map.getZoom(), p: map.getPitch(), b: map.getBearing() }, bear: r.path.dir(0) };
  map.stop(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
};
const mix = (a, b, k) => a + (b - a) * k, turnMix = (a, b, k) => a + ((b - a + 540) % 360 - 180) * k;
const loop = (now) => {
  const D = S.drive; if (!D) return; const dt = Math.min(.1, (now - D.t) / 1000); D.t = now; const { path } = D.r;
  if (D.sim) { const x = Math.min(1, Math.max(0, (now - D.t0 - 1200) / 1000 / D.dur)), e = .06, y = x < e ? x * x / (2 * e) : x > 1 - e ? 1 - e - (1 - x) ** 2 / (2 * e) : x - e / 2; D.s = path.len * Math.min(1, y / (1 - e)); D.v = path.len / D.dur; }
  else { // nối mượt giữa hai lần định vị, tự tiến theo tốc độ tối đa 2,5 giây
    const goal = Math.min(path.len, D.target + D.v * Math.min(2.5, (now - D.tFix) / 1000)), d = goal - D.s; if (d > 0 || d < -25) D.s += d * (1 - Math.exp(-dt * 2.6)); }
  const p = path.at(D.s), k = (q) => (calm ? 1 : 1 - Math.exp(-dt * q)), look = Math.max(14, Math.min(120, D.v * .8));
  D.bear = turnMix(D.bear, path.dir(D.s, look), k(D.sim ? 4 : 3)); car.pos = p; car.bearing = D.bear; car.pop = Math.min(1, (now - D.t0) / 450);
  const far = map.getCanvas().clientHeight * 2 * 73000 / 1.6, z = Math.max(12.4, Math.min(S.mode === 'walk' ? 17.8 : 17.1, Math.log2(far / Math.max(8, D.v * (D.sim ? 3.2 : 30)))));
  if (S.follow) {
    const m = D.cam, q = Math.min(1, (now - D.t0) / 1800), ease = q * q * (3 - 2 * q);
    m.z = mix(m.z, z, k(1.8)); m.p = mix(m.p, 58, k(1.8)); m.b = turnMix(m.b, D.bear + 7 * Math.sin(now / 5200), k(1.9)); m.c = [mix(m.c[0], p[0], ease), mix(m.c[1], p[1], ease)];
    map.jumpTo({ center: m.c, zoom: m.z, pitch: m.p, bearing: m.b, padding: { top: innerHeight * .34, bottom: sheetH(), left: 0, right: 0 } });
  } else { const c = map.getCenter(); D.cam = { c: [c.lng, c.lat], z: map.getZoom(), p: map.getPitch(), b: map.getBearing() }; D.t0 = Math.max(D.t0, D.sim ? 0 : now - 900); map.triggerRepaint(); }
  if (now - D.last > 180) { D.last = now; hud(D); }
  if (S.drive) raf = requestAnimationFrame(loop);
};
const hud = (D) => {
  const { path, steps, time } = D.r; while (D.i < steps.length - 1 && steps[D.i].s < D.s - 6) D.i++;
  const st = steps[D.i], d = Math.max(0, st.s - D.s), after = steps[D.i + 1], left = path.len - D.s, secs = time * left / path.len;
  map.getSource('done')?.setData(D.s > 2 ? fc(line(path.slice(0, D.s))) : fc());
  if ($('turn').dataset.k !== st.icon) { $('turn').dataset.k = st.icon; $('turn').replaceChildren(icon(st.icon)); }
  $('big').textContent = d < 15 ? 'Ngay đây' : N.meters(d); $('small').textContent = st.full;
  const near = after && after.s - st.s < 160; $('next').classList.toggle('on', !!near); if (near && $('next').dataset.k !== String(D.i)) { $('next').dataset.k = D.i; $('next').replaceChildren(icon(after.icon), `Rồi ${after.text[0].toLowerCase()}${after.text.slice(1)}`); }
  $('eta').textContent = clock(secs); $('eta').parentNode.hidden = D.sim; $('stop').textContent = D.sim ? 'Dừng xem' : 'Dừng'; $('left').textContent = N.time(secs); $('dist').textContent = N.meters(left); $('trail').style.setProperty('--p', (100 * D.s / path.len).toFixed(1) + '%');
  if (!D.sim) speak(D, st, d); if (left < (D.sim ? 1 : Math.min(25, path.len / 3))) arrive(D);
};
const low = (t) => t[0].toLowerCase() + t.slice(1);
const speak = (D, st, d) => {
  const walk = S.mode === 'walk', near = walk ? 30 : Math.max(70, D.v * 9), far = walk ? 0 : Math.max(350, D.v * 32), key = D.i;
  if (d <= near && !(D.said[key] & 2)) { D.said[key] = 3; say(d < 25 ? st.full : `Còn ${N.spoken(d)}, ${low(st.full)}`); } else if (d <= far && d > near * 1.8 && !D.said[key]) { D.said[key] = 1; say(`Còn ${N.spoken(d)}, ${low(st.full)}`); }
};
const stopDrive = () => { S.drive = null; cancelAnimationFrame(raf); if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; lock?.release?.().catch(() => {}); lock = null; window.speechSynthesis?.cancel(); };
const arrive = (D) => {
  const sim = D.sim, end = D.r.path.pts.at(-1); stopDrive(); if (sim) { show('route'); car.pos = null; draw(); if (S.me && S.from.me) meDot.setLngLat(S.me.p).addTo(map); fit(); return; }
  $('next').classList.remove('on'); $('turn').dataset.k = 'flag'; $('turn').replaceChildren(icon('flag')); $('big').textContent = 'Đã tới nơi'; $('small').textContent = S.to.name; $('dname').textContent = S.to.name;
  show('done'); say('Đã tới nơi'); rings.setLngLat(end).addTo(map); map.easeTo({ center: end, zoom: 17.2, pitch: 60, bearing: map.getBearing() + 70, duration: calm ? 0 : 6000, padding: { top: 120, bottom: sheetH(), left: 0, right: 0 } });
};
$('finish').onclick = reset;
$('stop').onclick = () => { stopDrive(); show('route'); car.pos = null; draw(); if (S.me) meDot.setLngLat(S.me.p).addTo(map); fit(); };
$('preview').onclick = () => begin(true);
$('start').onclick = async () => {
  $('start').disabled = true; if (!S.muted) say('Bắt đầu'); // iPhone chỉ cho đọc sau khi chạm nút
  try {
    const me = await locate();
    if (cur().path.project(me).d > 80) { toast('Tính lại đường từ vị trí hiện tại của bạn.'); const r = await N.route(me, S.b, S.mode); S.from = ME; $('from').textContent = ME.name; setRoutes(r); options(); }
    if (S.view !== 'route') return; begin(false); wake();
    watch = navigator.geolocation.watchPosition((r) => fix(r.coords), (e) => { if (e.code === 1) { toast(geoErr(e).message); $('stop').click(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  } catch (e) { toast(e.geo ? e.message : e.noroute ? 'Không có đường từ vị trí của bạn tới đó.' : 'Chưa tính được đường. Thử lại sau ít phút.'); } finally { $('start').disabled = false; }
};
const fix = (c) => {
  setMe(c); const D = S.drive; if (!D || D.sim) return; const me = S.me.p, now = performance.now(); let q = D.r.path.project(me, D.target - 60, D.target + 1500); if (q.d > 45) { const g = D.r.path.project(me); if (g.d < q.d - 20) q = g; }
  if (q.d <= Math.max(40, Math.min(80, (c.accuracy || 0) * 1.2))) { const sec = (now - D.tFix) / 1000, v = c.speed >= 0 && c.speed != null ? c.speed : Math.max(0, (q.s - D.target) / Math.max(.5, sec)); if (Math.abs(q.s - D.target) > 400) { D.i = 1; } D.v = mix(D.v, Math.min(45, v), .5); D.target = q.s; D.tFix = now; D.off = 0; return; }
  if (c.accuracy > 100) return; if (!D.off++) D.offT = now; if (D.off >= 3 && now - D.offT > 4000 && now - (D.re || 0) > 12000) reroute(D, me, c.heading >= 0 && c.speed > 2 ? c.heading : null);
};
const reroute = async (D, me, h) => {
  D.re = performance.now(); $('small').textContent = 'Lệch tuyến, đang tính lại đường'; say('Đang tính lại đường');
  try { const [r] = await N.route(me, S.b, S.mode, h, true); if (S.drive !== D) return; setRoutes([r]); options(); draw(); Object.assign(D, { r, s: 0, target: 0, i: 1, said: {}, off: 0, tFix: performance.now() }); } catch { if (S.drive === D) toast('Chưa tính lại được đường, sẽ thử lại.'); }
};
home(); show('home');
if (window.__TEST__) Object.assign(window.__TEST__, { S, map, car, trees, fix, begin });
})();
