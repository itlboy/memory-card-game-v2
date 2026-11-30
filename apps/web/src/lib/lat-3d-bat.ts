import { ref, watch } from 'vue';
import { dangDebug } from './debug';

/**
 * Công tắc "Lật 3D (thử)" trong màn debug (30.11.2026) — nhẹ, để CardTile đọc mà KHÔNG kéo three.js vào gói chính;
 * lib/lat-3d (three.js) chỉ tải khi công tắc bật. Chỉ có tác dụng khi đang debug.
 */
const KHOA = 'mm.dbg.lat3d';
const doc = (): boolean => { try { return localStorage.getItem(KHOA) === '1'; } catch { return false; } };
export const lat3dBat = ref(doc());
watch(lat3dBat, (v) => { try { if (v) localStorage.setItem(KHOA, '1'); else localStorage.removeItem(KHOA); } catch { /* chế độ riêng tư */ } });
/** Đang debug VÀ đã bật công tắc. */
export const dungLat3D = (): boolean => dangDebug.value && lat3dBat.value;
