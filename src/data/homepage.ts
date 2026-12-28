export interface HomepageTechItem {
  title: string
  value: string
  tone: 'coral' | 'amber' | 'sky'
}

export interface HomepageProjectLink {
  name: string
  description: string
  url: string
}

export const homepageTechItems: HomepageTechItem[] = [
  {
    title: 'Frontend',
    value: 'Vue 3, TypeScript, Tailwind CSS v4',
    tone: 'coral',
  },
  {
    title: 'Backend & API',
    value: 'Node.js, Socket.IO, OpenRouter API',
    tone: 'sky',
  },
  {
    title: 'Realtime State',
    value: 'Room state trong memory, không dùng database mặc định',
    tone: 'amber',
  },
]

export const homepageProjectLinks: HomepageProjectLink[] = [
  {
    name: 'An · Mầm Xanh',
    description: 'Học thiền, tập thở và chăm sóc khu vườn mỗi ngày.',
    url: 'https://an-mam-xanh.t-h-ch-1372.chatgpt.site/',
  },
  {
    name: 'Hachi Note',
    description: 'Luyện viết chữ Hàn, ôn từ vựng và thực hành hội thoại.',
    url: 'https://hachitubg.github.io/hachi-note/',
  },
  {
    name: 'comcogiang.io.vn',
    description: 'Đặt cơm, dùng mã giảm giá và xem lại các suất đã đặt.',
    url: 'https://comcogiang.io.vn/',
  },
  {
    name: 'halife.vn',
    description: 'Giới thiệu các sản phẩm chăm sóc sức khỏe vật nuôi của Halife.',
    url: 'https://halife.vn/',
  },
  {
    name: 'lehr.io.vn',
    description: 'Đọc CV bằng AI và quản lý ứng viên theo từng dự án tuyển dụng.',
    url: 'https://lehr.io.vn/',
  },
  {
    name: 'mgf.com.vn',
    description: 'Tra cứu các dòng thức ăn chăn nuôi và thông tin sản phẩm của MGF.',
    url: 'https://mgf.com.vn/',
  },
  {
    name: 'quangminhtna.vn',
    description: 'Giới thiệu phân bón và thuốc bảo vệ thực vật ứng dụng công nghệ nano.',
    url: 'https://quangminhtna.vn/',
  },
  {
    name: 'sushi-furstenau.de',
    description: 'Xem thực đơn, giờ mở cửa và đặt bàn tại nhà hàng Saiyoky ở Fürstenau.',
    url: 'https://sushi-furstenau.de/',
  },
  {
    name: 'greenq.vn',
    description: 'Tìm hiểu sản phẩm nông nghiệp bền vững và gửi đơn hàng cho GreenQ.',
    url: 'https://greenq.vn/',
  },
]

export const homepageSourceTribute = {
  name: 'J2TEAM vibe',
  url: 'https://github.com/J2TEAM/vibe.j2team.org',
  description:
    'HACHITU được tham khảo cấu trúc source code, cách tổ chức launcher và nhiều pattern UI từ dự án cộng đồng này.',
}
