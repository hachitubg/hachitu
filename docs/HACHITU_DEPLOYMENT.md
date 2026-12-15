# HACHITU Deployment

Tài liệu này chốt hướng deploy khuyến nghị cho `HACHITU`.

## Kết luận ngắn

`HACHITU` nên deploy theo hướng:

- frontend build ra `dist/`
- `nginx` serve static files
- nếu cần realtime thì chạy thêm một process `Node.js + Socket.IO`
- nếu cần AI thì backend nội bộ giữ secret và expose `/api/ai/*`

## Kiến trúc deploy khuyến nghị

```text
Browser
  -> https://hachitu.io.vn

Nginx
  -> serve dist/
  -> proxy /api/* -> Node backend
  -> proxy /socket.io/* -> Node backend

Node.js
  -> API nội bộ
  -> Socket.IO realtime
  -> room state trong memory
```

## Vì sao hướng này phù hợp

- dễ deploy trên VPS
- không phụ thuộc runtime phức tạp
- dễ debug
- hợp với project cá nhân
- không cần database nếu app chỉ cần realtime room

## Những gì nên có trên VPS

- `nginx`
- `node`
- `pnpm`
- `pm2` hoặc `systemd`
- `certbot` nếu làm SSL trực tiếp trên VPS

## Cấu trúc thư mục gợi ý

```text
/var/www/hachitu/
  dist/
  server/
  package.json
```

## Chạy local

### Frontend + realtime server

```sh
pnpm install
pnpm dev
```

`pnpm dev` hiện chạy:

- `vite`
- `node server/index.mjs`

### Chế độ tương thích đầy đủ

```sh
pnpm dev:full
```

Chỉ dùng khi bạn còn cần chế độ mở rộng cũ cho vài route đặc biệt trong lúc chuyển đổi.

## Luồng deploy

### Tự động từ GitHub Actions

Job `deploy` trong `.github/workflows/ci.yml` chỉ chạy khi `verify` xanh trên
`main` sau sự kiện push (kể cả merge PR), hoặc khi chạy CI thủ công trên
`main`. Không deploy từ nhánh PR. Nếu commit đã bị một bản mới hơn thay thế
trên `main`, VPS bỏ qua bản cũ thay vì deploy sai SHA.

Thiết lập một lần trước khi merge workflow:

1. Tạo tài khoản dịch vụ riêng cho HACHITU trên VPS. Tài khoản đó cần sở hữu
   checkout `/var/www/hachitu/app`, có thể fetch `origin/main` và chạy
   `node`, `pnpm`, `pm2`, `flock` và `curl` qua SSH không tương tác.
   Nếu PM2 hiện chạy dưới root, chuyển **riêng process hachitu** sang tài khoản
   này trước; giữ port 3001, biến môi trường và cấu hình khởi động lại. Không
   cấp sudo cho khóa deploy, không chuyển hoặc restart các app PM2 khác.
2. Cài public key deploy vào tài khoản dịch vụ. Tạo environment `production`
   trên GitHub, giới hạn deployment từ `main`, rồi khai báo:
   - Variables: `VPS_HOST`, `VPS_USER`, `VPS_PORT` (mặc định 22).
   - Secrets: `VPS_SSH_KEY` (private key riêng cho CI), `VPS_KNOWN_HOSTS`
     (dòng known_hosts đã đối chiếu fingerprint qua kênh tin cậy).
3. Xác nhận Nginx đang phục vụ `/var/www/hachitu/app/dist` và user Nginx đọc
   được tệp đầu ra. Kiểm tra `pm2 describe hachitu` dưới tài khoản dịch vụ.
   Sau khi merge, có thể dùng **Run workflow** trên `main` để thử lại.

`scripts/deploy-vps.sh` build ở checkout tạm độc lập. Sau khi build thành công,
script cập nhật checkout, restart riêng process PM2 `hachitu` và kiểm tra
`/api/health` trước khi thay thư mục `dist`. Áp dụng cho cả thay đổi chỉ
ở frontend. Nếu build lỗi hoặc commit đã cũ thì không restart. Không
reboot VPS hay restart dịch vụ khác. Mỗi lần restart sẽ làm mất các phòng
realtime đang lưu trong RAM.

### 1. Build frontend

```sh
pnpm install
pnpm build
```

Sau đó upload `dist/` lên VPS và để `nginx` serve.

### 2. Chạy backend realtime/API

Nếu đã có `server/`:

```sh
node server/index.mjs
```

Nên chạy bằng:

- `pm2`
- hoặc `systemd`

### 3. Nginx

Frontend:

- `root /var/www/hachitu/dist`
- `try_files $uri $uri/ /index.html`

Backend:

- proxy `/api/*`
- proxy `/socket.io/*`

## Khi nào mới thêm database

Chỉ thêm database khi cần:

- tài khoản
- leaderboard
- lịch sử dài hạn
- analytics
- phục hồi room sau restart

Nếu chưa cần các thứ đó, giữ backend ở mức:

- room state trong memory
- cleanup theo `lastActiveAt`

## SSL

Nếu domain trỏ trực tiếp về VPS:

```sh
certbot --nginx -d hachitu.io.vn -d www.hachitu.io.vn
```

## Checklist deploy

- domain trỏ đúng về VPS
- `nginx -t` pass
- frontend `dist/` đã được upload
- backend process đang chạy nếu app cần realtime hoặc API
- HTTPS trả về `200`
