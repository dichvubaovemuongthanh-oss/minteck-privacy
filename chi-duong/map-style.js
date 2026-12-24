// Bản đồ kiểu phác mực: gần như đơn sắc để tuyến đường nổi nhất khung.
window.C = {
  paper: '#FBFAF6', ink: '#2A2D30', road: '#FFFFFF', casing: '#8E9194', wall: '#EFE8DC', roof: '#FBF7EF',
  grass: '#DDEBC6', tree: '#C3DDA2', water: '#A9DCE2', deep: '#024450', night: '#01262E',
  route: '#00A67C', done: '#A6DCCB', alt: '#9FB3B2', yellow: '#F0EE12', lime: '#A3E772', teal: '#07A283',
};
window.mapStyle = () => {
  const C = window.C, S = 'omt';
  const z = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s];
  const cls = (...c) => ['match', ['get', 'class'], c, true, false];
  const surface = ['!=', ['get', 'brunnel'], 'tunnel'];
  const big = cls('motorway', 'trunk'), mid = cls('primary', 'secondary'), ter = cls('tertiary'),
    small = cls('minor', 'busway'), tiny = cls('service', 'track');
  const road = (id, f, w, minzoom, pad) => [
    { id: id + '-ink', type: 'line', source: S, 'source-layer': 'transportation', minzoom, filter: ['all', surface, f],
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: { 'line-color': C.casing, 'line-width': z(...w.map((v, i) => (i % 2 ? v + pad : v))) } },
    { id, type: 'line', source: S, 'source-layer': 'transportation', minzoom, filter: ['all', surface, f],
      layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.road, 'line-width': z(...w) } }];
  const r = [
    road('tiny', tiny, [14, .6, 16, 3, 18, 9], 14, 1.2), road('small', small, [12, .5, 15, 3, 17, 10, 19, 26], 12, 1.4),
    road('ter', ter, [10, .5, 14, 3, 17, 15, 19, 36], 10, 1.6), road('mid', mid, [8, .6, 13, 3.4, 17, 21, 19, 46], 8, 1.8),
    road('big', big, [5, .6, 12, 3.6, 17, 25, 19, 54], 5, 2.2)];
  const text = (color, halo = C.paper) => ({ 'text-color': color, 'text-halo-color': halo, 'text-halo-width': 1.6 });
  const name = ['coalesce', ['get', 'name:vi'], ['get', 'name']];
  // nhà: xa thì tường trơn, gần thì có cửa sổ; lớp mái mỏng che hoạ tiết trên nóc
  const rise = (h) => ['interpolate', ['linear'], ['zoom'], 14.4, 0, 15.7, h], H = ['coalesce', ['get', 'render_height'], 6], B = ['coalesce', ['get', 'render_min_height'], 0];
  const block = (id, min, max, paint, base = rise(B), top = rise(H)) => ({ id, type: 'fill-extrusion', source: S, 'source-layer': 'building', minzoom: min, maxzoom: max, filter: ['!=', ['get', 'hide_3d'], true],
    paint: { 'fill-extrusion-opacity': .9, 'fill-extrusion-vertical-gradient': true, 'fill-extrusion-base': base, 'fill-extrusion-height': top, ...paint } });
  const houses = [block('houses-far', 14.4, 15.4, { 'fill-extrusion-color': C.wall }), block('houses', 15.4, 24, { 'fill-extrusion-pattern': 'windows' }),
    block('roofs', 15.4, 24, { 'fill-extrusion-color': C.roof, 'fill-extrusion-opacity': 1 }, rise(H), rise(['+', H, .5]))];
  return {
    version: 8, glyphs: CONFIG.glyphs,
    light: { anchor: 'map', position: [1.3, 215, 38], color: '#fff', intensity: .32 },
    sources: { [S]: { type: 'vector', url: CONFIG.tiles } },
    layers: [
      { id: 'paper', type: 'background', paint: { 'background-color': C.paper } },
      { id: 'grass', type: 'fill', source: S, 'source-layer': 'landcover', filter: cls('grass', 'farmland', 'wetland'), paint: { 'fill-color': C.grass, 'fill-opacity': .7 } },
      { id: 'wood', type: 'fill', source: S, 'source-layer': 'landcover', filter: cls('wood'), paint: { 'fill-color': C.tree, 'fill-opacity': .8 } },
      { id: 'park', type: 'fill', source: S, 'source-layer': 'park', paint: { 'fill-color': C.grass, 'fill-opacity': .6 } },
      { id: 'water', type: 'fill', source: S, 'source-layer': 'water', paint: { 'fill-color': C.water, 'fill-outline-color': C.casing } },
      { id: 'river', type: 'line', source: S, 'source-layer': 'waterway', paint: { 'line-color': C.water, 'line-width': z(10, .6, 16, 5) } },
      { id: 'foot', type: 'line', source: S, 'source-layer': 'transportation', minzoom: 15, filter: cls('path'), paint: { 'line-color': C.casing, 'line-width': 1.1, 'line-dasharray': [3, 2.5] } },
      { id: 'rail', type: 'line', source: S, 'source-layer': 'transportation', minzoom: 11, filter: ['all', surface, cls('rail', 'transit')], paint: { 'line-color': C.casing, 'line-width': 1.6, 'line-dasharray': [5, 2] } },
      { id: 'tunnel', type: 'line', source: S, 'source-layer': 'transportation', minzoom: 11, filter: ['all', ['==', ['get', 'brunnel'], 'tunnel'], ['any', big, mid, ter]], paint: { 'line-color': C.casing, 'line-width': 2, 'line-dasharray': [2, 2] } },
      ...r.map((x) => x[0]), ...r.map((x) => x[1]),
      { id: 'footprint', type: 'line', source: S, 'source-layer': 'building', minzoom: 14, paint: { 'line-color': C.ink, 'line-width': .7, 'line-opacity': .5 } },
      { id: 'border', type: 'line', source: S, 'source-layer': 'boundary', filter: ['<=', ['get', 'admin_level'], 4], paint: { 'line-color': C.casing, 'line-width': 1, 'line-dasharray': [4, 3] } },
      // tuyến đường được chèn ngay trước lớp này
      { id: 'names', type: 'symbol', source: S, 'source-layer': 'transportation_name', minzoom: 13, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': z(13, 10, 17, 14) }, paint: text('#4B5154') },
      // nhà mọc lên khi máy lao xuống
      ...houses,
      { id: 'poi', type: 'symbol', source: S, 'source-layer': 'poi', minzoom: 15.5, filter: ['<=', ['get', 'rank'], 12], layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-max-width': 8, 'text-padding': 14 }, paint: text('#5B7076') },
      { id: 'places', type: 'symbol', maxzoom: 15.2, source: S, 'source-layer': 'place', filter: cls('city', 'town', 'village', 'suburb', 'quarter', 'province'),
        layout: { 'text-field': name, 'text-font': ['Noto Sans Bold'], 'text-size': ['match', ['get', 'class'], 'city', 19, 'town', 16, 13], 'text-max-width': 8 }, paint: text(C.deep) },
    ],
  };
};
