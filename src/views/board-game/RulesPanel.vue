<script setup lang="ts">
import { titles, type Game } from './engine'
defineProps<{ mode: Game }>()
</script>
<template>
  <section class="club-rules">
    <h2>{{ titles[mode] }}</h2>
    <template v-if="mode === 'horse'">
      <p>
        <b>Đua về chuồng</b> · Tung xúc xắc rồi chọn ngựa sáng trên bàn. Rê chuột để xem ô đích.
        Tung 1 hoặc 6 được xuất một ngựa và có thêm lượt tung.
      </p>
      <p>
        <b>Đá ngựa</b> · Đi theo chiều kim đồng hồ từ ô sao cùng màu. Không được vượt quân trên
        đường đua. Đáp đúng ô của đối thủ sẽ đưa ngựa đó về chuồng.
      </p>
      <p>
        <b>Ván nhanh</b> · Mỗi đội có 2 ngựa, 1 con đã xuất phát. Đi liên tục qua cửa vào hàng màu
        và tới đúng bậc 6. Ngựa về đích sẽ có dấu ✓.
      </p>
      <p>
        <b>Truyền thống</b> · Đưa cả 4 ngựa tới các bậc 3, 4, 5, 6. Phải dừng đúng ô mũi tên của
        mình, tung bao nhiêu lên bậc ấy. Sau đó chỉ tiến lên một bậc nếu tung đúng số của bậc kế
        tiếp.
      </p>
      <p>
        Về đủ ngựa trước là thắng. Hết 70 hoặc 160 vòng thì so số ngựa đã về, sau đó so tổng quãng
        đường.
      </p>
    </template>
    <template v-else>
      <p>
        <b>Làm giàu ở Vịnh Hachi</b> · Mỗi người có 1.500 xu. Sau 12 hoặc 28 vòng, ai có tổng tiền
        và giá trị bất động sản cao nhất sẽ thắng. Nếu chỉ còn một người chưa phá sản, ván đấu kết
        thúc sớm.
      </p>
      <p>
        <b>Mua đất</b> · Tới ô trống, bạn được mua ngay hoặc để những người khác đấu giá từ 65% giá
        gốc. Mỗi lần nâng 30 xu. Người bỏ lượt sẽ rời phiên đấu.
      </p>
      <p>
        <b>Thu tiền</b> · Hai ô cùng màu dải trên tạo thành một cặp, tăng 50% tiền thuê. Viền và số
        cho biết chủ đất. Con số dưới tên là giá mua, hoặc tiền thuê nếu đã có chủ.
      </p>
      <p>
        <b>Xây nhà</b> · Trước khi tung, chọn ô của mình để nâng cấp tối đa 1 lần mỗi lượt, 3 cấp
        mỗi ô. Bán đất nhận 70% giá trị gồm cả nhà. Nếu bán hết vẫn thiếu tiền trả nợ, bạn phá sản.
      </p>
      <p>
        <b>Dọc đường</b> · Qua cảng nhận 240 xu, dừng ở cảng thêm 100. Tung đôi thêm 60. Tới ô mình
        sở hữu nhận 80. Chọn một ô trên bản đồ để xem chi tiết.
      </p>
    </template>
    <p>
      <b>Phím tắt</b> · Space để tung{{
        mode === 'horse' ? ' hoặc đi khi chỉ có một lựa chọn. Phím 1–4 để chọn ngựa' : ''
      }}. Esc để tạm dừng. F để bật hoặc tắt toàn màn hình.
    </p>
  </section>
</template>
