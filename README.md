<p align="center"><img src="./public/favicon.svg" alt="CT, chú cún pixel của Tú" width="86" height="86"></p>

# HACHITU · Nhà của Tú và CT

[**Ghé sân pixel**](https://hachitu.io.vn/) · [Trò chơi và ứng dụng](https://hachitu.io.vn/?room=arcade) · [Dự án của Tú](https://hachitu.io.vn/?room=projects)

HACHITU là góc riêng của Hà Chí Tú. Trong sân có một chiếc máy game, một căn nhà, một chiếc balo và CT, chú cún thích đuổi bướm. Bạn có thể mở từng món để khám phá hoặc vào thẳng ứng dụng qua các liên kết bên dưới.

## Khám phá sân

| Chạm vào | Điều bạn có thể làm |
| --- | --- |
| Máy game | Tìm, lọc, đánh dấu yêu thích hoặc mở ngẫu nhiên một ứng dụng |
| Căn nhà | Xem các website và dự án cá nhân của Tú |
| Tú và chiếc balo | Mở [hồ sơ và liên hệ](https://hachitu.io.vn/?room=profile) hoặc [túi kỹ năng](https://hachitu.io.vn/?room=skills) |
| CT và bãi cỏ | Gãi tai CT hoặc ném bóng cho cún |
| Bầu trời và đèn hiên | Xem thử bình minh, ban ngày, hoàng hôn, ban đêm hoặc bật tắt đèn |
| Máy bay giấy | Mở [hướng dẫn](https://hachitu.io.vn/?room=links), chỉnh âm thanh và xem lời tri ân |

Sân đổi ánh sáng theo giờ trên thiết bị. Dùng **Tab** để di chuyển giữa các vật thể, **Enter** để mở và **Esc** để đóng hộp thoại. Trang chủ tôn trọng cài đặt giảm chuyển động của hệ điều hành.

## Trò chơi và ứng dụng

| Mở trực tiếp | Tính năng |
| --- | --- |
| [Ma Sói](https://hachitu.io.vn/werewolf-host) | Tạo phòng, mời người chơi bằng mã hoặc QR, chia vai và điều phối ván |
| [HACHI Studio](https://hachitu.io.vn/hachi-studio) | Chụp ảnh, chỉnh màu, thêm chữ và ghép ảnh |
| [Chat Online](https://hachitu.io.vn/chat-online) | Tạo phòng và trò chuyện theo thời gian thực qua liên kết mời |
| [Bảng điểm](https://hachitu.io.vn/score-board) | Ghi điểm từng ván, xem lịch sử và xuất ảnh kết quả |
| [Giải đấu](https://hachitu.io.vn/tournament) | Quản lý người chơi, chia bảng và cập nhật kết quả |
| [Đi chơi](https://hachitu.io.vn/trip-planner) | Lập lịch theo ngày, thêm hoạt động và dự tính chi phí |
| [Chia tiền](https://hachitu.io.vn/bill-splitter) | Theo dõi quỹ, khoản chi, khoản vay và số tiền cần thanh toán |

## Chạy trên máy cá nhân

Dùng **Node.js 22.12 trở lên** và **pnpm 10.31.0**. Từ thư mục gốc của dự án, chạy

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Mở [localhost:5173](http://localhost:5173) hoặc địa chỉ Vite in ra. Lệnh trên chạy cả giao diện Vue và máy chủ Node.js. Vite chuyển tiếp các yêu cầu API và Socket.IO đến cổng 3001. Để thử Ma Sói, mở liên kết mời trong một cửa sổ riêng tư và dùng tên người chơi khác.

Phòng thời gian thực dùng bộ nhớ máy chủ. Khởi động lại máy chủ có thể làm mất phiên đang chạy. Các công cụ dùng bộ nhớ trình duyệt giữ dữ liệu theo từng thiết bị và hồ sơ trình duyệt.

## Chỉnh sửa dự án

| Mục | Vị trí |
| --- | --- |
| Tên, địa chỉ và mô tả | [site.json](src/data/site.json) và phần mặc định trong [index.html](index.html) |
| Icon CT và thanh điều hướng | [favicon.svg](public/favicon.svg), [SiteBrand.vue](src/components/SiteBrand.vue) |
| Sân pixel, chuyển động và vùng bấm | [HomePage.vue](src/views/HomePage.vue), [yard](src/components/home/yard) |
| Dự án và kỹ năng | [homepage.ts](src/data/homepage.ts), [world.ts](src/components/home/world.ts) |
| Màu sắc, chữ và thành phần chung | [main.css](src/assets/main.css), [quy chuẩn giao diện](docs/HACHITU_LIGHT_DESIGN_SYSTEM.md) |
| Máy chủ và luật chơi | [server](server), [kiến trúc nhiều người chơi](docs/HACHITU_MULTIPLAYER_ARCHITECTURE.md) |

Để thêm ứng dụng, chạy `pnpm create:page ten-ung-dung`. Mỗi thư mục trong `src/views/` dùng `index.vue` làm giao diện và `meta.ts` làm thông tin đăng ký. Đặt `hidden: true` khi ứng dụng chưa sẵn sàng công khai. Danh sách trang, thẻ chia sẻ và sitemap được tạo tự động khi build. Thêm tên ngắn và biểu tượng vào `apps` trong `world.ts` để tùy chỉnh mục trong máy game.

## Kiểm tra và triển khai

```sh
pnpm lint:ci
pnpm test:unit --run
pnpm test:werewolf
pnpm test:werewolf:matrix
pnpm test:property-game
pnpm build
bash scripts/test-deploy-vps.sh
```

`pnpm build` kiểm tra kiểu dữ liệu và tạo bản phát hành trong `dist/`. Dùng `pnpm preview` để xem bản build, kèm `pnpm dev:server` ở cửa sổ khác nếu cần thử các phòng thời gian thực.

[GitHub Actions](.github/workflows/ci.yml) kiểm tra pull request. Khi nhánh `main` vượt qua kiểm tra, quy trình triển khai lên VPS sẽ chạy. Xem [hướng dẫn triển khai](docs/HACHITU_DEPLOYMENT.md) để biết cấu hình môi trường.

## Tri ân

Cảm ơn cộng đồng [J2TEAM Vibe](https://github.com/J2TEAM/vibe.j2team.org) đã chia sẻ mã nguồn và cách tổ chức nhiều ứng dụng trong một dự án Vue. HACHITU kế thừa ý tưởng đó để xây dựng sân pixel của Tú và CT.

Các biểu tượng thao tác dùng [Lucide](https://lucide.dev/) theo [giấy phép đi kèm](public/lucide-LICENSE.txt).
