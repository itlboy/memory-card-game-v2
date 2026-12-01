import { afterEach, describe, expect, it } from 'vitest';
import { _datLaiOp, batOp, opDem, opNguoi, opSuKien } from '../src/lib/openpanel';

const bat = (maMay: string | null, goi: unknown[]) =>
  batOp({ duong: '/app/ios', maMay, chung: { nen_tang: 'ios', ban_web: 'x' }, gui: async (b) => { goi.push(JSON.parse(b)); } });

describe('OpenPanel', () => {
  afterEach(() => _datLaiOp());

  it('giữ sự kiện trước khi bật, gửi screen_view mở đầu rồi gửi bù', () => {
    const goi: any[] = [];
    opSuKien('buoc_menu', { buoc: 'menu' });
    bat('abc', goi);
    expect(goi.map((g) => g.payload.name)).toEqual(['screen_view', 'buoc_menu']);
    expect(goi[0].payload.properties.__path).toBe('/app/ios');
    expect(goi[1].payload.properties).toEqual({ nen_tang: 'ios', ban_web: 'x', buoc: 'menu' });
  });

  it('profileId: mã máy khi chưa có mã người, mã người khi có; bỏ tham số undefined', () => {
    const goi: any[] = [];
    bat('abc', goi);
    opSuKien('a', { b: undefined });
    opNguoi('u42');
    opSuKien('c');
    expect(goi[1].payload.profileId).toBe('mabc');
    expect('b' in goi[1].payload.properties).toBe(false);
    expect(goi[2].payload.profileId).toBe('u42');
  });

  it('châu Âu (maMay null): không gửi profileId kể cả có mã người', () => {
    const goi: any[] = [];
    bat(null, goi);
    opNguoi('u42');
    opSuKien('a');
    expect(goi.every((g) => g.payload.profileId === undefined)).toBe(true);
  });

  it('lỗi mạng không ném ra, chỉ đếm', async () => {
    batOp({ duong: '/', maMay: 'm', chung: {}, gui: () => Promise.reject(new Error('x')) });
    expect(() => opSuKien('a')).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
    expect(opDem.loi).toBe(2);
  });
});
