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
  // Thông số xe tải dùng để tính đường (tấn, mét). Sửa theo đúng xe của bạn.
  truck: { weight: 5, height: 2.9, width: 2, length: 6.2, axle_load: 3.5 },
  modes: {
    moto:  { label: 'Xe máy', costing: 'motor_scooter' },
    car:   { label: 'Ô tô', costing: 'auto' },
    truck: { label: 'Xe tải', costing: 'truck' },
    walk:  { label: 'Đi bộ', costing: 'pedestrian' },
  },
};
