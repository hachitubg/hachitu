# Giao diện HACHITU

Trang chủ là sân pixel của Tú và CT. Người dùng khám phá bằng cách chạm vào vật thể. Khi mở một công cụ, phần việc cần làm được ưu tiên trên màn hình.

## Màu và chữ

Nguồn chuẩn nằm trong `src/assets/main.css`. Các tên màu cũ được giữ để những màn hình dùng Tailwind và CSS cùng nhận một bảng màu.

| Vai trò | Biến CSS | Cách dùng |
| --- | --- | --- |
| Nền trang | `--color-bg-deep` | Tím rất nhạt, phân biệt với vùng làm việc |
| Bề mặt | `--color-bg-surface` | Trắng cho biểu mẫu, hộp thoại và danh sách |
| Nền phụ | `--color-bg-elevated` | Vùng chọn và thao tác phụ |
| Hành động chính | `--color-accent-coral` | Tím đậm, chữ trắng trên nút |
| Văn bản | `--color-text-primary` | Tiêu đề, dữ liệu và nội dung chính |
| Mô tả và ghi chú | `--color-text-secondary`, `--color-text-dim` | Chỉ dẫn và thông tin bổ sung |
| Trạng thái | `--color-accent-sky`, `--color-accent-amber` | Kèm nhãn hoặc biểu tượng có nghĩa |

Dùng Be Vietnam Pro, dự phòng bằng phông hệ thống. Tiêu đề thường 18–30 px, nội dung 15–16 px, nhãn 13–14 px. Dùng chữ thường theo câu cho thao tác. Giữ màu riêng của ảnh, lá bài và người chơi. Kiểm tra dấu tiếng Việt, tên dài và số tiền nhiều chữ số.

## Thành phần chung

- `ToolHeading` đặt đường về sân và kho ứng dụng phía trên tên công cụ. Mô tả một câu cho biết bước tiếp theo.
- `RoomMode` đặt hai lựa chọn vào và tạo phòng cạnh nhau. Giữ tên đã điền khi chuyển lựa chọn. Với liên kết mời, vào thẳng chế độ tham gia.
- `ToolSheet` dùng hộp thoại gốc của trình duyệt. Biểu mẫu ở dưới trên điện thoại, giữa màn hình trên PC. Giữ nút đóng và thao tác xác nhận trong tầm với khi cuộn.
- `PixelIcon` dùng cho danh tính ứng dụng và vật phẩm. Các nút chức năng dùng bộ Lucide trong `src/assets/lucide.json` (trích từ @iconify-json/lucide 1.2.166, giấy phép trong `public/lucide-LICENSE.txt`). Thêm biểu tượng mới vào bộ cục bộ nếu cần dùng khi mất kết nối đến dịch vụ icon.
- Nút chính có tương phản cao. Ưu tiên vùng bấm từ 44 px, tránh đặt hành động quan trọng chỉ trong trạng thái rê chuột. Nút chỉ có hình cần tên truy cập.

## Trang chủ

Giữ bốn thời điểm, parallax nhẹ và chuyển động của CT. Mỗi lựa chọn mở trực tiếp đúng một phần. Máy game mở thư viện, nhà mở dự án, balo mở kỹ năng, Tú mở hồ sơ. Máy bay giấy chứa hướng dẫn, âm thanh và lời tri ân J2TEAM. Giữ liên kết trực tiếp qua `?room=` và thao tác quay lại của trình duyệt.

## Kiểm tra khi thay đổi giao diện

1. Thử 320 × 568, điện thoại phổ biến, màn hình ngang, máy tính bảng và PC. Kiểm tra nội dung sau khi cuộn và khi tăng cỡ chữ.
2. Dùng Tab, Enter, Esc, chạm và chuột. Kiểm tra chế độ giảm chuyển động. Các hộp thoại phải giữ được điểm tập trung và trả lại khi đóng.
3. Tìm ứng dụng, lọc kỹ năng, kiểm tra liên kết dự án và thông tin liên lạc. Không thêm đường dẫn mã nguồn vào hồ sơ.
4. Thử ghi điểm, xem lịch sử, chia tiền, tạo chuyến đi, thêm hoạt động, tạo giải, nhập ảnh, gửi tin nhắn và tham gia phòng Ma Sói bằng liên kết mời.
5. Kiểm tra cả trạng thái trống, đang tải, trường bắt buộc, lỗi kết nối và dữ liệu đã có. Giữ nguyên trạng thái công khai hoặc ẩn của từng ứng dụng.
