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
  // Bán tải chở 750 kg (tấn, mét). Tải trọng do chủ xe cho biết; kích thước và tổng khối lượng là cỡ phổ biến, sửa theo đăng kiểm.
  // Vẫn tính theo luật xe tải để tránh đường có biển cấm tải. Chở hàng cao hơn nóc xe thì tăng height.
  truck: { weight: 3, height: 1.9, width: 1.9, length: 5.4, axle_load: 1.9, axle_count: 2, low_class_penalty: 0, low_class_factor: 1 },
  modes: {
    moto:  { label: 'Xe máy', costing: 'motor_scooter' },
    car:   { label: 'Ô tô', costing: 'auto' },
    truck: { label: 'Bán tải', costing: 'truck' },
    walk:  { label: 'Đi bộ', costing: 'pedestrian' },
  },
};
