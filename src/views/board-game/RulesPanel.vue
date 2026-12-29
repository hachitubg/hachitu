<script setup lang="ts">
import { titles, type Game } from './engine'
defineProps<{ mode: Game }>()
</script>
<template>
  <section>
    <h2>{{ titles[mode] }}</h2>
    <template v-if="mode === 'horse'">
      <p>
        <b>Chọn quân.</b> Tung rồi bấm ngựa có số hoặc ô đích có chấm. Di chuột lên quân để xem
        đường đi. Nếu chỉ có một nước, ngựa tự đi.
      </p>
      <p>
        <b>Đá ngựa.</b> Đi theo chiều kim đồng hồ, không vượt quân trên đường đua. Đáp đúng ô của
        đối thủ để đưa ngựa đó về chuồng. Tung 1 hoặc 6 được thêm lượt và có thể xuất ngựa từ
        chuồng.
      </p>
      <p>
        <b>Ván nhanh.</b> Hai ngựa xuất phát trên đường đua. Vượt qua ô mũi tên của mình rồi đi liên
        tục lên hàng màu. Cả hai về đúng bậc 6 là thắng.
      </p>
      <p>
        <b>Truyền thống.</b> Dừng đúng ô mũi tên. Tung bao nhiêu vào bậc đó. Sau đó tung đúng số của
        bậc kế tiếp để tiến lên một bậc. Đưa đủ 4 ngựa lên bậc 3, 4, 5 và 6 để thắng.
      </p>
      <p>
        Hết 70 vòng nhanh hoặc 160 vòng truyền thống thì so số ngựa về đích, sau đó so tổng quãng
        đường.
      </p>
    </template>
    <template v-else>
      <p>
        <b>Mục tiêu.</b> Mỗi người có 1.500 xu. Dẫn đầu tổng tài sản sau 12 hoặc 28 vòng, hoặc là
        người duy nhất chưa phá sản, để thắng.
      </p>
      <p>
        <b>Mua hoặc đấu giá.</b> Ở đất trống, mua ngay hoặc mời đối thủ mở giá từ 65% giá gốc. Sau
        khi có người mở giá, bạn có thể đấu lại. Mỗi lượt tăng 30 xu. Bỏ qua là rời phiên.
      </p>
      <p>
        <b>Thu tiền.</b> Sở hữu hai ô cùng màu dải trên để tăng 50% tiền thuê. Số dưới tên ô là giá
        mua, hoặc tiền thuê khi có chủ. Viền màu và số nhỏ ghi chủ đất.
      </p>
      <p>
        <b>Xây nhà.</b> Bấm vào đất của mình trước khi tung để nâng cấp một lần mỗi lượt, tối đa 3
        cấp. Bán đất nhận 70% giá trị gồm cả nhà. Bán hết vẫn thiếu tiền trả nợ sẽ phá sản.
      </p>
      <p>
        Qua cảng nhận 240 xu, dừng lại thêm 100. Tung đôi nhận 60. Tới đất mình nhận 80. Chọn ô bất
        kỳ để xem chi tiết.
      </p>
    </template>
    <p>
      <b>Phím tắt.</b> Space để tung. {{ mode === 'horse' ? 'Phím 1–4 chọn ngựa. ' : '' }}Esc để tạm
      dừng. F để bật hoặc tắt toàn màn hình.
    </p>
  </section>
</template>
