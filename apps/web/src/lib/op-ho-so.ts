/**
 * Gom thông tin hữu ích cho HỒ SƠ OpenPanel (01.12.2026, chủ dự án duyệt) — lib/openpanel `opHoSo`. App.vue gọi lúc mở app,
 * khi xu đổi (xong ván, tiêu xu) và khi về trang chủ; `opHoSo` tự bỏ qua nếu không có gì đổi. Lỗi gì cũng bỏ qua.
 */
import { store } from './storage';
import { me } from './taikhoan';
import { daMuaPremium } from './premium';
import { dangBat } from './thong-bao';
import { ngonNgu } from './i18n';
import { bayGio, ngayVN } from './gio-may-chu';
import { doc as docThuThach, docChuoi, chuoiHienTai } from './thu-thach-ngay';
import { opHoSo } from './openpanel';

const BAC = ['dong', 'bac', 'vang', 'bach_kim', 'kim_cuong'];

export function guiHoSoOp(nen: string): void {
  try {
    const d = store.boDem();
    const p = store.prefs();
    let moDau: string | undefined;
    try { const t = Number(localStorage.getItem('mm.daMo')); if (t > 0) moDau = new Date(t).toISOString().slice(0, 10); } catch { /* bỏ qua */ }
    const tt = docThuThach();
    const homNay = ngayVN(bayGio());
    opHoSo({
      // gắn bó
      ngay_mo_dau: moDau, so_ngay_choi: d.soNgay, chuoi_ngay: d.chuoi, chuoi_dai_nhat: d.chuoiMax, ngay_choi_cuoi: d.ngayCuoi,
      // tiến độ
      tong_xu: store.totalScore(), xu_da_tieu: store.xuDaTieu(), so_van: d.van, thang: d.wins, thang_may: d.botWins,
      thang_online: d.onlineWins, van_hoan_hao: d.hoanHao, man_chien_dich: store.unlockedLevel(), so_danh_hieu: store.achievements().length,
      // thử thách
      ttn_bac: BAC[tt.bac ?? 0] ?? String(tt.bac), ttn_chuoi: chuoiHienTai(docChuoi(), homNay),
      ttn_hom_nay_cua: tt.ngay === homNay ? tt.cua : 0,
      // tài khoản + cài đặt
      tai_khoan: me.value ? 'dang_nhap' : 'khach', premium: daMuaPremium.value,
      ngon_ngu: ngonNgu.value, giao_dien: nen, thong_bao: dangBat.value, nhac: p.nhac, am_thanh: p.soundLevel
    });
  } catch { /* không bao giờ làm hỏng game */ }
}
