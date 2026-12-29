export function periodAt(hour: number) {
  if (hour >= 6 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'day'
  if (hour >= 17 && hour < 19) return 'dusk'
  return 'night'
}
export const periods = {
  morning: 'Bình minh',
  day: 'Ban ngày',
  dusk: 'Hoàng hôn',
  night: 'Ban đêm',
}
export const apps: Record<string, [string, string]> = {
  '/board-game': ['Board Game', 'dice'],
  '/random': ['Random', 'dice'],
  '/werewolf-host': ['Quản trò Ma Sói', 'wolf'],
  '/truth-or-dare': ['Thật hay Thách', 'cards'],
  '/hachi-studio': ['Chỉnh sửa ảnh', 'camera'],
  '/chat-online': ['Chat Online', 'chat'],
  '/score-board': ['Tính điểm', 'score'],
  '/tournament': ['Quản lý giải đấu', 'cup'],
  '/trip-planner': ['Lập kế hoạch đi chơi', 'map'],
  '/bill-splitter': ['Tính tiền', 'wallet'],
}
export const inventory: Record<string, Record<string, string>> = {
  Backend: {
    Java: 'Xây dựng dịch vụ phía máy chủ.',
    'Spring Boot': 'Phát triển ứng dụng và API với Java.',
    Python: 'Viết công cụ tự động hóa và xử lý dữ liệu.',
    'REST API': 'Trao đổi dữ liệu giữa ứng dụng và máy chủ.',
    Microservices: 'Chia hệ thống thành các dịch vụ độc lập.',
    'Batch processing': 'Xử lý dữ liệu theo lô.',
  },
  'Dữ liệu': {
    Kafka: 'Truyền sự kiện giữa các dịch vụ.',
    Redis: 'Lưu bộ nhớ đệm để truy xuất nhanh.',
    MySQL: 'Lưu và truy vấn dữ liệu quan hệ.',
    PostgreSQL: 'Quản lý dữ liệu và truy vấn SQL.',
    Elasticsearch: 'Lập chỉ mục và tìm kiếm toàn văn.',
    MyBatis: 'Ánh xạ truy vấn SQL sang đối tượng Java.',
    Hibernate: 'Làm việc với dữ liệu quan hệ bằng đối tượng.',
    JPA: 'Chuẩn lưu trữ dữ liệu cho ứng dụng Java.',
  },
  'Hạ tầng': {
    Docker: 'Đóng gói ứng dụng trong container.',
    Kubernetes: 'Điều phối và mở rộng container.',
    Jenkins: 'Tự động hóa kiểm thử và đóng gói.',
    'AWS EC2': 'Vận hành máy chủ trên đám mây.',
    'AWS S3': 'Lưu trữ tệp trên đám mây.',
    Git: 'Quản lý phiên bản mã nguồn.',
    'CI/CD': 'Tự động kiểm tra và triển khai phiên bản mới.',
  },
  AI: {
    'AI Agents': 'Tạo trợ lý thực hiện công việc nhiều bước.',
    OCR: 'Đọc chữ từ hình ảnh.',
    n8n: 'Kết nối các bước trong quy trình tự động.',
    OpenRouter: 'Tích hợp nhiều mô hình AI qua API.',
  },
  Web: {
    'Vue 3': 'Xây dựng giao diện tương tác.',
    TypeScript: 'Kiểm tra kiểu dữ liệu khi phát triển.',
    'Tailwind CSS': 'Thiết kế giao diện thích ứng với màn hình.',
    'Node.js': 'Chạy JavaScript trên máy chủ.',
    'Socket.IO': 'Đồng bộ phòng chơi theo thời gian thực.',
  },
}
