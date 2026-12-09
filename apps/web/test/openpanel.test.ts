import { afterEach, describe, expect, it, vi } from 'vitest';
import { _datLaiOp, batOp, chiUtm, maNut, opBuocMenu, opDem, opManHinh, opHoSo, opNguoi, opSuKien, opTen } from '../src/lib/openpanel';

const bat = (maMay: string | null, goi: unknown[]) => {
  if (maMay) localStorage.setItem('mm.op.pid', `m${maMay}`);
  return batOp({ duong: '/app/ios', maMay, chung: { nen_tang: 'ios', ban_web: 'x' }, gui: async (b) => { goi.push(JSON.parse(b)); } });
};

describe('OpenPanel', () => {
  afterEach(() => { _datLaiOp(); localStorage.clear(); });

  it('giữ sự kiện trước khi bật, gửi screen_view mở đầu rồi gửi bù', () => {
    const goi: any[] = [];
    opSuKien('buoc_menu', { buoc: 'menu' });
    bat('abc', goi);
    // 02.12.2026: tên sự kiện ghép chi tiết ("Bước menu: …"); màn mở app đầu tiên không kèm "Vào màn" (đã có "Mở app")
    expect(goi.map((g) => g.payload.name)).toEqual(['screen_view', 'Bước menu: menu']);
    expect(goi[0].payload.properties.__path).toBe('/app/ios');
    expect(goi[1].payload.properties).toEqual({ 'Nền tảng': 'iOS', 'Bản web': 'x', 'Bước': 'menu', 'Mã sự kiện': 'buoc_menu' });
    expect(goi[0].payload.properties.__title).toBe('Mở app (iOS)');
  });

  it('profileId: mã máy khi chưa có mã người, mã người khi có; bỏ tham số undefined', () => {
    const goi: any[] = [];
    bat('abc', goi);
    opSuKien('a', { b: undefined });
    opNguoi('u42');
    opSuKien('c');
    expect(goi[1].payload.profileId).toBe('mabc');
    expect('b' in goi[1].payload.properties).toBe(false);
    expect(goi[2].payload.profileId).toBe('mabc');                  // mã CHỐT theo máy, không đổi
    expect(goi[2].payload.properties['Mã người chơi']).toBe('u42');
  });

  it('châu Âu (maMay null): không gửi profileId kể cả có mã người', () => {
    const goi: any[] = [];
    bat(null, goi);
    opNguoi('u42');
    opSuKien('a');
    expect(goi.every((g) => g.payload.profileId === undefined)).toBe(true);
  });

  it('lỗi mạng không ném ra, chỉ đếm', async () => {
    localStorage.setItem('mm.op.pid', 'mm');
    batOp({ duong: '/', maMay: 'm', chung: {}, gui: () => Promise.reject(new Error('x')) });
    expect(() => opSuKien('a')).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
    expect(opDem.loi).toBe(2);
  });

  it('screen_view: không lặp cùng màn, menu ghép bước', () => {
    const goi: any[] = [];
    bat('abc', goi);
    opManHinh('/menu'); opBuocMenu('players'); opBuocMenu('players'); opBuocMenu('bot');
    opManHinh('/van/bot'); opManHinh('/van/bot'); opManHinh('/menu');
    const man = goi.slice(1).filter((g) => g.payload.name === 'screen_view');
    expect(man.map((g) => g.payload.properties.__path)).toEqual(['/menu', '/menu/players', '/menu/bot', '/van/bot', '/menu/bot']);
    // kèm tên Việt dễ đọc cho từng màn
    expect(goi.slice(1).filter((g) => g.payload.name.startsWith('Vào màn')).map((g) => g.payload.name))
      .toEqual(['Vào màn: Trang chủ', 'Vào màn: Trang chủ', 'Vào màn: Chọn máy đấu', 'Vào màn: Ván bot', 'Vào màn: Chọn máy đấu']);
  });

  it('tên sự kiện cụ thể: bấm nút nào, ván gì, kết quả gì (02.12.2026)', async () => {
    const { tenOp } = await import('@/lib/openpanel-ten');
    expect(tenOp('bam_nut', { nhan: 'Chơi nhanh', nut: 'button.o-vuong' })).toBe('Bấm: Chơi nhanh');
    expect(tenOp('bam_nut', { nut: 'button.nut-moi-ra' })).toBe('Bấm: nut moi ra');
    expect(tenOp('van_bat_dau', { che_do: 'dau_may_normal', so_the: 16 })).toBe('Bắt đầu ván: Đấu máy: Gà cứng · 16 thẻ');
    expect(tenOp('van_ket_thuc', { che_do: 'choi_nhanh', ket_qua: 'thang' })).toBe('Kết thúc ván: Chơi nhanh · Thắng');
    expect(tenOp('van_ket_thuc', { che_do: 'online_may', ket_qua: 'thua' })).toBe('Kết thúc ván: Online (có máy) · Thua');
    expect(tenOp('van_bo_do', { che_do: 'chien_dich' })).toBe('Bỏ ván: Chiến dịch');
    expect(tenOp('ket_qua_chon', { hanh_dong: 'choi_lai' })).toBe('Kết quả: Chơi lại');
    expect(tenOp('truoc_van', { hanh_dong: 'bat_dau', kieu: 'nhanh' })).toBe('Trước ván: bắt đầu · Chơi nhanh');
  });

  it('mã nút: bỏ class trang trí, không lấy chữ khi có tên người chơi', () => {
    document.body.innerHTML = `<button id="a" class="btn-primary thach th-vang nut-san">Sẵn sàng</button>
      <button id="b" class="o"><span class="ten">Kiên</span></button>
      <div class="ten-kq"><button id="c" class="btn">Mời</button></div>
      <button id="d" class="tron thach" aria-label="Tạm dừng"><svg></svg></button>`;
    const q = (id: string) => document.getElementById(id)!;
    expect(maNut(q('a'))).toEqual({ nut: 'button.nut-san', nhan: 'Sẵn sàng' });
    expect(maNut(q('b'))).toEqual({ nut: 'button' });
    expect(maNut(q('c'))).toEqual({ nut: 'button' });
    expect(maNut(q('d'))).toEqual({ nut: 'button', nhan: 'Tạm dừng' });
  });

  it('tên thân thiện: mo_chuc_nang tách theo chức năng, tên lạ giữ nguyên', () => {
    const goi: any[] = [];
    bat('abc', goi);
    opSuKien('mo_chuc_nang', { chuc_nang: 'xep_hang' });
    opSuKien('mo_chuc_nang', { chuc_nang: 'moi_toanh' });
    opSuKien('su_kien_la');
    expect(goi.slice(1).map((g) => g.payload.name)).toEqual(['Mở: Bảng xếp hạng', 'Mở: moi_toanh', 'su_kien_la']);
  });

  it('tên công khai: gửi identify khi có cả mã + tên, không lặp, châu Âu không gửi', () => {
    const goi: any[] = [];
    bat('abc', goi);
    opTen('Kiên'); opTen('Kiên '); opNguoi('u7');
    const id = goi.filter((g) => g.type === 'identify');
    expect(id.map((g) => [g.payload.profileId, g.payload.firstName])).toEqual([['mabc', 'Kiên'], ['mabc', 'Kiên']]);
    expect(id[1].payload.properties['Mã người chơi']).toBe('u7');
    _datLaiOp();
    const goi2: any[] = [];
    bat(null, goi2); opTen('Kiên');
    expect(goi2.some((g) => g.type === 'identify')).toBe(false);
  });

  it('thông tin hồ sơ: gộp vào identify, không gửi lại khi không đổi', () => {
    const goi: any[] = [];
    bat('abc', goi);
    opHoSo({ tong_xu: 100, chuoi_ngay: 3, rong: undefined });
    opHoSo({ tong_xu: 100 });
    opTen('Kiên');
    opHoSo({ tong_xu: 120 });
    const id = goi.filter((g) => g.type === 'identify');
    expect(id).toHaveLength(3);
    expect(id[0].payload.properties).toMatchObject({ 'Tổng xu': 100, 'Chuỗi ngày': 3 });
    expect('rong' in id[0].payload.properties).toBe(false);
    expect('Rong' in id[0].payload.properties).toBe(false);
    expect(id[2].payload).toMatchObject({ firstName: 'Kiên', properties: { 'Tổng xu': 120, 'Chuỗi ngày': 3 } });
  });

  it('khoá + giá trị có dấu; tên cập nhật có dấu', async () => {
    const { dichThuocTinh, tenOp } = await import('../src/lib/openpanel-ten');
    expect(dichThuocTinh({ ket_qua: 'thang', bac: 2, hoan_hao: false, __path: '/x', man: '/thu-thach', la: 'y' }))
      .toEqual({ 'Kết quả': 'Thắng', 'Bậc': 'Vàng', 'Hoàn hảo': 'Không', __path: '/x', 'Màn': 'Thử thách hôm nay', la: 'y' });
    expect(tenOp('ota_ve_url_san_trong_1', {})).toBe('Cập nhật: khôi phục trang (url san trang chủ 1)');
    expect(tenOp('ota_ap_trong', {})).toBe('Cập nhật: áp gói (trang chủ)');
  });

  it('máy mới: chờ mã người (≤ 3 giây) rồi CHỐT, đổi mã sau đó vẫn giữ hồ sơ cũ', () => {
    vi.useFakeTimers();
    const goi: any[] = [];
    batOp({ duong: '/', maMay: 'xyz', chung: {}, gui: async (b) => { goi.push(JSON.parse(b)); } });
    opSuKien('a');
    expect(goi).toHaveLength(0);                                      // đang chờ mã
    opNguoi('k1');
    expect(goi.map((g) => g.payload.profileId)).toEqual(['k1', 'k1']); // screen_view + a, chốt k1
    expect(localStorage.getItem('mm.op.pid')).toBe('k1');
    opNguoi('u9'); opSuKien('b');
    expect(goi.at(-1).payload.profileId).toBe('k1');
    vi.useRealTimers();
  });

  it('máy mới không có mã người: sau 3 giây chốt mã máy', () => {
    vi.useFakeTimers();
    const goi: any[] = [];
    batOp({ duong: '/', maMay: 'xyz', chung: {}, gui: async (b) => { goi.push(JSON.parse(b)); } });
    vi.advanceTimersByTime(3000);
    expect(goi[0].payload.profileId).toBe('mxyz');
    expect(localStorage.getItem('mm.op.pid')).toBe('mxyz');
    vi.useRealTimers();
  });

  it('chiUtm: chỉ giữ utm_* (bỏ mã phòng), screen_view có query vẫn có tên màn', () => {
    expect(chiUtm('?room=123&utm_source=facebook&utm_campaign=fb_yeuxa&x=1')).toBe('?utm_source=facebook&utm_campaign=fb_yeuxa');
    expect(chiUtm('?online=1')).toBe('');
    expect(chiUtm('')).toBe('');
    const goi: any[] = [];
    batOp({ duong: '/?utm_source=reddit', maMay: null, chung: {}, gui: async (b) => { goi.push(JSON.parse(b)); } });
    expect(goi[0].payload.properties.__path).toBe('/?utm_source=reddit');
  });
});
