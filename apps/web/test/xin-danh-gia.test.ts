import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DK, duDieuKien } from '@/lib/xin-danh-gia';

/** XIN ĐÁNH GIÁ APP (26.11.2026, chủ dự án duyệt): hộp đánh giá của hệ điều hành, hỏi lúc vui, đủ gắn bó, thưa. */
const NGAY = 86_400_000;
const T = 1_800_000_000_000;
const doc = (f: string): string => readFileSync(resolve(process.cwd(), f), 'utf8');

describe('xin đánh giá', () => {
  it('luật bản 2 (29.11.2026): (≥ 2 ngày + ≥ 5 ván) hoặc ≥ 15 ván; cách ≥ 45 ngày; tối đa 3 lần / 365 ngày', () => {
    expect(DK).toEqual({ ngayDung: 2, vanToiThieu: 5, vanNhieu: 15, cachNgay: 45, toiDa: 3, cuaSoNgay: 365 });
    const mo = T - 3 * NGAY;
    expect(duDieuKien(T, mo, 5, { lan: 0, luc: 0 })).toBe(true);
    expect(duDieuKien(T, T - 1 * NGAY, 14, { lan: 0, luc: 0 }), 'mới 1 ngày, 14 ván').toBe(false);
    expect(duDieuKien(T, T - 1 * NGAY, 15, { lan: 0, luc: 0 }), 'mới 1 ngày nhưng 15 ván').toBe(true);
    expect(duDieuKien(T, mo, 4, { lan: 0, luc: 0 }), 'mới 4 ván').toBe(false);
    expect(duDieuKien(T, 0, 15, { lan: 0, luc: 0 }), 'không biết ngày bắt đầu nhưng đủ 15 ván').toBe(true);
    expect(duDieuKien(T, mo, 50, { lan: 1, luc: T - 40 * NGAY }), 'mới hỏi 40 ngày trước').toBe(false);
    expect(duDieuKien(T, mo, 50, { lan: 1, luc: T - 46 * NGAY })).toBe(true);
    expect(duDieuKien(T, mo, 50, { lan: 3, luc: T - 50 * NGAY, ds: [T - 300 * NGAY, T - 200 * NGAY, T - 50 * NGAY] }), 'đủ 3 lần trong 365 ngày').toBe(false);
    expect(duDieuKien(T, mo, 50, { lan: 3, luc: T - 50 * NGAY, ds: [T - 400 * NGAY, T - 200 * NGAY, T - 50 * NGAY] }), 'một lần đã quá 365 ngày').toBe(true);
    expect(duDieuKien(T, mo, 50, { lan: 3, luc: T - 50 * NGAY }), 'bản lưu cũ: 3 lần coi như ở mốc gần nhất').toBe(false);
  });

  it('khoảnh khắc vui: phá kỷ lục, qua màn chốt, lên bậc Chỉ số', () => {
    const app = doc('src/App.vue');
    expect(app).toContain("if (isRecord.value) ghiKhoanhKhac('ky_luc');");
    expect(app).toMatch(/laManChot\(campaignSpec\(levelId\.value\)\)\) ghiKhoanhKhac\('man_chot'\)/);
    expect(app).toContain("if (kq.kyLucMoi) ghiKhoanhKhac('ky_luc');");
    expect(doc('src/lib/tri-nho.ts')).toContain("ghiKhoanhKhac('len_bac')");
  });

  it('chỉ sau ván THẮNG, xin khi về trang chủ (không giữa ván); bản app chưa có plugin thì im lặng', () => {
    const app = doc('src/App.vue');
    expect(app).toContain("if (s.status === 'won') ghiVuaThang();");
    expect(app).toContain('if (thangMay) ghiVuaThang();');
    // Về trang chủ (sc === 'menu', từ màn khác) → sau 900 ms: giờ vàng hỏi bật nhắc NẾU đủ điều kiện, không thì xin đánh giá
    expect(app).toMatch(/watch\(screen, \(sc, cu\) => \{\s*if \(sc !== 'menu' \|\| cu === 'menu'\) return;/);
    expect(app).toMatch(/void thuXinDanhGia\(\);\s*\}, 900\);/);
    expect(doc('src/components/OnlineGame.vue').match(/if \(loaiKetCuc\.value === 'thang'\) ghiVuaThang\(\);/g)).toHaveLength(2);
    const lib = doc('src/lib/xin-danh-gia.ts');
    expect(lib).toContain("cap?.isPluginAvailable?.('InAppReview') === true");
    // 14.12.2026: có plugin → hộp hệ điều hành (Apple 5.6.1), tấm tự vẽ chỉ còn cho bản app cũ chưa có plugin
    expect(lib).toMatch(/if \(coPlugin\(\)\) \{\s*suKien\('xin_danh_gia'[^]*?InAppReview\.requestReview\(\);\s*return true;/);
    expect(lib, 'không đổi quà lấy đánh giá (xu / Premium)').not.toMatch(/congXu|nhanQuaTang|from '\.\/premium'/);
  });

  it('plugin nằm trong dự án native (iOS SPM + Android gradle)', () => {
    expect(doc('ios/App/CapApp-SPM/Package.swift')).toContain('CapacitorCommunityInAppReview');
    expect(doc('android/capacitor.settings.gradle')).toContain(':capacitor-community-in-app-review');
  });

  it('nút "Đánh giá Lật Thẻ" trong menu ☰ (29.11.2026, mockup duyệt): iOS viết đánh giá, Android trang Play, web trang tải', () => {
    const tb = doc('src/components/TopBar.vue');
    expect(tb).toContain("`${STORE_APP.ios.url}?action=write-review`");
    expect(tb).toContain("nenApp === 'android' ? LINK_PLAY_APP : `${SITE_URL}/downloads.html`");
    expect(tb).toMatch(/class="item thach nut-bl nut-dg" role="menuitem" :href="LINK_DANH_GIA"/);
    expect(tb).toContain("moChucNang('danh_gia_nut'");
  });
});

describe('sảnh biết mã khách mới', () => {
  it('khách có mã trên bảng SAU khi sảnh đã nối → khai lại danh tính (29.11.2026, admin "chưa có mã")', () => {
    expect(doc('src/lib/taikhoan.ts')).toMatch(/khachDaGui = body;\s*maKhachTrenBang\.value = k\.id;/);
    expect(doc('src/lib/sanh.ts')).toContain("watch(maKhachTrenBang, () => gui({ t: 'ai', ...danhTinhSanh() }));");
  });
});

describe('Android mở thẳng Play Store (31.12.2026)', () => {
  it('link đánh giá trong app Android dùng market:// — https bị Chrome mở thành trang web', async () => {
    const { LINK_PLAY_APP } = await import('@/lib/goi-y-app');
    expect(LINK_PLAY_APP).toBe('market://details?id=com.cozypi.flipmatch');
  });
});
