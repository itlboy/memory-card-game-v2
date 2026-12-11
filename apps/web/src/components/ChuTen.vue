<script lang="ts">
/** Vẽ một câu có tên người chơi (đã đánh dấu bằng `tTen`/`danhDauTen`): tên tô xanh đậm, phần còn lại giữ nguyên.
 *  Câu không có dấu thì ra chữ thường — dùng được cho mọi chuỗi. */
import { defineComponent, h } from 'vue';
import { TEN_MO, TEN_DONG } from '@/lib/i18n';
export default defineComponent({
  name: 'ChuTen',
  props: { chu: { type: String, default: '' } },
  setup(p) {
    return () => {
      const s = p.chu ?? '';
      if (!s.includes(TEN_MO)) return s;
      const ra: (string | ReturnType<typeof h>)[] = [];
      let i = 0;
      while (i < s.length) {
        const a = s.indexOf(TEN_MO, i);
        if (a < 0) { ra.push(s.slice(i)); break; }
        const b = s.indexOf(TEN_DONG, a + 1);
        if (b < 0) { ra.push(s.slice(i)); break; }
        if (a > i) ra.push(s.slice(i, a));
        ra.push(h('bdi', { class: 'ten-nguoi' }, s.slice(a + 1, b)));
        i = b + 1;
      }
      // Bọc chung một span: đặt trong khung flex, mỗi mẩu chữ rời sẽ thành một ô riêng và mất dấu cách cạnh tên.
      return h('span', { class: 'chu-ten' }, ra);
    };
  },
});
</script>
