<script setup lang="ts">
import { Check, Flag, ListFilter, LoaderCircle, Search, Star, Swords, X } from 'lucide-vue-next';
import { sfx } from '@/lib/audio';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { moChucNang } from '@/lib/phan-tich';
import { t } from '@/lib/i18n';
import { num } from '@/lib/format';
import { SAO_CD_TOI_DA } from '@/lib/storage';
import { store } from '@/lib/storage';
import { bangXepHang, bxhLanTruoc, bxhOnline, conTheMay, datTenKhach, khachDangAn, luuThemLanTruoc, me, themLanTruoc, timBxh, trangBxh, type BangXh, type DongBxh, type DongHang, type LoaiBxh } from '@/lib/taikhoan';
import MatBot from './MatBot.vue';
import DauPremium from './DauPremium.vue';
import CoNuoc from './CoNuoc.vue';
import DauDebug from './DauDebug.vue';
import VachCho from './VachCho.vue';
import { CACH_MOI_LAI_MS, daThach, soNguoiOnline, trongPhongOnline, type ThachDau } from '@/lib/sanh';
import { ghiHang } from '@/lib/hang-xu';
import { dangDebug } from '@/lib/debug';
import { DAU_THACH, thachMo, theNguoi, theNguoiCo, type UngVien } from '@/lib/thach-dau';
import TheNguoiHop from './TheNguoiHop.vue';

/**
 * BẢNG XẾP HẠNG (19.11.2026, mockup duyệt https://claude.ai/artifact/CYPTEG9edvmDEgEGFuEnzy):
 * mở từ viên đồng xu trên thanh trên cùng (và từ màn Tài khoản). Cả người CHƯA đăng nhập cũng
 * lên bảng chung (tên trong game + mặt thú) và luôn biết hạng mình: thẻ vàng đầu bảng "#137
 * trong 2.431 người chơi" + còn bao nhiêu điểm để vượt người ngay trên. Ngoài top 20 thì dòng
 * của mình ghim ở đáy kèm người ngay trên/dưới.
 *
 * Khách: ô đặt tên (chưa có tên thì mở sẵn), lời mời đăng nhập để giữ điểm, và "Ẩn tôi khỏi
 * bảng" — chính sách quyền riêng tư hứa nút này (pv.s2d).
 */
const props = defineProps<{ xu?: number }>();
const emit = defineEmits<{ close: []; thach: [ThachDau]; 'thach-dau': [soThe: number, nguoi: UngVien]; 'mo-thach': [] }>();
const closeBtn = ref<HTMLButtonElement | null>(null);
/*
 * HAI TAB (20.11.2026, mockup duyệt https://claude.ai/artifact/WqxQ9L7SgMRzERfoqkCgxP — chủ dự án: "bảng xếp hạng tuần
 * để người chơi mới có động lực"): "Tuần" (mở mặc định) và "Mọi lúc". Tuần = thứ Hai 00:00 UTC; ‹ › xem các tuần cũ
 * (server giữ lịch sử). Hạng trên viên xu là HẠNG TUẦN NÀY (20.11.2026) — chỉ bảng Tuần, tuần này mới gọi ghiHang.
 */
const loai = ref<LoaiBxh>('tuan');
/** Thứ Hai của tuần cũ đang xem; undefined = tuần này. */
const tuanXem = ref<string | undefined>(undefined);
/** Hiện NGAY bảng lần trước (bxhLanTruoc) rồi thay bằng số mới — xem taikhoan.ts. */
const bang = ref<BangXh | null>(bxhLanTruoc('tuan'));
const loi = ref(false);
/** Đang hỏi số mới: bảng lần trước vẫn hiện BÌNH THƯỜNG (23.11.2026 bỏ làm mờ); số mới về thì dòng trượt về chỗ mới. */
const dangTai = ref(false);

const laKhach = computed(() => !me.value && !conTheMay.value);   // còn thẻ máy = chủ dòng tài khoản, không phải khách
const khachAn = khachDangAn;
const tenMay = ref(store.playerNames()[0] ?? '');
const tenNhap = ref(tenMay.value);
const dangLuu = ref(false);

/*
 * DÒNG TRƯỢT VỀ VỊ TRÍ MỚI khi số mới về (23.11.2026, chủ dự án: "khi kết quả mới có thay đổi thì mình di chuyển vị trí").
 * Kỹ thuật FLIP: chụp vị trí từng người (`data-k`) TRƯỚC khi Vue vẽ lại, vẽ xong thì cho phần tử trượt từ chỗ cũ về chỗ mới.
 * Chỉ khi vẫn ở cùng tab + cùng tuần (đổi tab là bảng khác, trượt qua lại chỉ gây rối). Bảng công khai không mang id nên
 * khoá = tên + mặt + số khách; hai người trùng khoá thì bỏ qua cả hai (không đoán ai là ai).
 */
const gocEl = ref<HTMLElement | null>(null);
const khoa = (d: DongBxh): string => `${d.name}|${d.mat ?? ''}|${d.khach ?? ''}`;
function chupViTri(): Map<string, DOMRect> {
  const m = new Map<string, DOMRect>(), trung = new Set<string>();
  for (const el of gocEl.value?.querySelectorAll<HTMLElement>('[data-k]') ?? []) {
    const k = el.dataset.k!;
    if (m.has(k)) trung.add(k); else m.set(k, el.getBoundingClientRect());
  }
  for (const k of trung) m.delete(k);
  return m;
}
async function truotDong(truoc: Map<string, DOMRect>): Promise<void> {
  if (!truoc.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  await nextTick();
  const sau = chupViTri();
  for (const el of gocEl.value?.querySelectorAll<HTMLElement>('[data-k]') ?? []) {
    const a = truoc.get(el.dataset.k!), b = sau.get(el.dataset.k!);
    if (!a || !b) continue;
    const dx = a.left - b.left, dy = a.top - b.top;
    if (Math.abs(dx) < 2 && Math.abs(dy) < 2) continue;
    el.animate([{ transform: `translate(${dx}px, ${dy}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }], { duration: 520, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }
}

let luot = 0;
/** Tab + tuần của bảng đang hiện — chỉ trượt dòng khi số mới thuộc CÙNG bảng. */
let cungBang = 'tuan|';
async function tai(): Promise<void> {
  loi.value = false;
  // Đang có bảng cũ mà mất mạng: giữ bảng cũ, không báo lỗi đè lên
  dangTai.value = true;
  const l = loai.value, w = tuanXem.value, so = ++luot;
  // Giữ phần dưới top đã có (bộ nhớ phiên → bản lưu lần trước) thay vì xoá trắng rồi hiện xương xám lại
  them.value = boNho.get(`${l}|${w ?? ''}`) ?? (w ? [] : themLanTruoc(l, undefined)); hetThem.value = false;
  void bxhOnline(l, w).then((ds) => { if (so === luot) dsOl.value = ds; }).catch(() => { if (so === luot) dsOl.value = []; });
  try {
    const b = await bangXepHang(l, w);
    if (so !== luot) return;   // đã bấm sang tab / tuần khác — bỏ kết quả cũ
    const truoc = bang.value && cungBang === `${l}|${w ?? ''}` ? chupViTri() : new Map<string, DOMRect>();
    cungBang = `${l}|${w ?? ''}`;
    bang.value = b;
    void truotDong(truoc);
    void napSan(so).then(() => { if (so === luot) void napBangKia(l, w); });
    if (l === 'tuan' && !w) ghiHang(b);
    void keoToiMinh().then(henNap);   // nạp sẵn thẻ người đang thấy (dừng cuộn cũng gọi)
  } catch { if (so === luot && !bang.value) loi.value = true; } finally { if (so === luot) dangTai.value = false; }
}
function doiLoai(l: LoaiBxh): void {
  if (l === loai.value) return;
  moChucNang('xep_hang_tab', { loai: l });
  loai.value = l; tuanXem.value = undefined; chiOnline.value = false;
  bang.value = bxhLanTruoc(l);
  void tai();
}
const NGAY = 86_400_000;
const congNgay = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * NGAY).toISOString().slice(0, 10);
/** Sang tuần trước (-1) / sau (+1). Về đúng tuần hiện tại thì xin "tuần này" (undefined) để được lưu làm bảng lần trước. */
function doiTuan(buoc: -1 | 1): void {
  // Nút KHÔNG khoá lúc đang tải (27.11.2026, chủ dự án: "hiện luôn đi, dữ liệu có rồi") — bấm liên tiếp thì tính từ tuần
  // vừa chọn (tuanXem), không từ bảng đang hiện (có thể còn là tuần cũ chưa tải xong); kết quả cũ về muộn bị `luot` bỏ.
  const goc = tuanXem.value ?? bang.value?.tuan?.batDau;
  if (!goc) return;
  const moi = congNgay(goc, 7 * buoc);
  tuanXem.value = buoc === 1 && Date.parse(`${moi}T00:00:00Z`) + 7 * NGAY > Date.now() ? undefined : moi;
  void tai();
}
const tuan = computed(() => (loai.value === 'tuan' ? bang.value?.tuan ?? null : null));
const ngayNgan = (d: string): string => new Intl.DateTimeFormat(document.documentElement.lang || undefined, { day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
/** "Tuần này" / "Tuần trước" / "3 – 9/11". */
const tenTuan = computed(() => {
  const tw = tuan.value;
  if (!tw) return '';
  if (tw.nay) return t('bxh.tuanNay');
  if (tw.het + 7 * NGAY > Date.now()) return t('bxh.tuanTruoc');
  return `${ngayNgan(tw.batDau)} – ${ngayNgan(congNgay(tw.batDau, 6))}`;
});
/** Dòng nhỏ: tuần này "còn 3 ngày" (ngày cuối: "còn 5 giờ"); tuần trước: ngày tháng. Chủ dự án: "hiển thị đơn giản hơn". */
const phuTuan = computed(() => {
  const tw = tuan.value;
  if (!tw) return '';
  if (tw.nay) {
    const con = tw.het - Date.now();
    return con >= NGAY ? t('bxh.conNgay', { n: Math.floor(con / NGAY) }) : t('bxh.conGio', { n: Math.max(1, Math.ceil(con / 3_600_000)) });
  }
  return tenTuan.value === t('bxh.tuanTruoc') ? `${ngayNgan(tw.batDau)} – ${ngayNgan(congNgay(tw.batDau, 6))}` : '';
});
/** Đầu tuần chưa ai có điểm → mời chơi thay vì bảng trống. */
const tuanTrong = computed(() => !!tuan.value?.nay && !bang.value?.top.length);
/*
 * MỞ LÀ KÉO TỚI DÒNG MÌNH (20.11.2026, mockup duyệt https://claude.ai/artifact/4GKeTS7QbeoLB2XV3phdne): dòng mình nằm
 * trong danh sách mà khuất dưới thì cuộn cho nó ra GIỮA vùng cuộn + loé một nhịp. Đang thấy sẵn thì thôi (không giật).
 * Dòng mình ngoài top (ghim ở đáy) thì đã luôn thấy — không cuộn.
 */
const vungCuon = ref<HTMLElement | null>(null);
async function keoToiMinh(): Promise<void> {
  await nextTick();
  const v = vungCuon.value, d = v?.querySelector<HTMLElement>('.bxh li.toi');
  if (!v || !d) return;
  const tren = d.offsetTop - v.offsetTop, duoi = tren + d.offsetHeight;
  if (tren >= v.scrollTop && duoi <= v.scrollTop + v.clientHeight) return;
  v.scrollTo({ top: Math.max(0, tren - v.clientHeight / 2 + d.offsetHeight / 2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  d.classList.remove('nhay'); void d.offsetWidth; d.classList.add('nhay');
}
onMounted(() => { closeBtn.value?.focus(); void tai(); });

const ten = (d: DongBxh): string => d.name || (d.khach ? t('bxh.khach', { so: d.khach }) : '?');

/*
 * ONLINE + THÁCH ĐẤU (21.11.2026, mockup duyệt https://claude.ai/artifact/9DrmCWLCmnfSRy3JYnNiiG mục 1): chấm xanh nhỏ
 * trên mặt thú = đang mở app; chấm cam + "Đang chơi" cạnh tên = đang ở phòng/ván online. Nút "Thách" chỉ ở người rảnh
 * (server gửi `ol.sid`), không ở dòng mình, và ẩn khi chính mình đang ở phòng online (mời ngay trong phòng). Thách
 * rồi thì nút thành vạch chờ (cùng khoảng như nút Mời — nhớ theo tên vì `sid` đổi mỗi lần nối lại).
 */
const nhip = ref(0);
const thachDuoc = (d: DongBxh): boolean => !!d.ol?.sid && !d.toi && !trongPhongOnline.value;
const choThach = (d: DongBxh): number => { void nhip.value; const h = daThach.value[ten(d)] ?? 0; return h > Date.now() ? h : 0; };
function thach(d: DongBxh): void {
  if (!d.ol?.sid) return;
  moChucNang('xep_hang_thach');
  emit('thach', { sid: d.ol.sid, ten: ten(d), mat: d.mat ?? '🙂' });
}
/*
 * THẺ NGƯỜI CHƠI (10.12.2026, DEBUG — mockup duyệt https://claude.ai/artifact/TGJ5WN8tKtpGwDodP9Q2y5): bấm một dòng mở popup giữa màn
 * (TheNguoiChoi) có Thách đấu + Mời chơi ngay; nút "Thách" nhỏ trên từng dòng ẩn đi. Bản thường giữ nguyên như cũ.
 */
const thachNho = (d: DongBxh): boolean => thachDuoc(d) && !thachMo.value;
/* ---------- TÌM TRONG BẢNG (11.12.2026, mockup duyệt https://claude.ai/artifact/2RkfnpH4wx22f1b2GdjMKH) ----------
 * Gõ từ 2 chữ → máy chủ tìm TOÀN BỘ người chơi (≤ 100), hạng theo bảng đang xem (tab + tuần đang lùi xem). Xoá ô → bảng cũ y nguyên
 * (bảng không bị gỡ khỏi DOM nên giữ vị trí cuộn). Đo `xep_hang_tim` một lần mỗi lần mở bảng có gõ tìm. */
type DongTim = DongBxh & { hang: number | null };
const tim = ref('');
const timKq = ref<DongTim[] | null>(null);
const timDang = ref(false);
const timLoi = ref(false);
const dangTimBang = computed(() => tim.value.trim().length >= 2);
let timHen: ReturnType<typeof setTimeout> | undefined;
let timLuot = 0;
let daDoTim = false;
watch([tim, loai, tuanXem], () => {
  clearTimeout(timHen);
  const q = tim.value.trim();
  timKq.value = null; timLoi.value = false;
  if (q.length < 2) { timDang.value = false; return; }
  timDang.value = true;
  const so = ++timLuot;
  timHen = setTimeout(async () => {
    if (!daDoTim) { daDoTim = true; moChucNang('xep_hang_tim', { loai: loai.value }); }
    const r = await timBxh(loai.value, tuanXem.value, q);
    if (so !== timLuot) return;
    timDang.value = false;
    if (r) timKq.value = r; else timLoi.value = true;
  }, 350);
});
onBeforeUnmount(() => clearTimeout(timHen));
/** Tách tên thành phần thường + phần khớp (tô vàng), không phân biệt hoa thường. */
function catKhop(ten: string): { s: string; k: boolean }[] {
  const q = tim.value.trim();
  const i = q ? ten.toLocaleLowerCase().indexOf(q.toLocaleLowerCase()) : -1;
  if (i < 0) return [{ s: ten, k: false }];
  return [{ s: ten.slice(0, i), k: false }, { s: ten.slice(i, i + q.length), k: true }, { s: ten.slice(i + q.length), k: false }].filter((x) => x.s);
}
const tenBangTim = computed(() => (loai.value === 'tat' ? t('bxh.tabMoiLuc') : tenTuan.value || t('bxh.tuanNay')));

/** Thẻ đang mở — CHỈ TheNguoiHop đọc trong template (bảng không vẽ lại khi mở/đóng thẻ, 13.12.2026). */
const khoThe = { the: shallowRef<DongBxh | null>(null), hang: shallowRef<{ hang: number; loai: LoaiBxh } | null>(null) };
const moThe = khoThe.the;
/** Hạng của dòng vừa bấm ở bảng ĐANG XEM — thẻ hiện ngay ô hạng đó, không chờ máy chủ. */
const hangThe = khoThe.hang;
/** Chạm xuống là xin thẻ người chơi luôn (12.12.2026, chủ dự án: "bấm vào tên vẫn có độ delay") — tới lúc nhả tay (click)
 *  dữ liệu thường đã về; theNguoi tự gộp yêu cầu trùng + nhớ 2 phút. */
function napThe(d: DongBxh | undefined): void {
  if (d?.tk && thachMo.value && !d.toi) void theNguoi(d.tk);
}
/*
 * NẠP SẴN THẺ người đang hiện trên màn (13.12.2026, chủ dự án: "vẫn còn delay khi bấm tên"): máy chủ xử lý ~1 ms nhưng đường
 * VN → Cloudflare → máy Mỹ mất 0,4–0,9 giây mỗi lần — chờ tới lúc bấm thì lúc nào cũng thấy trễ. Dừng cuộn 350 ms thì xin
 * thẻ ≤ 8 người đang thấy chưa có trong bộ nhớ; ngân sách ≤ 40 lần/phút (máy chủ chặn 120/phút/IP chung mọi /api/thach/*).
 */
const NAP_LUOT = 8, NAP_PHUT = 40;
let napHen: ReturnType<typeof setTimeout> | undefined;
let napCua = { tu: 0, n: 0 };
function napHienTai(): void {
  const v = vungCuon.value;
  if (!v || !thachMo.value || chiOnline.value) return;
  const bay = Date.now();
  if (bay - napCua.tu > 60_000) napCua = { tu: bay, n: 0 };
  const theoKhoa = new Map(dongGiua.value.map((x) => [khoa(x.d), x.d] as const));
  const r = v.getBoundingClientRect();
  let lan = 0;
  for (const li of v.querySelectorAll<HTMLElement>('li[data-k]')) {
    if (lan >= NAP_LUOT || napCua.n >= NAP_PHUT) break;
    const b = li.getBoundingClientRect();
    if (b.bottom < r.top || b.top > r.bottom) continue;
    const d = theoKhoa.get(li.dataset.k ?? '');
    if (!d?.tk || d.toi || theNguoiCo(d.tk)) continue;
    void theNguoi(d.tk); lan++; napCua.n++;
  }
}
function henNap(): void { clearTimeout(napHen); napHen = setTimeout(napHienTai, 350); }
onBeforeUnmount(() => clearTimeout(napHen));
/*
 * MỞ THẺ NGAY KHI CHẠM (14.12.2026, chủ dự án: "khi bấm xuống là hiện popup luôn chứ ko phải chờ bỏ tay ra"): chạm giữ yên 70 ms là
 * mở — chưa nhả tay. Không mở đúng lúc chạm vì bảng là danh sách cuộn: mỗi lần đặt ngón để cuộn sẽ bật thẻ rồi tắt (nháy). Ngón
 * trượt > 8 px / trình duyệt nhận cuộn (pointercancel) trước 70 ms là huỷ; nhả sớm hơn thì `click` mở như cũ.
 */
/*
 * NHẢ TAY MỚI MỞ THẺ (15.12.2026, chủ dự án: "bấm vào bỏ tay ra mới hiện popup, thêm hiệu ứng lúc bấm cho đỡ cảm giác delay").
 * Trước đây giữ 70ms là mở ngay khi tay còn trên màn. Giờ: chạm → dòng lún xuống (.dang-nhan) + nạp sẵn thẻ; `click` (nhả tay) mới mở.
 * Kéo quá 8px (đang cuộn) thì bỏ lún. Không setTimeout, không vẽ lại cả bảng: chỉ đổi class trên đúng một <li>.
 */
let nhanX = 0, nhanY = 0;
let dangNhanEl: HTMLElement | null = null;
function nhan(e: PointerEvent, d: DongBxh, _hang?: number): void {
  napThe(d);
  huyNhan();
  if (!thachMo.value || e.button > 0 || (e.target as Element | null)?.closest('button')) return;
  nhanX = e.clientX; nhanY = e.clientY;
  dangNhanEl = e.currentTarget as HTMLElement;
  dangNhanEl.classList.add('dang-nhan');
}
function keoNhan(e: PointerEvent): void { if (dangNhanEl && Math.hypot(e.clientX - nhanX, e.clientY - nhanY) > 8) huyNhan(); }
function huyNhan(): void { dangNhanEl?.classList.remove('dang-nhan'); dangNhanEl = null; }
onBeforeUnmount(huyNhan);
/** Thẻ vừa đóng bằng chạm ra ngoài (đóng NGAY lúc chạm): cú nhả tay ngay sau đó không được mở nhầm dòng bên dưới. */
let dongTheLuc = 0;
watch(moThe, (v, cu) => { if (!v && cu) dongTheLuc = performance.now(); });
function bamDong(d: DongBxh | undefined, hang?: number): void {
  huyNhan();
  if (!d || !thachMo.value || moThe.value === d || performance.now() - dongTheLuc < 450) return;
  hangThe.value = hang && !tuanXem.value ? { hang, loai: loai.value } : null;
  moThe.value = d;   // vẽ thẻ TRƯỚC; tiếng + thống kê để sau khung hình (13.12.2026: "delay khi bấm và popup hiện lên")
  sfx.select();
  setTimeout(() => moChucNang('xep_hang_the'), 0);
}
const daMoiThe = (d: DongBxh): boolean => !!choThach(d);
function thachThe(soThe: number): void {
  const d = moThe.value;
  if (!d?.tk) return;
  moThe.value = null;
  moChucNang('xep_hang_thach_dau');
  emit('thach-dau', soThe, { name: d.name, mat: d.mat ?? '🙂', mau: d.mau, khach: d.khach, ol: d.ol, tk: d.tk, hang: 0, totalScore: d.totalScore });
}
function moiThe(): void {
  const d = moThe.value;
  moThe.value = null;
  if (d) thach(d);
}
/** Số người đang online trong các dòng đang hiện (trừ mình). */
/**
 * LỌC NGƯỜI ONLINE (22.11.2026, chủ dự án: "báo 1 người online mà không filter được… filter đi để mời thách đấu cho dễ").
 * Dòng "N người đang online" là NÚT bật/tắt: bật thì chỉ còn những người đang online (cả top 3 trên bục lẫn 3 người
 * chót), mỗi dòng giữ hạng thật + nút Thách. Đổi tab / đổi tuần / hết người online thì tự tắt.
 */
const chiOnline = ref(false);
/** 23.11.2026: danh sách người online lấy THẲNG từ server (`bxhOnline`) — cả người ngoài top 20; nút lọc luôn hiện. */
const dsOl = ref<DongHang[]>([]);
// TÍNH CẢ MÌNH (23.11.2026, chủ dự án: "bảng xếp hạng đang bỏ tôi, cho thêm vào đi") — đang mở bảng thì mình đang online,
// kể cả khi app không nối sảnh (tắt nhận lời mời nên server không gắn `ol`). Dòng của mình có nhãn "Bạn", không nút Thách.
const dsOnline = computed(() => dsOl.value.filter((d) => d.ol || d.toi).map((d) => ({ d, hang: d.hang })));
/*
 * CÙNG MỘT CON SỐ VỚI Ô CHƠI ONLINE (27.11.2026, chủ dự án: "hiện có 3 người online mà vào bảng xếp hạng chỉ có 1 người"). Bảng
 * chỉ có dòng cho người ĐÃ CÓ HẠNG (đã chơi, không ẩn, khách còn hạn; tab tuần: có ván tuần này) và đang bật nhận lời mời — người
 * mới cài, khách chưa lên bảng, người tắt nhận lời mời vẫn đang online nhưng không có dòng. Nên chip đếm TẤT CẢ người online
 * (số của server, như trang chủ), danh sách lọc thêm một dòng cuối "+N người đang online chưa có trên bảng xếp hạng".
 */
const soOnline = computed(() => Math.max(soNguoiOnline.value, dsOnline.value.length));
const soOnlineNgoai = computed(() => Math.max(0, soOnline.value - dsOnline.value.length));
// Hết người online (họ thoát app) thì bỏ lọc — không để bảng trống mà nút lọc đã biến mất
watch(soOnline, (n) => { if (!n) chiOnline.value = false; });

/*
 * TẢI THÊM KHI CUỘN (23.11.2026, chủ dự án: "bảng xếp hạng có thể lazyload để load thêm những người đang ẩn"). Giữa top
 * và 3 người chót là một vùng xương xám; IntersectionObserver thấy nó là xin 20 dòng kế (`trangBxh`), nối dần tới khi
 * giáp 3 người chót thì vùng đó biến mất. KHÔNG có nút bấm. Đổi tab / tuần / tải lại là xoá các trang đã nối.
 */
const them = ref<DongHang[]>([]);
const hetThem = ref(false);
let dangThem = false;
/** Phần dưới top của từng bảng (`loai|tuan`) trong phiên — đổi tab qua lại hiện ngay, không tải lại từ đầu. */
const boNho = new Map<string, DongHang[]>();
const dongGiua = computed(() => [
  ...(bang.value?.top ?? []).map((d, i) => ({ d, hang: i + 1 })),
  ...them.value.map((d) => ({ d, hang: d.hang }))
]);
const hangCuoiDaCo = computed(() => (bang.value?.top.length ?? 0) + them.value.length);
/** Còn khoảng trống giữa dòng cuối đã có và 3 người chót. */
const conKhoang = computed(() => { const c = bang.value?.cuoi?.[0]; return !!c && c.hang > hangCuoiDaCo.value + 1; });
const conGiua = computed(() => conKhoang.value && !hetThem.value);
/** Mỗi lần xin 100 dòng (12.12.2026, chủ dự án: "kéo đến 50 là load thêm 100 nữa") — máy chủ cũ chỉ trả 20, vẫn nối được. */
const TRANG = 100;
/**
 * Nối trang kế. `lamMoi`: xin lại từ ngay dưới top (số mới) và THAY phần đầu đã có — phần cũ sâu hơn trang mới vẫn giữ để người đang
 * cuộn sâu không bị giật về.
 */
async function taiThem(lamMoi = false): Promise<void> {
  if (dangThem || !bang.value || (!lamMoi && !conGiua.value)) return;
  dangThem = true;
  const l = loai.value, w = tuanXem.value, so = luot, mocCuoi = bang.value.cuoi?.[0]?.hang ?? Infinity;
  const soTop = bang.value.top.length;
  const tu = lamMoi ? soTop : hangCuoiDaCo.value;
  try {
    const r = await trangBxh(l, w, tu, TRANG);
    if (so !== luot) return;
    const moi = r.ds.filter((d) => d.hang > tu && d.hang < mocCuoi);
    if (lamMoi) {
      const den = moi.length ? moi[moi.length - 1]!.hang : tu;
      // Máy chủ báo HẾT → phần cũ sâu hơn là rác (bảng tuần mới ít người hơn tuần cũ) — chỉ giữ số mới (14.12.2026)
      them.value = r.het ? moi : [...moi, ...them.value.filter((d) => d.hang > den)];
      if (r.het) hetThem.value = true;
    } else {
      them.value = [...them.value, ...moi];
      if (r.het || !moi.length) hetThem.value = true;
    }
    boNho.set(`${l}|${w ?? ''}`, them.value);
    if (!w) luuThemLanTruoc(l, undefined, them.value, bang.value?.tuan?.het);
  } catch { if (!lamMoi) hetThem.value = true; } finally {
    dangThem = false;
    // Trang vừa nối chưa đẩy điểm mốc ra xa → xin tiếp
    await nextTick();
    if (so === luot && mocEl.value && conGiua.value) quanSat();
  }
}
/** Mở bảng: xin ngay 100 dòng dưới top (thay bản lưu cũ bằng số mới). */
async function napSan(so: number): Promise<void> {
  for (let i = 0; i < 20 && dangThem && so === luot; i++) await new Promise((r) => setTimeout(r, 100));
  if (so === luot) await taiThem(true);
}
/** Nạp sẵn BẢNG KIA (tuần ↔ mọi lúc, chủ dự án: "fix cả xếp hạng tuần và mọi lúc") để bấm sang tab là có đủ, không chờ. */
const daNapKia = new Set<string>();
async function napBangKia(l: LoaiBxh, w: string | undefined): Promise<void> {
  if (w) return;
  const kia: LoaiBxh = l === 'tuan' ? 'tat' : 'tuan';
  if (daNapKia.has(kia)) return;
  daNapKia.add(kia);
  try {
    const b = await bangXepHang(kia);   // tự lưu làm "bảng lần trước" của tab kia
    const r = await trangBxh(kia, undefined, b.top.length, TRANG);
    const moc = b.cuoi?.[0]?.hang ?? Infinity;
    const ds = r.ds.filter((d) => d.hang > b.top.length && d.hang < moc);
    boNho.set(`${kia}|`, ds);
    luuThemLanTruoc(kia, undefined, ds, b.tuan?.het);
  } catch { daNapKia.delete(kia); }
}
const mocEl = ref<HTMLElement | null>(null);
let io: IntersectionObserver | null = null;
function quanSat(): void {
  io?.disconnect(); io = null;
  if (!mocEl.value || typeof IntersectionObserver === 'undefined') return;
  io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) void taiThem(); }, { root: vungCuon.value, rootMargin: '2600px 0px' }  /* ≈ 50 dòng trước khi hết: kéo tới đó là xin 100 dòng kế */);
  io.observe(mocEl.value);
}
watch(mocEl, quanSat, { flush: 'post' });
onBeforeUnmount(() => io?.disconnect());
const toi = computed(() => bang.value?.toi ?? null);
/** Ngoài top + 3 người chót đang hiện → ghim dòng mình ở đáy (chủ dự án: "luôn phải hiện vị trí người chơi hiện tại"). */
const ghim = computed(() => !!toi.value && !(bang.value?.top ?? []).some((d) => d.toi) && !(bang.value?.cuoi ?? []).some((d) => d.toi)
  && !them.value.some((d) => d.toi));   // đã tải tới đúng dòng mình thì thôi ghim (không hiện hai lần)

/** Mở sẵn ô đặt tên khi khách chưa có tên và đã có dòng trên bảng. */
const moTen = computed(() => laKhach.value && !khachAn.value && !!toi.value && !tenMay.value);

async function luuTen(): Promise<void> {
  const tt = tenNhap.value.trim();
  if (!tt) return;
  dangLuu.value = true;
  try { await datTenKhach(tt); tenMay.value = tt; await tai(); } finally { dangLuu.value = false; }
}
</script>

<template>
  <div class="overlay" role="dialog" aria-modal="true" :aria-label="t('tk.xepHang')" @keydown.esc="emit('close')">
    <div ref="gocEl" class="panel">
      <header class="head">
        <h2>{{ t('tk.xepHang') }}</h2>
        <!-- LỌC NGƯỜI ONLINE — chip gọn trên hàng tiêu đề (23.11.2026, chủ dự án: "giao diện này rối quá… đơn giản hơn"):
             chấm xanh + SỐ người online, bấm để chỉ xem họ. Trước là một nút dài nằm giữa bảng và dòng của mình. -->
        <button v-if="bang && !tuanTrong" class="loc thach th-nho" :class="{ bat: chiOnline, vang: !soOnline }" type="button"
          :aria-pressed="chiOnline" :disabled="!soOnline" :aria-label="soOnline ? t('bxh.dangOnline', { n: soOnline }) : t('bxh.khongAiOnline')"
          @click="sfx.select(); chiOnline = !chiOnline">
          <i aria-hidden="true" />{{ soOnline }}<Check v-if="chiOnline" :size="14" :stroke-width="3" aria-hidden="true" /><ListFilter v-else :size="14" :stroke-width="2.6" aria-hidden="true" />
        </button>
        <!-- PHÍM TẮT THÁCH ĐẤU (11.12.2026, chủ dự án: "trên bảng xếp hạng cũng cho thêm phím tắt thách đấu"): sang tab Thách đấu màn Online -->
        <button v-if="thachMo" class="mo-thach thach th-nho th-tim" :class="{ 'co-dau-debug': DAU_THACH }" type="button" :aria-label="t('thd.ten')" @click="sfx.select(); emit('mo-thach')">
          <Swords :size="15" :stroke-width="2.6" aria-hidden="true" /><span class="sr-only">{{ t('thd.ten') }}</span><DauDebug v-if="DAU_THACH" />
        </button>
        <button ref="closeBtn" class="btn" :aria-label="t('dhd.dong')" type="button" @click="emit('close')">
          <X :size="20" />
        </button>
      </header>

      <!-- GỌN (19.11.2026, mockup duyệt https://claude.ai/artifact/4SQdKfUtpcCdbsGvRZK7sH — chủ dự án: "nhiều chữ giải
           thích quá"): bỏ thẻ vàng "Hạng của bạn trong N người…", bỏ cột "x/y thắng" (còn ở nhãn ẩn), bỏ dòng dưới mình,
           bỏ câu mời đăng nhập + câu dặn tên. Dòng mình tô vàng là đủ biết mình ở đâu. -->
      <div class="tabs" role="tablist">
        <button class="tab thach th-nho th-chon" role="tab" type="button" :aria-selected="loai === 'tuan'" @click="doiLoai('tuan')">{{ t('bxh.tabTuan') }}</button>
        <button class="tab thach th-nho th-chon" role="tab" type="button" :aria-selected="loai === 'tat'" @click="doiLoai('tat')">{{ t('bxh.tabMoiLuc') }}</button>
      </div>
      <label class="o-tim" :class="{ dang: !!tim }"><Search :size="14" aria-hidden="true" /><input :value="tim" type="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" :placeholder="t('bxh.timTen')" :aria-label="t('bxh.timTen')" @input="tim = ($event.target as HTMLInputElement).value"><button v-if="tim" class="xoa-tim thach th-nho" type="button" :aria-label="t('dhd.dong')" @click="tim = ''"><X :size="11" :stroke-width="3" /></button></label>
      <!-- Luôn giữ chỗ khi ở tab Tuần (chưa có dữ liệu thì ghi "Tuần này") — hàng hiện muộn là nội dung giật xuống -->
      <div v-if="loai === 'tuan' && !dangTimBang" class="tuan">
        <button class="thach th-nho" type="button" :aria-label="t('bxh.tuanTruoc')" :disabled="!tuan?.coTruoc" @click="doiTuan(-1)">‹</button>
        <!-- MỘT DÒNG (20.11.2026, chủ dự án: "viết cùng 1 dòng cho đỡ tốn diện tích"): "Tuần này · còn 2 ngày" -->
        <div class="giua"><b>{{ tenTuan || t('bxh.tuanNay') }}</b><small v-if="phuTuan" :class="{ dem: !tuan || tuan.nay }"> · {{ phuTuan }}</small></div>
        <button class="thach th-nho" type="button" :aria-label="t('bxh.tuanSau')" :disabled="!tuan || (tuan.nay && !tuanXem)" @click="doiTuan(1)">›</button>
      </div>

      <!-- 12.12.2026 (mockup duyệt https://claude.ai/artifact/7XoY6afXYAACe47fumTscC): BỎ BỤC — hạng 1/2/3 vào chung bảng, có huy chương -->
      <div v-if="dangTimBang" class="body tim-body">
        <p v-if="timDang" class="trong tim-tai" role="status"><LoaderCircle :size="18" :stroke-width="2.6" class="quay-tim" aria-hidden="true" />{{ t('thd.dangTim') }}</p>
        <p v-else-if="timLoi" class="trong">{{ t('thd.loiMang') }}</p>
        <p v-else-if="timKq && !timKq.length" class="trong">{{ t('thd.khongThay', { q: tim.trim() }) }}</p>
        <template v-else-if="timKq">
          <p class="tim-dem">{{ t('bxh.timDem', { n: timKq.length, bang: tenBangTim }) }}</p>
          <ol class="bxh">
            <li v-for="(x, i) in timKq" :key="`t${i}-${x.tk ?? x.name}`" :class="{ toi: x.toi, 'bam-duoc': thachMo }" @pointerdown="nhan($event, x, x.hang ?? undefined)" @pointermove="keoNhan" @pointercancel="huyNhan" @pointerup="huyNhan" @pointerleave="huyNhan" @click="bamDong(x, x.hang ?? undefined)">
              <span class="hang">{{ x.hang == null ? '—' : num(x.hang) }}</span>
              <span class="mat" :class="{ 'vong-mau': !!x.mau }" :style="x.mau ? { '--m': x.mau } : undefined"><MatBot :mat="x.mat ?? '🙂'" /><DauPremium :loai="x.hh" /><i v-if="x.ol && !x.toi" class="dot" :class="{ ban: x.ol.ban }" /></span>
              <span class="ten"><span class="ten-h"><span class="tt"><template v-for="(p, j) in catKhop(ten(x))" :key="j"><mark v-if="p.k" class="khop">{{ p.s }}</mark><template v-else>{{ p.s }}</template></template></span><CoNuoc :qg="x.qg" /><i v-if="x.toi" class="nhan-ban">{{ t('bxh.ban') }}</i></span><span v-if="x.sao || x.dh" class="dong-phu"><span v-if="x.sao" class="sao-d"><Star :size="10" :stroke-width="2.4" aria-hidden="true" />{{ num(x.sao) }}<span class="sr-only">{{ t('tnc.saoCd', { n: x.sao, t: SAO_CD_TOI_DA }) }}</span></span><span v-if="x.dh" class="dh-d"><i class="la-mini" aria-hidden="true"><i /></i>{{ num(x.dh) }}<span class="sr-only">{{ t('tnc.soDh', { n: x.dh }) }}</span></span></span></span>
              <span class="so">{{ x.hang == null ? '' : num(x.totalScore) }}</span>
            </li>
          </ol>
        </template>
      </div>
      <div v-show="!dangTimBang" ref="vungCuon" class="body" @scroll.passive="henNap">
        <div v-if="bang && tuanTrong" class="trong">
          <span class="to" aria-hidden="true"><Flag :size="40" :stroke-width="2.2" /></span>
          <b>{{ t('bxh.tuanMoi') }}</b>
          <p>{{ t('bxh.tuanMoiMo') }}</p>
          <button class="choi thach th-vang" type="button" @click="emit('close')">{{ t('bxh.choiNgay') }}</button>
        </div>
        <!-- Đang lọc: chỉ người online, hạng thật, nút Thách như mọi dòng -->
        <ol v-else-if="bang && chiOnline" class="bxh" :class="{ mo: dangTai }" :aria-busy="dangTai">
          <li v-for="x in dsOnline" :key="`o${x.hang}`" :class="[{ toi: x.d.toi, 'bam-duoc': thachMo }, x.hang <= 3 ? `top t${x.hang}` : '']" @pointerdown="nhan($event, x.d, x.hang)" @pointermove="keoNhan" @pointercancel="huyNhan" @pointerup="huyNhan" @pointerleave="huyNhan" @click="bamDong(x.d, x.hang)">
            <span v-if="x.hang <= 3" class="hang huy"><i aria-hidden="true" /><b>{{ x.hang }}</b></span>
            <span v-else class="hang">{{ num(x.hang) }}</span>
            <span class="mat" :class="{ 'vong-mau': !!x.d.mau }" :style="x.d.mau ? { '--m': x.d.mau } : undefined"><MatBot :mat="x.d.mat ?? '🙂'" /><DauPremium :loai="x.d.hh" /><i v-if="!x.d.toi" class="dot" :class="{ ban: x.d.ol?.ban }" /></span>
            <span class="ten"><span class="ten-h"><span class="tt">{{ ten(x.d) }}</span><CoNuoc :qg="x.d.qg" /><i v-if="x.d.toi" class="nhan-ban">{{ t('bxh.ban') }}</i><small v-else-if="x.d.ol?.ban" class="dang-choi">{{ t('bxh.dangChoi') }}</small><small v-else-if="x.d.ol?.km" class="khong-moi">{{ t('bxh.khongNhanMoi') }}</small></span><span v-if="x.d.sao || x.d.dh" class="dong-phu"><span v-if="x.d.sao" class="sao-d"><Star :size="10" :stroke-width="2.4" aria-hidden="true" />{{ num(x.d.sao) }}<span class="sr-only">{{ t('tnc.saoCd', { n: x.d.sao, t: SAO_CD_TOI_DA }) }}</span></span><span v-if="x.d.dh" class="dh-d"><i class="la-mini" aria-hidden="true"><i /></i>{{ num(x.d.dh) }}<span class="sr-only">{{ t('tnc.soDh', { n: x.d.dh }) }}</span></span></span></span>
            <template v-if="thachNho(x.d)">
              <VachCho v-if="choThach(x.d)" nho :het="choThach(x.d)" :tong="CACH_MOI_LAI_MS" @xong="nhip++" />
              <button v-else class="td thach th-nho th-tim" type="button" :aria-label="t('bxh.thachAria', { ten: ten(x.d) })" @click="thach(x.d)"><Swords :size="13" :stroke-width="2.6" aria-hidden="true" />{{ t('bxh.thach') }}</button>
            </template>
            <span class="so">{{ num(x.d.totalScore) }}</span>
          </li>
          <li v-if="soOnlineNgoai > 0" class="ngoai-bang">{{ t('bxh.ngoaiBang', { n: soOnlineNgoai }) }}</li>
        </ol>
        <template v-else-if="bang">
          <ol class="bxh" :class="{ mo: dangTai }" :aria-busy="dangTai">
            <li v-for="{ d, hang } in dongGiua" :key="hang" :class="[{ toi: d.toi, 'bam-duoc': thachMo }, hang <= 3 ? `top t${hang}` : '']" :data-k="khoa(d)" @pointerdown="nhan($event, d, hang)" @pointermove="keoNhan" @pointercancel="huyNhan" @pointerup="huyNhan" @pointerleave="huyNhan" @click="bamDong(d, hang)">
              <span v-if="hang <= 3" class="hang huy"><i aria-hidden="true" /><b>{{ hang }}</b></span>
              <span v-else class="hang">{{ num(hang) }}</span>
              <span class="mat" :class="{ 'vong-mau': !!d.mau }" :style="d.mau ? { '--m': d.mau } : undefined"><MatBot :mat="d.mat ?? '🙂'" /><DauPremium :loai="d.hh" /><i v-if="d.ol && !d.toi" class="dot" :class="{ ban: d.ol.ban }" /></span>
              <span class="ten"><span class="ten-h"><span class="tt">{{ ten(d) }}</span><CoNuoc :qg="d.qg" /><i v-if="d.toi" class="nhan-ban">{{ t('bxh.ban') }}</i><small v-if="d.ol?.ban && !d.toi" class="dang-choi">{{ t('bxh.dangChoi') }}</small><small v-else-if="d.ol?.km && !d.toi" class="khong-moi">{{ t('bxh.khongNhanMoi') }}</small><span v-else-if="d.ol && !d.toi" class="sr-only">{{ t('bxh.online') }}</span></span><span v-if="d.sao || d.dh" class="dong-phu"><span v-if="d.sao" class="sao-d"><Star :size="10" :stroke-width="2.4" aria-hidden="true" />{{ num(d.sao) }}<span class="sr-only">{{ t('tnc.saoCd', { n: d.sao, t: SAO_CD_TOI_DA }) }}</span></span><span v-if="d.dh" class="dh-d"><i class="la-mini" aria-hidden="true"><i /></i>{{ num(d.dh) }}<span class="sr-only">{{ t('tnc.soDh', { n: d.dh }) }}</span></span></span></span>
              <span v-if="d.matches >= d.wins && d.matches" class="sr-only">{{ t('tk.thangTren', { thang: d.wins, van: d.matches }) }}</span>
              <template v-if="thachNho(d)">
                <VachCho v-if="choThach(d)" nho :het="choThach(d)" :tong="CACH_MOI_LAI_MS" @xong="nhip++" />
                <button v-else class="td thach th-nho th-tim" type="button" :aria-label="t('bxh.thachAria', { ten: ten(d) })" @click="thach(d)"><Swords :size="13" :stroke-width="2.6" aria-hidden="true" />{{ t('bxh.thach') }}</button>
              </template>
              <span class="so">{{ num(d.totalScore) }}</span>
            </li>
            <!-- 3 NGƯỜI CHÓT kèm số thứ tự (20.11.2026, chủ dự án: "cho người khác hiểu bao nhiêu người là đủ") -->
            <template v-if="bang.cuoi?.length">
              <!-- Vùng TỰ TẢI THÊM: xương xám như lúc mở bảng lần đầu; cuộn tới là nối 20 dòng kế, giáp 3 người chót thì biến mất -->
              <li v-if="conGiua" ref="mocEl" class="cho-them xuong" aria-hidden="true">
                <div v-for="i in 3" :key="i" class="xd"><i class="o mat-o" /><i class="o ten-o" :style="{ width: `${40 + (i * 19) % 30}%` }" /><i class="o so-o" /></div>
              </li>
              <li v-else-if="conKhoang" class="cham" aria-hidden="true">···</li>
              <li v-for="d in bang.cuoi" :key="`c${d.hang}`" :class="{ toi: d.toi, 'bam-duoc': thachMo }" @pointerdown="nhan($event, d, d.hang)" @pointermove="keoNhan" @pointercancel="huyNhan" @pointerup="huyNhan" @pointerleave="huyNhan" @click="bamDong(d, d.hang)">
                <span class="hang">{{ num(d.hang) }}</span>
                <span class="mat" :class="{ 'vong-mau': !!d.mau }" :style="d.mau ? { '--m': d.mau } : undefined"><MatBot :mat="d.mat ?? '🙂'" /><DauPremium :loai="d.hh" /><i v-if="d.ol && !d.toi" class="dot" :class="{ ban: d.ol.ban }" /></span>
                <span class="ten"><span class="ten-h"><span class="tt">{{ ten(d) }}</span><CoNuoc :qg="d.qg" /><i v-if="d.toi" class="nhan-ban">{{ t('bxh.ban') }}</i><small v-if="d.ol?.ban && !d.toi" class="dang-choi">{{ t('bxh.dangChoi') }}</small><small v-else-if="d.ol?.km && !d.toi" class="khong-moi">{{ t('bxh.khongNhanMoi') }}</small></span><span v-if="d.sao || d.dh" class="dong-phu"><span v-if="d.sao" class="sao-d"><Star :size="10" :stroke-width="2.4" aria-hidden="true" />{{ num(d.sao) }}<span class="sr-only">{{ t('tnc.saoCd', { n: d.sao, t: SAO_CD_TOI_DA }) }}</span></span><span v-if="d.dh" class="dh-d"><i class="la-mini" aria-hidden="true"><i /></i>{{ num(d.dh) }}<span class="sr-only">{{ t('tnc.soDh', { n: d.dh }) }}</span></span></span></span>
                <template v-if="thachNho(d)">
                  <VachCho v-if="choThach(d)" nho :het="choThach(d)" :tong="CACH_MOI_LAI_MS" @xong="nhip++" />
                  <button v-else class="td thach th-nho th-tim" type="button" :aria-label="t('bxh.thachAria', { ten: ten(d) })" @click="thach(d)"><Swords :size="13" :stroke-width="2.6" aria-hidden="true" />{{ t('bxh.thach') }}</button>
                </template>
                <span class="so">{{ num(d.totalScore) }}</span>
              </li>
            </template>
          </ol>
          <p v-if="!bang.top.length" class="muted">{{ t('tk.chuaAiMoi') }}</p>
        </template>
        <p v-else-if="loi" class="loi">{{ t('tk.loiBxh') }} <button class="btn-link" type="button" @click="tai">{{ t('bxh.thuLai') }}</button></p>
        <!-- Lần đầu (chưa có bảng cũ): dòng xám đúng dáng bảng thay chữ "Đang tải…" — khung không giật cao -->
        <ol v-else class="bxh xuong" :aria-label="t('tk.dangTai')" aria-busy="true">
          <li v-for="i in 6" :key="i"><span class="hang">{{ i }}</span><i class="o mat-o" /><i class="o ten-o" :style="{ width: `${42 + (i * 17) % 30}%` }" /><i class="o so-o" /></li>
        </ol>
      </div>

      <div v-if="toi && ghim && !tuanTrong && !chiOnline" class="ghim" :class="{ mo: dangTai }">
        <div class="toi-dong"><span class="hang">{{ toi.hang ? num(toi.hang) : '–' }}</span><span class="mat" :class="{ 'vong-mau': !!toi.mau }" :style="toi.mau ? { '--m': toi.mau } : undefined"><MatBot :mat="toi.mat ?? '🙂'" /><DauPremium :loai="toi.hh" /></span><span class="ten"><span class="ten-h"><span class="tt">{{ ten(toi) }}</span><CoNuoc :qg="toi.qg" /><i class="nhan-ban">{{ t('bxh.ban') }}</i></span><span v-if="toi.sao || toi.dh" class="dong-phu"><span v-if="toi.sao" class="sao-d"><Star :size="10" :stroke-width="2.4" aria-hidden="true" />{{ num(toi.sao) }}<span class="sr-only">{{ t('tnc.saoCd', { n: toi.sao, t: SAO_CD_TOI_DA }) }}</span></span><span v-if="toi.dh" class="dh-d"><i class="la-mini" aria-hidden="true"><i /></i>{{ num(toi.dh) }}<span class="sr-only">{{ t('tnc.soDh', { n: toi.dh }) }}</span></span></span></span><span class="so">{{ num(toi.totalScore) }}</span></div>
      </div>

      <!-- Khách: tên trên bảng -->
      <form v-if="moTen" class="dat-ten" @submit.prevent="luuTen">
        <div class="hang-nhap">
          <input id="ten-bxh" v-model="tenNhap" :placeholder="t('bxh.tenTren')" :aria-label="t('bxh.tenTren')" maxlength="16" autocomplete="nickname" enterkeyhint="done">
          <button class="luu thach th-xanh" type="submit" :disabled="dangLuu || !tenNhap.trim()">{{ t('bxh.luu') }}</button>
        </div>
      </form>

      <!-- CHÂN BẢNG KHÔNG CÒN NÚT (25.11.2026, chủ dự án: "bỏ các nút chức năng này đi… cho đỡ rối"): đăng nhập + đổi tên
           đã có ở Hồ sơ, ẩn/hiện mình chuyển sang công tắc trong Cài đặt (TopBar). Đang ẩn thì chỉ còn một dòng báo. -->
      <p v-if="laKhach && khachAn" class="khach">{{ t('bxh.daAn') }}</p>
    </div>
    <TheNguoiHop :kho="khoThe" :ten="ten" :xu="props.xu ?? 0" :moi-duoc="thachDuoc" :da-moi="daMoiThe" @thach="thachThe" @moi="moiThe" />
  </div>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 20;
  display: flex; align-items: center; justify-content: center; padding: 12px;
  background: rgba(12, 14, 28, .45);
  backdrop-filter: blur(4px);
  padding-top: calc(12px + env(safe-area-inset-top, 0px));
  padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
}
.panel {
  /* CAO CỐ ĐỊNH (20.11.2026, chủ dự án: "bấm tuần / mọi lúc độ cao bị thay đổi, nhảy nhảy") — đổi tab/tuần chỉ đổi nội dung cuộn bên trong */
  width: 100%; max-width: var(--col-w); height: 100%; max-height: 780px;
  display: flex; flex-direction: column; min-height: 0;
  padding: 16px; border-radius: 16px;
  background: var(--panel-solid); border: 1px solid var(--line);
  box-shadow: 0 20px 60px rgba(0, 0, 0, .35);
}
.head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.head h2 { flex: 1; margin: 0; font-size: var(--text-xl); }
.mo-thach { flex: none; width: 40px; height: 40px; min-height: 40px; padding: 0; display: grid; place-items: center; border-radius: 12px; position: relative; }
.body { flex: 1; min-height: 0; overflow-x: hidden; overflow-y: auto; touch-action: pan-y; -webkit-overflow-scrolling: touch; padding: 2px 4px 6px; margin: 0 -4px; }
.muted { color: var(--muted); font-size: var(--text-sm); margin: 6px 0 0; }
.loi { color: var(--bad); font-size: var(--text-sm); margin: 8px 0 0; }

/* minmax(0, 1fr): thiếu thì một tên dài (Nhật 16 chữ) đẩy rộng cả bảng, mất cột xu (16.12.2026) */
.bxh { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
.bxh li, .toi-dong {
  display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 10px;
  background: color-mix(in srgb, var(--fg) 5%, transparent);
}
/* DÒNG CỦA MÌNH theo biến — màn tối có bộ màu riêng (21.11.2026, chủ dự án: "tên của mình cũng sáng quá";
   mockup duyệt https://claude.ai/artifact/GGvThzwyg8EtsVTE6p7YpU mục 2): vàng nâu sẫm, viền mảnh, tên màu kem */
.panel { --toi-nen: #ffe7b3; --toi-vien: #f0c64a; --toi-day: 2px; --toi-chu: #3d2f08; --toi-phu: #5b4510; --toi-so: #8a5a00; --ban-nen: #c2621a; --ban-chu: #fff; }
:global([data-theme='dark'] .panel) { --toi-nen: #2e2817; --toi-vien: #8f7124; --toi-day: 1.5px; --toi-chu: #f0dfae; --toi-phu: #c9b27a; --toi-so: #ffcf4d; --ban-nen: #6b5214; --ban-chu: #ffe39a; }
/* Huy chương hạng 1/2/3 (mockup 7XoY6afXYAACe47fumTscC) */
.bxh li.top { min-height: 40px; }
/* Lún khi chạm (15.12.2026) — transition ngắn, chỉ transform + lớp sáng; nhả tay là mở thẻ */
.bxh li.bam-duoc { transition: transform .12s ease-out; }
.bxh li.dang-nhan { transform: scale(.97); background-image: linear-gradient(color-mix(in srgb, var(--fg) 9%, transparent), color-mix(in srgb, var(--fg) 9%, transparent)); transition-duration: .06s; }
@media (prefers-reduced-motion: reduce) { .bxh li.dang-nhan { transform: none; } }
/* 15.12.2026 (chủ dự án: "lớp phủ màu cho top3 làm họ hơi mờ đi", mockup A duyệt https://claude.ai/artifact/UxuRuzsZN8C5VNEjDTwgXj):
   bỏ nền vàng/bạc/đồng pha trong suốt (trên nền tối thành lớp xám đục) — nền như mọi dòng, chỉ viền màu huy chương đặc */
/* 15.12.2026 (chiều): bỏ luôn viền màu — chủ dự án: "có huy chương là đủ rồi". Top 3 nền như mọi dòng. */
.bxh .hang.huy { position: relative; flex: none; width: 24px; height: 28px; display: grid; place-items: end center; }
.bxh .hang.huy i { position: absolute; top: 0; inset-inline: 0; width: 13px; height: 10px; margin-inline: auto; background: linear-gradient(90deg, #ef4b5f 0 50%, #3b82f6 50%); clip-path: polygon(0 0, 100% 0, 75% 100%, 25% 100%); }
.bxh .hang.huy b { position: relative; width: 21px; height: 21px; border-radius: 50%; display: grid; place-items: center; font: 900 12px var(--font-display); color: var(--c); background: radial-gradient(circle at 35% 30%, rgba(255, 255, 255, .55), transparent 45%), var(--a); box-shadow: 0 2px 0 var(--b), inset 0 0 0 1.5px var(--b); }
.bxh li.t1 .hang.huy { --a: #ffd54a; --b: #c98f0a; --c: #7a5200; }
.bxh li.t2 .hang.huy { --a: #e3e8f2; --b: #9aa5bd; --c: #4a5470; }
.bxh li.t3 .hang.huy { --a: #f0b07a; --b: #b5682a; --c: #5a2e08; }
.bxh li.top .mat { font-size: 20px; }
.bxh li.top .so { font-size: 15.5px; }
.bxh li.toi, .toi-dong { background: var(--toi-nen); color: var(--toi-chu); box-shadow: inset 0 0 0 var(--toi-day) var(--toi-vien); }
.bxh li.toi small { color: var(--toi-phu); }
.hang { min-width: 30px; flex: none; text-align: center; font-weight: 800; color: var(--muted); font-variant-numeric: tabular-nums; }
.bxh li.toi .hang, .toi-dong .hang { color: var(--toi-phu); }
.mat { font-size: 19px; line-height: 1; flex: 0 0 auto; }
.ten { flex: 1; min-width: 0; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bxh small { color: var(--muted); font-size: 12px; white-space: nowrap; }
/* Số điểm: Baloo 2 + chữ số đều bề ngang, cột cố định canh phải — 980 và 12.450 thẳng mép */
.so { font-family: var(--font-display); font-weight: 800; font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; text-align: end; white-space: nowrap; color: var(--diem); }
/* ĐIỂM VÀNG, TÊN MÀU CHỮ (20.11.2026, chủ dự án: "màu điểm và màu tên khác nhau") — bỏ viên xu từng dòng cho gọn */
.panel { --diem: #b97800; --ol: #22a55a; --ol-ban: #e08a12; }
:global([data-theme='dark'] .panel) { --ol: #3ccf75; --ol-ban: #f2a23a; }
/*
 * CHỮ GỌN (21.11.2026, mockup duyệt https://claude.ai/artifact/9DrmCWLCmnfSRy3JYnNiiG mục 1 — chủ dự án: "chữ bé hơn,
 * giống chữ trên top 3"): tên 12,5px đậm như tên trên bục, điểm 14px, dòng 34px — một màn thấy thêm ~3 người.
 */
.bxh li, .toi-dong { gap: 7px; padding: 4px 6px; min-height: 34px; box-sizing: border-box; border-radius: 9px; }
.bxh .hang, .toi-dong .hang { min-width: 22px; font-size: 12px; }
.bxh .mat, .toi-dong .mat { font-size: 17px; }
.bxh .ten, .toi-dong .ten { font-size: 12.5px; font-weight: 800; }
.ten { display: flex; flex-direction: column; justify-content: center; }
/* TỔNG SAO CHIẾN DỊCH dưới tên (15.12.2026, mockup D duyệt https://claude.ai/artifact/UxuRuzsZN8C5VNEjDTwgXj) */
.ten-h { display: flex; align-items: center; min-width: 0; }
.dong-phu { display: flex; align-items: center; gap: 9px; margin-top: 1px; }
/* Số danh hiệu (15.12.2026): lá bài mini XANH có sao vàng — đúng lá của ô danh hiệu trên thanh trên (chủ dự án: "để thống nhất lá bài") */
.dh-d { display: inline-flex; align-items: center; gap: 3px; font: 800 10.5px/1.1 var(--font-display); color: var(--muted); font-variant-numeric: tabular-nums; }
.la-mini { position: relative; flex: none; width: 8px; height: 11px; border-radius: 2px; background: linear-gradient(#3d63c9, #1a3172); border: 1px solid #fdfdfb; box-shadow: 0 1px 0 rgba(0, 0, 0, .28); overflow: hidden; }
.la-mini i { position: absolute; inset: 1.5px .5px; background: url('/img/sao-3d.svg') center / contain no-repeat; }
.bxh li.toi .dh-d, .toi-dong .dh-d { color: var(--toi-phu); }
.sao-d { display: inline-flex; align-items: center; gap: 2px; font: 800 10.5px/1.1 var(--font-display); color: var(--sao-d, #b07800); font-variant-numeric: tabular-nums; }
.sao-d svg { fill: #ffc83d; color: #d99a00; flex: none; }
:global([data-theme='dark']) .sao-d { --sao-d: #ffd54a; }
.bxh li.toi .sao-d, .toi-dong .sao-d { color: var(--toi-so); }
.ten .tt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ten .nhan-ban, .ten .dang-choi { flex: none; }
/* "Đang chơi" ngay BÊN PHẢI tên (chủ dự án duyệt mockup) — tên dài thì tên bị cắt, chữ này giữ nguyên */
.ten .dang-choi { margin-inline-start: 6px; font-size: 10.5px; font-weight: 700; color: var(--ol-ban); white-space: nowrap; }
/* Tắt "Nhận lời mời" (29.11.2026): vẫn hiện online nhưng không nút Thách. Chữ xám, nhường tên (co trước tên 100 lần) — chật thì cắt "…" */
.ten .khong-moi { margin-inline-start: 6px; flex: 0 100 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: 10.5px; font-weight: 700; color: var(--muted); white-space: nowrap; }
/* Dòng cuối khi lọc online: người đang online mà chưa có dòng trên bảng */
.bxh li.ngoai-bang { display: block; text-align: center; font-size: 13px; font-weight: 700; color: var(--muted); background: none; box-shadow: none; padding: 8px 6px; }
/* Chấm online NHỎ (6px — chủ dự án: "biểu tượng online nên nhỏ hơn") ở góc dưới phải mặt thú */
.mat { position: relative; }
.dot { position: absolute; right: -1px; bottom: 1px; width: 6px; height: 6px; border-radius: 50%; background: var(--ol); box-shadow: 0 0 0 1.5px var(--panel-solid); }
.dot.ban { background: var(--ol-ban); }
/* DEBUG: dòng bấm được (mở thẻ người chơi) */
.bam-duoc { cursor: pointer; -webkit-tap-highlight-color: transparent; }
/* Nhấn là thấy ngay (12.12.2026): dòng lún nhẹ trong lúc chạm */
.bxh li.bam-duoc { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.bxh li.bam-duoc:active { transform: scale(.985); filter: brightness(.96); }
/* Nút Thách: viên thạch tím nhỏ (cùng màu lời mời) */
.td { flex: none; display: inline-flex; align-items: center; gap: 4px; min-height: 26px; height: 26px; padding: 0 9px 0 7px; border-radius: 999px; font: 800 11.5px var(--font-body); white-space: nowrap; position: relative; }
.td::after { content: ''; position: absolute; inset: -6px -2px; }
/* Nút lọc người online: thạch nhỏ, canh trái; bật thì nền xanh (qua biến thạch — ghi background thẳng bị luật thạch đè) */
.loc { flex: none; display: inline-flex; align-items: center; gap: 6px; margin: 0; min-height: 36px; padding: 0 11px 2px; border-radius: 999px; font: 800 12.5px var(--font-body); color: var(--fg); }
.loc.bat { --b1: #5fd27f; --b2: #2f9e57; --b3: #227a41; --bc: #fff; color: #fff; }
.loc.bat i { background: #fff; }
.loc.vang { color: var(--muted); } .loc.vang i { background: var(--muted); opacity: .6; }
.loc:disabled { opacity: 1; cursor: default; }
.bxh li.cho-them { display: grid; gap: 6px; background: none; padding: 0; box-shadow: none; }
.cho-them .xd { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 0 10px 0 34px; box-sizing: border-box; }
.loc i { width: 6px; height: 6px; border-radius: 50%; background: var(--ol); }
/* :global(x) y trong CSS scoped bỏ mất ' y' — gói CẢ selector vào :global (chỉ đặt biến --diem, vô hại với .panel khác) */
:global([data-theme='dark'] .panel) { --diem: #ffcf4d; }
.bxh li.toi .so, .toi-dong .so { color: var(--toi-so); }
.bxh .so, .ghim .so { min-width: 5ch; font-size: 14px; }
.bxh li.toi.nhay { animation: toi-nhay 1.4s ease-out 1; }
@keyframes toi-nhay { 0% { box-shadow: inset 0 0 0 var(--toi-day) var(--toi-vien), 0 0 0 0 rgba(240, 198, 74, .85); } 100% { box-shadow: inset 0 0 0 var(--toi-day) var(--toi-vien), 0 0 0 12px rgba(240, 198, 74, 0); } }
@media (prefers-reduced-motion: reduce) { .bxh li.toi.nhay { animation: none; } }
.ke .so { font-size: 13px; }
.xu {
  display: inline-block; width: 13px; height: 13px; border-radius: 50%; margin-inline-start: 4px; vertical-align: -1px;
  background: radial-gradient(circle at 35% 30%, #ffe58a, #f2b400 60%, #c98a00); box-shadow: inset 0 -1px 0 rgba(0, 0, 0, .2);
}

.nhan-ban {
  font-style: normal; font-size: 11px; font-weight: 800; color: var(--ban-chu); background: var(--ban-nen);
  border-radius: 8px; padding: 1px 6px; margin-inline-start: 6px; vertical-align: 1px;
}

.ghim { margin-top: 8px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; }
.bxh li.cham { background: none; justify-content: center; padding: 0; }

/* Tab Tuần / Mọi lúc + chọn tuần */
.tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; }
.tabs .tab { min-height: 38px; font-weight: 800; font-size: var(--text-sm); }
.tuan { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; }
.tuan button { width: 36px; height: 36px; flex: none; padding: 0; font: 800 20px var(--font-body); }
.tuan button:disabled { opacity: .3; }
/* KHÔNG `filter` (28.11.2026, chủ dự án gửi ảnh: chuyển sang tab "Mọi lúc" còn VỆT ĐEN đúng chỗ hai nút ‹ ›): kẹo tối đặt
   `filter: brightness(.86)` cho mọi `.thach` (keo-thach.css) → nút thành lớp vẽ riêng; iOS WebKit gỡ nút (v-if) mà KHÔNG vẽ lại
   vùng bóng đổ tràn ra ngoài → còn vết. Hai nút này là thạch trơn tối, bỏ filter gần như không đổi màu. */
.tuan button { filter: none !important; }
.tuan .giua { flex: 1; min-width: 0; text-align: center; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tuan .giua b { font: 800 16px var(--font-display); }
.tuan .giua small { font-size: 13px; font-weight: 700; color: var(--muted); }
.tuan .giua small.dem { color: #c2621a; }
.trong { text-align: center; padding: 22px 8px 14px; display: grid; gap: 6px; justify-items: center; }
.o-tim { display: flex; align-items: center; gap: 6px; min-height: 32px; margin-bottom: 6px; padding: 0 6px 0 10px; border-radius: 11px; background: var(--panel-soft); color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--line, rgba(128, 128, 170, .3)); flex: none; }
.o-tim.dang { box-shadow: inset 0 0 0 2px #7a52e0; color: var(--fg); }
.o-tim input { flex: 1; min-width: 0; border: 0; background: none; color: var(--fg); font: inherit; font-size: 13.5px; outline: none; }
.o-tim input::-webkit-search-cancel-button { display: none; }
.o-tim .xoa-tim { flex: none; width: 20px; height: 20px; min-height: 20px; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--fg) 14%, transparent); color: var(--fg); cursor: pointer; }
.tim-dem { margin: 2px 0 8px; text-align: center; color: var(--muted); font-size: 12px; font-weight: 700; }
.tim-tai { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--muted); }
.quay-tim { animation: bxh-quay 1s linear infinite; }
@keyframes bxh-quay { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .quay-tim { animation-duration: 3s; } }
mark.khop { background: color-mix(in srgb, #ffd54a 55%, transparent); color: inherit; border-radius: 4px; padding: 0 1px; }
.trong .to { font-size: 44px; line-height: 1; }
.trong b { font: 800 18px var(--font-display); }
.trong p { margin: 0; color: var(--muted); font-size: var(--text-sm); line-height: 1.45; max-width: 30ch; }
.trong .choi { min-height: 44px; padding: 0 22px; font-weight: 800; margin-top: 6px; }
/* Bảng lần trước đang chờ số mới: HIỆN BÌNH THƯỜNG (23.11.2026, chủ dự án: "cứ hiện bình thường đi" — bản cũ làm mờ 45%);
   số mới về mà thứ hạng đổi thì dòng TRƯỢT về chỗ mới (script `truotDong`). */
.xuong li { min-height: 36px; box-sizing: border-box; }
.xuong .o { display: block; height: 14px; border-radius: 7px; background: color-mix(in srgb, var(--fg) 12%, transparent); animation: nhap 1.1s ease-in-out infinite alternate; }
.xuong .mat-o { width: 22px; height: 22px; border-radius: 50%; flex: none; }
.xuong .so-o { width: 58px; margin-inline-start: auto; flex: none; }
@keyframes nhap { to { opacity: .45; } }
@media (prefers-reduced-motion: reduce) { .xuong .o { animation: none; } }
.cham { text-align: center; color: var(--muted); font-weight: 800; letter-spacing: 4px; line-height: 1; }
.ke { display: flex; align-items: center; gap: 8px; padding: 0 8px; font-size: var(--text-sm); color: var(--muted); }
.ke .ten { font-weight: 600; }

.dat-ten { margin-top: 10px; display: grid; gap: 6px; }
.hang-nhap { display: flex; gap: 8px; }
.hang-nhap input {
  flex: 1; min-width: 0; min-height: 44px; box-sizing: border-box; padding: 0 12px;
  border-radius: 10px; border: 2px solid #e2b13a; font: inherit; font-weight: 700; font-size: 16px;
  background: var(--panel-solid); color: var(--fg);
}
.luu { min-height: 44px; padding: 0 16px; font-weight: 800; }
.dat-ten p { margin: 0; font-size: var(--text-sm); color: var(--muted); line-height: 1.45; }

.khach { margin: 10px 0 0; padding-top: 10px; border-top: 1px solid var(--line); text-align: center; font-size: var(--text-sm); color: var(--muted); line-height: 1.45; }
</style>
