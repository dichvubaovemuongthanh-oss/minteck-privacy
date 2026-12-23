// Đổi thương hiệu, điểm mặc định hoặc nhà cung cấp dữ liệu tại đây.
window.CONFIG = {
  appName: 'Phác Đường',
  center: [105.8522, 21.0287],            // hồ Hoàn Kiếm, chỉ dùng khi chưa biết vị trí
  tiles: 'https://tiles.openfreemap.org/planet',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  search: 'https://photon.komoot.io',
  route: 'https://valhalla1.openstreetmap.de/route',
  // Dự phòng khi máy chủ chính lỗi. Chỉ có ô tô và đi bộ.
  routeBackup: { car: 'https://routing.openstreetmap.de/routed-car', walk: 'https://routing.openstreetmap.de/routed-foot' },
  // Bán tải chở 750 kg (tấn, mét). Kích thước và khối lượng toàn bộ là cỡ phổ biến, sửa theo đăng kiểm.
  // Tính như ô tô con: Nghị định 241/2026 áp dụng cho bán tải cabin kép, khối lượng toàn bộ đến 3,5 tấn.
  // Xe cabin đơn hoặc nặng hơn: đổi costing của truck bên dưới thành 'truck'.
  truck: { weight: 3, height: 1.9, width: 1.9, length: 5.4 },
  modes: {
    moto:  { label: 'Xe máy', costing: 'motor_scooter' },
    car:   { label: 'Ô tô', costing: 'auto' },
    truck: { label: 'Bán tải', costing: 'auto' },
    walk:  { label: 'Đi bộ', costing: 'pedestrian' },
  },
};
