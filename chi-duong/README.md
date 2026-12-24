# Phác Đường
App chỉ đường chạy trên trình duyệt, kiểu "Phác thành phố" (skill tao-video-5). Trang tĩnh, không cần build, không cần khoá API.

- Chạy: đưa cả thư mục lên một địa chỉ **https** (GPS không chạy nếu mở file trực tiếp). Thử trên máy tính: `python3 -m http.server` rồi mở `http://localhost:8000`.
- `config.js`: tên, nhà cung cấp dữ liệu, thông số bán tải. `map-style.js`: màu bản đồ. `vehicle.js`: xe 3D. `trees.js`: cây minh hoạ (không phải vị trí cây thật) và hoạ tiết cửa sổ. `nav.js`: tuyến và lời chỉ dẫn. `app.js`: giao diện, GPS, camera.
- Dữ liệu: OpenStreetMap qua OpenFreeMap (bản đồ), Valhalla và OSRM của FOSSGIS (tìm đường, tối đa 1 yêu cầu mỗi giây, không dùng nặng), Photon của komoot (tìm kiếm). Các máy chủ này miễn phí và không cam kết hoạt động liên tục: nếu mở cho đông khách thì đổi sang dịch vụ trả phí hoặc tự dựng.
- Chưa có: tình trạng giao thông, giờ cấm tải, chỉ đường khi khoá màn hình.
