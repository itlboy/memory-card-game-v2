import { describe, expect, it } from 'vitest';
import { CANH_TAT_CA, canhNuocMinh } from '@/lib/canh';

/* Cảnh của nước mình (03.12.2026): múi giờ trước, ngôn ngữ máy chỉ khi không biết múi giờ. */
describe('canhNuocMinh', () => {
  it('đoán theo múi giờ', () => {
    expect(canhNuocMinh('Asia/Ho_Chi_Minh', ['en-US'])).toBe('qg-vn');
    expect(canhNuocMinh('Asia/Bangkok', [])).toBe('qg-th');
    expect(canhNuocMinh('Europe/Berlin', [])).toBe('qg-de');
    expect(canhNuocMinh('Europe/Prague', [])).toBe('qg-cz');
    expect(canhNuocMinh('Asia/Kolkata', [])).toBe('qg-in');
    expect(canhNuocMinh('Asia/Calcutta', [])).toBe('qg-in');
    expect(canhNuocMinh('America/Sao_Paulo', [])).toBe('qg-br');
    expect(canhNuocMinh('America/Mexico_City', [])).toBe('qg-mx');
    expect(canhNuocMinh('America/Indiana/Indianapolis', [])).toBe('qg-us');
    expect(canhNuocMinh('Europe/Istanbul', [])).toBe('qg-tr');
    expect(canhNuocMinh('Asia/Shanghai', [])).toBe('qg-cn');
    expect(canhNuocMinh('Asia/Tokyo', [])).toBe('anh-dao');
  });
  it('múi giờ nước khác thì không đoán theo ngôn ngữ (London máy en-US, Đài Bắc máy zh-CN)', () => {
    expect(canhNuocMinh('Europe/London', ['en-US'])).toBeNull();
    expect(canhNuocMinh('Asia/Taipei', ['zh-CN'])).toBeNull();
  });
  it('không biết múi giờ thì dùng vùng rồi ngôn ngữ máy', () => {
    expect(canhNuocMinh('UTC', ['pt-BR'])).toBe('qg-br');
    expect(canhNuocMinh('', ['zh-Hans-CN'])).toBe('qg-cn');
    expect(canhNuocMinh('Etc/GMT', ['th'])).toBe('qg-th');
    expect(canhNuocMinh('Etc/GMT', ['cs'])).toBe('qg-cz');
    expect(canhNuocMinh('UTC', ['hi-IN'])).toBe('qg-in');
    expect(canhNuocMinh('UTC', ['de-DE'])).toBe('qg-de');
    expect(canhNuocMinh('UTC', ['fr-FR'])).toBeNull();
  });
  it('mọi cảnh trả về đều có thật', () => {
    for (const mg of ['Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'Asia/Tokyo']) expect(CANH_TAT_CA).toContain(canhNuocMinh(mg, []));
  });
});
