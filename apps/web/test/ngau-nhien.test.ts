import { mount } from '@vue/test-utils';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * MỤC "NGẪU NHIÊN" ở bảng Hình nền và Nhạc nền (26.11.2026) — chủ dự án: "trong các settings đó có thêm mục ngẫu nhiên…
 * chúng ta sẽ đổi ngẫu nhiên". Đổi mỗi lần mở app / về trang chủ sau một ván; chọn tay là thôi ngẫu nhiên.
 */
const napCanh = async (premium: boolean, kho: Record<string, string> = {}) => {
  localStorage.clear();
  if (premium) localStorage.setItem('mm.premium', '1');
  for (const [k, v] of Object.entries(kho)) localStorage.setItem(k, v);
  vi.resetModules();
  return import('@/lib/canh');
};
beforeEach(() => { document.body.innerHTML = ''; delete document.documentElement.dataset.canh; });

describe('hình nền ngẫu nhiên', () => {
  it('MẶC ĐỊNH là ngẫu nhiên; máy đã lưu một chủ đề chọn tay từ trước thì giữ lựa chọn đó', async () => {
    expect((await napCanh(true)).canhNgauNhien.value, 'máy mới').toBe(true);
    expect((await napCanh(true, { 'mm.canh': 'thien-ha' })).canhNgauNhien.value, 'đã chọn tay từ trước').toBe(false);
    expect((await napCanh(true, { 'mm.canh.nn': '0' })).canhNgauNhien.value, 'đã tự tắt').toBe(false);
    expect((await napCanh(true, { 'mm.canh.nn': '1', 'mm.canh': 'thien-ha' })).canhNgauNhien.value).toBe(true);
  });

  it('bật là đổi ngay sang hình KHÁC, nhớ qua lần mở sau; mỗi lần gọi lại đổi tiếp', async () => {
    const c = await napCanh(true, { 'mm.canh.nn': '0' });
    expect(c.canhNgauNhien.value).toBe(false);
    c.datCanhNgauNhien(true);
    expect(c.canh.value).not.toBe('goc');
    expect(localStorage.getItem('mm.canh.nn')).toBe('1');
    for (let i = 0; i < 20; i++) { const cu = c.canh.value; expect(c.doiCanhNgauNhien()).not.toBe(cu); expect(c.CANH_TAT_CA).toContain(c.canh.value); }
    const c2 = await napCanh(true, { 'mm.canh.nn': '1', 'mm.canh': 'thien-ha' });
    expect(c2.canhNgauNhien.value).toBe(true);
  });

  it('chọn tay một hình là tắt ngẫu nhiên (ghi nhớ là ĐÃ TỰ TẮT); đã tắt thì doiCanhNgauNhien không đụng gì', async () => {
    const c = await napCanh(true, { 'mm.canh.nn': '0' });
    expect(c.doiCanhNgauNhien()).toBeNull();
    expect(c.canh.value).toBe('goc');
    c.datCanhNgauNhien(true);
    c.datCanh('anh-dao');
    expect(c.canhNgauNhien.value).toBe(false);
    expect(localStorage.getItem('mm.canh.nn')).toBe('0');
    expect(c.doiCanhNgauNhien()).toBeNull();
    expect(c.canh.value).toBe('anh-dao');
  });

  it('hết Premium thì về chủ đề gốc nhưng KHÔNG coi là tự tắt ngẫu nhiên', async () => {
    const c = await napCanh(true, { 'mm.canh.nn': '1', 'mm.canh': 'thien-ha' });
    const pm = await import('@/lib/premium');
    pm.datPremiumThu(false);
    await Promise.resolve();
    expect(c.canh.value).toBe('goc');
    expect(c.canhNgauNhien.value).toBe(true);
    expect(localStorage.getItem('mm.canh.nn')).toBe('1');
  });

  it('không có Premium thì không đổi (chỉ có một hình)', async () => {
    const c = await napCanh(false, { 'mm.canh.nn': '1' });
    expect(c.doiCanhNgauNhien()).toBeNull();
    expect(c.canh.value).toBe('goc');
  });

  it('bảng Hình nền: "Chọn tất cả" tích hết / bấm lại còn một; chưa Premium thì mời nâng cấp', async () => {
    await napCanh(true, { 'mm.canh.nn': '0' });
    const Chon = (await import('@/components/ChonHinhNen.vue')).default;
    const c = await import('@/lib/canh');
    const w = mount(Chon, { attachTo: document.body });
    await w.find('.nn').trigger('click');
    expect(c.canhNgauNhien.value).toBe(true);
    expect(w.find('.nn').attributes('aria-pressed')).toBe('true');
    expect(w.findAll('.hn-lon .dang'), 'chọn tất cả: ô nào cũng có ✓').toHaveLength(c.CANH_TAT_CA.length);
    await w.find('.nn').trigger('click');
    expect(c.canhNgauNhien.value).toBe(false);
    expect(c.canhChon.value).toEqual([c.canh.value]);
    w.unmount();

    await napCanh(false);
    const Chon2 = (await import('@/components/ChonHinhNen.vue')).default;
    const pm = await import('@/lib/premium');
    const w2 = mount(Chon2, { attachTo: document.body });
    await w2.find('.nn').trigger('click');
    expect(w2.emitted('close')).toHaveLength(1);
    expect(pm.yeuCauPremium.value?.tu).toBe('nen');
    expect(localStorage.getItem('mm.canh.nn'), 'chưa Premium bấm vào: không ghi gì').toBeNull();
    w2.unmount();
  });
});

describe('hình nền chọn nhiều (02.12.2026)', () => {
  it('bấm ô = tích/bỏ tích; từ 2 hình là ngẫu nhiên TRONG các hình đã tích; hình cuối không bỏ được', async () => {
    const c = await napCanh(true, { 'mm.canh.nn': '0' });
    expect(c.canhChon.value).toEqual(['goc']);
    c.batCanh('goc');
    expect(c.canhChon.value, 'hình cuối cùng không bỏ được').toEqual(['goc']);
    c.batCanh('anh-dao');
    expect(c.canh.value, 'tích là hiện ngay').toBe('anh-dao');
    expect(c.canhNgauNhien.value).toBe(true);
    for (let i = 0; i < 10; i++) { c.doiCanhNgauNhien(); expect(['goc', 'anh-dao']).toContain(c.canh.value); }
    c.batCanh('anh-dao'); c.batCanh('goc');
    expect(c.canhChon.value.length).toBe(1);
    expect(c.canhNgauNhien.value, 'còn một hình = cố định').toBe(false);
    expect(c.doiCanhNgauNhien()).toBeNull();
    const c2 = await napCanh(true, { 'mm.canh.ds': JSON.stringify(['thien-ha', 'anh-dao']), 'mm.canh.nn': '1' });
    expect(c2.canhChon.value, 'nhớ bộ đã tích qua lần mở app').toEqual(['thien-ha', 'anh-dao']);
  });
});

describe('chủ đề mới tự được tích (02.12.2026)', () => {
  it('đang chọn nhiều: chủ đề chưa biết được thêm; chọn một hình cố định thì giữ; đã tự bỏ thì không thêm lại', async () => {
    const biet = JSON.stringify(['goc', 'thien-ha', 'anh-dao']);
    const c = await napCanh(true, { 'mm.canh.ds': JSON.stringify(['goc', 'anh-dao']), 'mm.canh.nn': '1', 'mm.canh.biet': biet });
    expect(c.canhChon.value).toEqual(['goc', 'anh-dao', ...c.CANH_QG]);
    const c2 = await napCanh(true, { 'mm.canh.ds': JSON.stringify(['anh-dao']), 'mm.canh.nn': '0', 'mm.canh': 'anh-dao', 'mm.canh.biet': biet });
    expect(c2.canhChon.value, 'một hình cố định').toEqual(['anh-dao']);
    const c3 = await napCanh(true, { 'mm.canh.ds': JSON.stringify(['goc', 'anh-dao']), 'mm.canh.nn': '1', 'mm.canh.biet': JSON.stringify(c.CANH_TAT_CA) });
    expect(c3.canhChon.value, 'đã biết hết, đã tự bỏ: không thêm').toEqual(['goc', 'anh-dao']);
    const c4 = await napCanh(true, { 'mm.canh.ds': JSON.stringify(['goc', 'anh-dao']), 'mm.canh.nn': '1' });
    expect(c4.canhChon.value, 'chưa có khoá biet: không đụng').toEqual(['goc', 'anh-dao']);
    expect(JSON.parse(localStorage.getItem('mm.canh.biet') ?? '[]')).toEqual([...c4.CANH_TAT_CA]);
  });
});

describe('nhạc nền ngẫu nhiên', () => {
  it('bảng Nhạc nền: có dòng Ngẫu nhiên ngay sau Tắt, bấm thì phát "nn"; đang bật thì dấu ✓ ở dòng đó', async () => {
    localStorage.clear(); vi.resetModules();
    const ChonNhac = (await import('@/components/ChonNhac.vue')).default;
    const w = mount(ChonNhac, { props: { nhac: true, bai: 'dem', ngauNhien: false }, attachTo: document.body });
    const dong = () => w.findAll('.cn-ds .dong, .cn-ds .o-bai');
    expect(dong()).toHaveLength(11);
    await dong()[1]!.trigger('click');
    expect(w.emitted('chon')).toEqual([['nn']]);
    await w.setProps({ ngauNhien: true });
    expect(dong()[1]!.attributes('aria-checked')).toBe('true');
    expect(dong().filter((d) => d.find('.dang').exists())).toHaveLength(1);
    expect(dong()[3]!.classes(), 'bài đang phát vẫn có viền').toContain('chon');
    w.unmount();
  });

  it('App: đổi bài chỉ trong các bài CHƠI ĐƯỢC, khác bài đang phát; chọn tay/Tắt là thôi; nhịp 10 phút ngoài ván', () => {
    const s = readFileSync(resolve(process.cwd(), 'src/App.vue'), 'utf8');
    expect(s).toContain('BAI_NHAC.filter((b) => baiChoiDuoc(b) && b !== baiNhac.value)');
    expect(s).toMatch(/if \(v === 'off'\) \{ nhacBat\.value = false; nhacNgauNhien\.value = false; return; \}/);
    expect(s).toMatch(/nhacNgauNhien\.value = false; baiNhac\.value = v;/);
    // nhịp 10 phút (09.12.2026, trước 30), KHÔNG đổi trong ván: cửa chặn nằm ở đầu hàm, và rời ván là hỏi lại
    expect(s).toMatch(/function doiNgauNhienNeuDenGio\(\): void \{\s*if \(trongVan\.value \|\| /);
    expect(s).toMatch(/if \(!denGioDoi\(\)\) return;\s*doiCanhNgauNhien\(\); doiNhacNgauNhien\(\);\s*ghiMocDoi\(\);/);
    expect(s).toContain('watch(trongVan, (v) => { if (!v) { doiNgauNhienNeuDenGio(); doiCanhSauVan(); } });');
    expect(s).toMatch(/function doiCanhSauVan\(tu[^)]*\): void \{\s*if \(trongVan\.value \|\| !canhNgauNhien\.value \|\| !duNhipCanhSauVan\(\)\) return;/);
    // mở app + quay lại app cũng đổi hình nền theo mốc 5 phút (09.12.2026)
    expect(s).toContain("const khiHienLai = (): void => { if (!document.hidden) { doiNgauNhienNeuDenGio(); doiCanhSauVan('hien-lai'); } };");
    expect(s).toMatch(/doiNgauNhienNeuDenGio\(\);\s*doiCanhSauVan\('mo-app'\);/);
    expect(s, 'không còn đổi mỗi lần về trang chủ').not.toMatch(/sc === 'menu' && cu !== 'menu'\) \{ doiCanhNgauNhien/);
    expect(s).toContain('nhacNgauNhien: nhacNgauNhien.value');
    // mặc định BẬT, trừ khi máy đang lưu một bài khác bài mặc định (đã tự chọn từ trước)
    expect(s).toContain("ref(prefs.nhacNgauNhien ?? (!laBaiNhac(prefs.baiNhac) || prefs.baiNhac === 'keo'))");
  });
});

describe('nhịp đổi ngẫu nhiên: 10 phút một lần', () => {
  it('chưa đủ 10 phút thì chưa đổi, đủ thì đổi; mốc tính xuyên các lần mở app', async () => {
    localStorage.clear(); vi.resetModules();
    const n = await import('@/lib/ngau-nhien');
    const T = 1_800_000_000_000;
    n.ghiMocDoi(T);
    expect(n.denGioDoi(T + 5 * 60_000)).toBe(false);
    expect(n.denGioDoi(T + 9 * 60_000 + 59_000)).toBe(false);
    expect(n.denGioDoi(T + 10 * 60_000)).toBe(true);
    vi.resetModules();                                   // mở app lần khác: mốc vẫn còn
    const n2 = await import('@/lib/ngau-nhien');
    expect(n2.denGioDoi(T + 45 * 60_000)).toBe(true);
    n2.ghiMocDoi(T + 45 * 60_000);
    expect(n2.denGioDoi(T + 50 * 60_000)).toBe(false);
  });

  it('hình nền sau mỗi ván: tối đa 1 lần / 5 phút; lần đổi theo nhịp chung cũng tính', async () => {
    localStorage.clear(); vi.resetModules();
    const n = await import('@/lib/ngau-nhien');
    const T = 1_800_000_000_000;
    expect(n.duNhipCanhSauVan(T), 'chưa có mốc = được đổi').toBe(true);
    n.ghiMocCanh(T);
    expect(n.duNhipCanhSauVan(T + 4 * 60_000 + 59_000)).toBe(false);
    expect(n.duNhipCanhSauVan(T + 5 * 60_000)).toBe(true);
    n.ghiMocDoi(T + 6 * 60_000);   // nhịp chung đổi cả hình nền → đặt luôn mốc hình nền
    expect(n.duNhipCanhSauVan(T + 8 * 60_000)).toBe(false);
    n.ghiMocCanh(T + 60 * 60_000);
    expect(n.duNhipCanhSauVan(T), 'mốc ở tương lai').toBe(false);
  });

  it('chưa có mốc hoặc đồng hồ bị chỉnh lùi thì đặt mốc mới, chưa đổi', async () => {
    localStorage.clear(); vi.resetModules();
    const n = await import('@/lib/ngau-nhien');
    const T = 1_800_000_000_000;
    expect(n.denGioDoi(T)).toBe(false);
    expect(n.denGioDoi(T + 10 * 60_000)).toBe(true);
    n.ghiMocDoi(T + 5 * 3_600_000);
    expect(n.denGioDoi(T), 'mốc ở tương lai').toBe(false);
    expect(n.denGioDoi(T + 11 * 60_000)).toBe(true);
  });

  it('bật Ngẫu nhiên ở bảng hình nền là đặt mốc — 10 phút tính từ lúc bật', async () => {
    const c = await napCanh(true, { 'mm.canh.nn': '0' });
    c.datCanhNgauNhien(true);
    const n = await import('@/lib/ngau-nhien');
    expect(n.denGioDoi()).toBe(false);
    expect(n.denGioDoi(Date.now() + 11 * 60_000)).toBe(true);
  });
});

/** 26.11.2026 — chủ dự án: "cần đặt thống kê trước, mở tính năng sau" (trước đợt tặng Premium dùng thử). */
describe('thống kê trạng thái Premium mỗi lần mở app', () => {
  it('ghi MỘT lần mỗi phiên: có Premium không, chủ đề, bài nhạc, hai công tắc ngẫu nhiên', () => {
    const s = readFileSync(resolve(process.cwd(), 'src/App.vue'), 'utf8');
    const khoi = s.slice(s.indexOf('function ghiTrangThaiPremium'), s.indexOf('onMounted(() => {\n  ghiTrangThaiPremium();'));
    expect(khoi).toContain("moChucNang('premium_trang_thai', {");
    for (const k of ['co: daMuaPremium.value', 'chu_de: `${canh.value}|${dark.value ? \'toi\' : \'sang\'}', 'nhac_premium:', 'nn_chu_de: canhNgauNhien.value', 'nn_nhac: nhacNgauNhien.value']) expect(khoi, k).toContain(k);
    expect(khoi, 'motLan = true').toMatch(/\}, true\);/);
    expect(s).toContain('onMounted(() => {\n  ghiTrangThaiPremium();');
  });
});

/** 09.12.2026 — ván 2 người CHUNG MÁY trước không lên bảng xếp hạng (không đếm ván, không gửi). */
describe('ván chung máy lên bảng xếp hạng', () => {
  it('đếm một ván (không tính thắng) và gửi điểm người dẫn đầu', () => {
    const s = readFileSync(resolve(process.cwd(), 'src/App.vue'), 'utf8');
    const khoi = s.slice(s.indexOf('const diemChung = '), s.indexOf('soVanLoat.value++;'));
    expect(khoi).toContain('store.addScore(diemChung);');
    expect(khoi).toContain('store.ghiVanBoDem({ thang: false });');
    expect(khoi).toContain("void taiKhoan.ghiVan({ ketQua: 'hoa', score: diemChung, achievements: [] });");
  });
});
