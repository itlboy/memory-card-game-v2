import { beforeEach } from 'vitest';
import { _datLaiLichSu } from '@/lib/lich-su';

/*
 * Hạn mức ghi lịch sử (lib/lich-su.ts) đếm theo cửa sổ 10 giây — cả một file test dựng app nhiều lần chạy trong vài giây
 * nên chạm hạn mức giả. Mỗi test bắt đầu với bộ đếm sạch (như một lần mở app).
 */
beforeEach(() => { _datLaiLichSu(); });
