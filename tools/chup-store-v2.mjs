/**
 * Ảnh store BỘ v2 (chủ dự án duyệt 02.11.2026, mockup
 * https://claude.ai/artifact/5F1wQPr3pkLuy8zDkKma9c): màn THẬT trong khung máy + chữ quảng
 * cáo, ghép NGAY trong trình duyệt đang chụp nên ra đúng cỡ khung (KHUNG=android 1080×1920…).
 *   KHUNG=android KICHBAN=tools/chup-store-v2.mjs node tools/chup-store.mjs <url> anh/<lang> <lang>
 * Ra 10 file 01..10; Play chỉ lấy 8 đầu (play-store.mjs cắt), App Store nhận đủ 10.
 * Máy hiện TRỌN (bốn góc bo, thấy đáy màn — 03.11.2026, mockup
 * https://claude.ai/artifact/14FRbovdsep6xcUscoEphS): khung cũ đặt máy top 25% rộng 84% nên mất
 * ~10% đáy. Nay máy cao bằng chỗ còn lại dưới chữ (flex), chữ hai dòng thì máy tự nhỏ lại.
 * Kịch bản cũ (chup-store-kichban.mjs) GIỮ: trang công khai dùng ảnh thô của nó.
 * Chữ ở tools/anh-store-chu.mjs. Không chụp dải "Cài như app" (mm.anCai) — chỉ có trên web.
 */
import { readFileSync } from 'node:fs';
import { CHU } from './anh-store-chu.mjs';

/** Thứ tự = thứ tự trên store. `may`: màu nền khung [trên, dưới]; `dam`: nền sáng → chữ đậm. */
const CANH = [
  // 1.11 (30.11.2026, chủ dự án duyệt danh sách): ảnh ĐẦU = online 4 người (đề xuất marketing — đối thủ online lớn nhất chỉ 2 người,
  // chỉ iOS); xen kẽ SÁNG/TỐI và các chủ đề (Thiên hà, Hoa anh đào) để thấy app có nhiều giao diện. `nen`: 'toi' | 'sang',
  // `canh`: chủ đề (lib/canh.ts). Ảnh 7 + 10 ghép BA máy.
  // 1.13 (11.12.2026, chủ dự án duyệt mockup C + D sau khi soi ảnh đối thủ): HAI ảnh đầu là ván 1v1 online THẬT, PHỦ KÍN ảnh
  // (game ghép cặp top để bàn chơi kín khung, gần như không chữ) — `phuKin`: không khung máy, chỉ một dải chữ trên cùng.
  // Thay cảnh phòng chờ 4 người (onlineDau) + bộ hình (boHinh) để giữ đủ 10 ảnh.
  { id: 'online1v1', mau: ['#1677d4', '#1677d4'], nen: 'sang', canh: 'goc', phuKin: true },
  { id: 'thang1v1', mau: ['#1a0f33', '#1a0f33'], nen: 'toi', canh: 'goc', phuKin: true, chipVang: true },
  // 1.15 (14.12.2026, chủ dự án duyệt mockup https://claude.ai/artifact/3mmxMsngu47vseJZuV7mnR): thêm Chơi chung một máy (cụm tìm
  // "2 player games on one device"), Thách đấu, Thử thách hàng ngày; bỏ Giao diện (3 máy), Danh hiệu, Ngôn ngữ ("28" đã cũ).
  { id: 'cungMay', mau: ['#ffa36b', '#e8553a'], nen: 'sang', canh: 'goc' },
  { id: 'choi', mau: ['#ff9ec7', '#d6427f'], nen: 'toi', canh: 'anh-dao' },
  { id: 'thachDau', mau: ['#b388ff', '#4b2bb0'], nen: 'sang', canh: 'goc' },
  { id: 'timThe', mau: ['#5ee0c0', '#13917a'], nen: 'sang', canh: 'goc' },
  { id: 'thuThach', mau: ['#ffcf5a', '#f29b00'], dam: true, nen: 'toi', canh: 'goc' },
  { id: 'chienDich', mau: ['#b388ff', '#4b2bb0'], nen: 'toi', canh: 'thien-ha' },
  { id: 'may', mau: ['#ff8fb8', '#e0457e'], nen: 'sang', canh: 'anh-dao' },
  { id: 'triNho', mau: ['#ffcf5a', '#f29b00'], dam: true, nen: 'toi', canh: 'goc' },
];

function nhan(lang) {
  const s = readFileSync(new URL(`../apps/web/src/locales/${lang}.ts`, import.meta.url), 'utf8');
  // Chữ trong file ngôn ngữ có thể đặt trong nháy ĐƠN hoặc nháy KÉP (vd. 'tt.ten': "Tìm Thẻ")
  const g = (k) => { let q = "'", i = s.indexOf(`'${k}': '`); if (i < 0) { q = '"'; i = s.indexOf(`'${k}': "`); } if (i < 0) throw new Error(`${lang}.ts thiếu ${k}`); let j = i + k.length + 5, v = ''; while (s[j] !== q) { if (s[j] === '\\') j++; v += s[j++]; } return v; };
  return { nhanh: g('menu.choiNhanh'), motMinh: g('menu.nhanh.motMinh'), tiepTuc: g('menu.tiepTuc'), the: g('menu.the'), tiep: g('menu.tiep'),
    batDau: g('menu.batDau').split('{ban}')[0].replace(/[\s—·:：-]+$/u, ''), online: g('menu.online'), may: g('menu.dauMay'), cd: g('menu.chienDich'),
    // Màn Chơi nhanh MỘT MÀN (16.11.2026): Bộ thẻ / Luật bàn / Tên là bước phụ, thoát bằng "Xong"
    luat: g('menu.nhanh.luat'), boThe: g('menu.nhanh.boThe'), xong: g('menu.nhanh.xong'), sua: g('menu.nhanh.sua'), thongTha: g('opt.time.1'),
    // Nút bắt đầu Tìm Thẻ là khoá RIÊNG (`tt.batDau`: "Empezar — {n} cartas"), khác `menu.batDau` ("Jugar") — tiếng Việt trùng chữ nên trước không thấy
    tt: g('tt.ten'), tn: g('tn.ten'), thuong: g('menu.kieu.thuong'), thd: g('thd.ten') };
}
const bamThe = (js, i) => js(`document.querySelectorAll('button.card')[${i}].click(); true`);
/**
 * Ghép đủ `soCap` cặp bằng TRÍ NHỚ như người chơi (1.13.29 bỏ ký hiệu khỏi DOM khi lá còn úp — không đọc trước được nữa):
 * lật lá chưa biết, nhớ ký hiệu lúc ngửa, thấy hai lá cùng ký hiệu thì ghép. Xong thì lật thêm một lá chưa biết (nếu `moThem`).
 */
async function ghepCap(js, cho, soCap, moThem) {
  const DOC = `[...document.querySelectorAll('button.card')].map((e) => { const f = e.querySelector('.front'); return [e.classList.contains('up') || e.classList.contains('done') ? (f?.textContent.trim() || f?.querySelector('img')?.getAttribute('src') || '') : '', e.classList.contains('done')]; })`;
  const biet = new Map();
  const doc = async () => { const t = await js(DOC); t.forEach(([k], i) => { if (k) biet.set(i, k); }); return t; };
  for (let lan = 0; lan < 80; lan++) {
    const t = await doc();
    if (t.filter(([, x]) => x).length >= soCap * 2) break;
    const con = t.map((_, i) => i).filter((i) => !t[i][1]);
    let cap = null; const thay = new Map();
    for (const i of con) { const k = biet.get(i); if (!k) continue; if (thay.has(k)) { cap = [thay.get(k), i]; break; } thay.set(k, i); }
    if (cap) { await bamThe(js, cap[0]); await cho(450); await bamThe(js, cap[1]); await cho(800); continue; }
    const chua = con.filter((i) => !biet.has(i));
    const a = chua[0]; if (a == null) break;
    await bamThe(js, a); await cho(450); await doc();
    const b = con.find((i) => i !== a && biet.get(i) === biet.get(a)) ?? chua.find((i) => i !== a);
    if (b == null) break;
    await bamThe(js, b); await cho(450); await doc(); await cho(900);
  }
  if (moThem) { const t = await doc(); const i = t.findIndex(([, x], k) => !x && !biet.has(k)); if (i >= 0) { await bamThe(js, i); await cho(350); } }
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Khung ghép: đơn vị vw/vh = khung store, nên một khuôn dùng cho mọi cỡ. */
/** PHỦ KÍN (1.13, mockup C + D): màn app thật phủ cả khung, dải chữ trên cùng che thanh đầu app (logo/xu) — dải kết thúc
 *  đúng dưới đồng hồ (178pt của màn 932pt) để thanh điểm hai người lộ ngay dưới chữ. Khung khác tỉ lệ (Android 9:16) thì
 *  ảnh cắt trên/dưới theo tỉ lệ 35/65 (đáy là hàng emoji, ít giá trị) — script tính lại chiều cao dải theo phần bị cắt. */
function khuonPhuKin(c, chu, anh, lang) {
  const [to, phu] = chu;
  const chip = phu.split(' · ').map((x) => `<i>${esc(x)}</i>`).join('');
  // Tính ở Node theo cỡ khung (trang ghép chạy mobile không thẻ viewport → innerWidth ≠ khung, đừng đo trong trang)
  const [KW, KH] = process.env.KHUNG === 'android' ? [360, 640] : [430, 932];
  const ty = Math.max(KW / 430, KH / 932), cat = (932 * ty - KH) * 0.35, daiVh = ((178 * ty - cat) / KH * 100).toFixed(2);
  return `<!doctype html><html lang="${lang}"${['ar', 'he', 'ur'].includes(lang) ? ' dir="rtl"' : ''}><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Grandstander:wght@900&family=Be+Vietnam+Pro:wght@700;800&display=swap">
<style>
html,body{margin:0;width:100vw;height:100vh;overflow:hidden;background:${c.mau[0]}}
.nen{position:absolute;inset:0;background:url(data:image/png;base64,${anh[0]}) center 35%/cover no-repeat}
.dai{position:absolute;left:0;right:0;top:0;height:${daiVh}vh;box-sizing:border-box;padding:6vw 5vw 0;text-align:center;display:flex;flex-direction:column;align-items:center;
  background:linear-gradient(${c.mau[0]} 0 80%,transparent)}
.cap{color:#fff;font:900 8.8vw/1.05 Grandstander,'Noto Sans CJK SC','Noto Sans Thai',sans-serif;text-wrap:balance;text-shadow:0 .7vw 0 rgb(0 0 0/.2);word-break:auto-phrase}
:lang(ko) .cap{word-break:keep-all}
.chip{display:flex;flex-wrap:wrap;justify-content:center;gap:1.4vw;margin-top:2.4vw}
.chip i{font:800 3vw/1 'Be Vietnam Pro','Noto Sans CJK SC','Noto Sans Thai',sans-serif;font-style:normal;white-space:nowrap;padding:1.6vw 2.6vw;border-radius:99px;
  background:${c.chipVang ? '#ffd54a' : '#fff'};color:${c.chipVang ? '#2a1a00' : '#0d3a66'}}
</style></head><body><div class="nen"></div><div class="dai"><div class="cap">${esc(to)}</div><div class="chip">${chip}</div></div><script>
{const d=document.querySelector('.dai'),c=d.querySelector('.cap');let f=8.8;while(d.scrollHeight>d.clientHeight+1&&f>5){f-=.3;c.style.fontSize=f+'vw';}}
</script></body></html>`;
}

function khuon(c, chu, anh, lang) {
  if (c.phuKin && process.env.KHUNG !== 'ipad') return khuonPhuKin(c, chu, anh, lang);
  const [to, phu] = chu;
  const doi = anh.length >= 2, ba = anh.length === 3;
  // MÀN MÁY như iPhone 15 Pro Max thật (28.11.2026): app đã chừa 59pt trên / 34pt dưới (chup-store ép vùng an toàn) — vẽ
  // giờ 9:41 + sóng/wifi/pin + đảo động vào khoảng trên, vạch vuốt ở đáy. Màu chữ theo độ sáng nền (script cuối khuôn).
  const SB = '<span class="bieu"><svg viewBox="0 0 17 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.5" width="3" height="6.5" rx="1"/><rect x="9" y="3" width="3" height="9" rx="1"/><rect x="13.5" y="0" width="3" height="12" rx="1"/></svg><svg viewBox="0 0 16 12"><path d="M8 2.6c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.4 10.4 0 0 0 8 .9 10.4 10.4 0 0 0 .6 3.9l1.2 1.2A8.7 8.7 0 0 1 8 2.6Zm0 3.4c1.5 0 2.9.6 3.9 1.6l1.2-1.2A7.1 7.1 0 0 0 8 4.3a7.1 7.1 0 0 0-5.1 2.1l1.2 1.2c1-1 2.4-1.6 3.9-1.6Zm0 3.4c.6 0 1.1.2 1.5.6L8 11.5 6.5 10c.4-.4.9-.6 1.5-.6Z"/></svg><svg viewBox="0 0 28 13"><rect x=".5" y=".5" width="24" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="21" height="9" rx="2"/><path d="M26 4.5v4a2 2 0 0 0 0-4Z" opacity=".45"/></svg></span>';
  // Chỉ bộ iPhone (không KHUNG): Android / iPad giữ màn trơn
  const iPhone = !process.env.KHUNG;
  const may = anh.map((a, k) => `<div class="may${doi ? ` may-${k}` : ''}"><div class="man"><img src="data:image/png;base64,${a}">${iPhone ? `<i class="dao"></i><span class="gio">9:41</span>${SB}<i class="vuot"></i>` : ''}</div></div>`).join('');
  const than = doi ? may : `<div class="ke">${may}</div>`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Grandstander:wght@900&family=Be+Vietnam+Pro:wght@700&display=swap">
<style>
html,body{margin:0;width:100vw;height:100vh;overflow:hidden}
body{position:relative;background:${doi && !ba ? `linear-gradient(105deg,${c.mau[0]} 0 50%,${c.mau[1]} 50% 100%)` : `radial-gradient(120% 70% at 50% 0%,${c.mau[0]},${c.mau[1]})`}}
.cap{position:absolute;inset:6vw 7vw auto;text-align:center;color:${c.dam ? '#2a1a00' : '#fff'};font:900 9.6vw/1.05 Grandstander,'Noto Sans CJK SC','Noto Sans Thai',sans-serif;text-wrap:balance;text-shadow:0 .6vw 0 ${c.dam ? 'rgb(255 255 255/.35)' : 'rgb(0 0 0/.18)'}}
.cap{word-break:auto-phrase}/* tiếng Nhật ngắt theo cụm, không giữa từ */:lang(ko) .cap{word-break:keep-all}
.cap small{display:block;font:700 4.6vw/1.25 'Be Vietnam Pro','Noto Sans CJK SC','Noto Sans Thai',sans-serif;margin-top:2.4vw;text-shadow:none}
.mot{display:flex;flex-direction:column}/* VÙNG CHỮ CAO CỐ ĐỊNH (chủ dự án 09.11.2026: "ảnh cái thấp cái cao vì text lúc nhiều lúc ít"): đủ 2 dòng to + 2 dòng phụ, chữ căn giữa trong đó → máy CÙNG CỠ, CÙNG CHỖ ở mọi ảnh, mọi ngôn ngữ. Chữ dài quá thì script dưới thu nhỏ chữ, KHÔNG nới vùng. */.mot .cap{position:static;margin:6vw 7vw 0;height:36vw;flex:none;display:flex;flex-direction:column;justify-content:center}
.ke{flex:1;min-height:0;display:flex;justify-content:center;align-items:center;padding:5vw 0 6vw}
.may{background:#0e1424;box-shadow:0 2vw 6vw rgb(0 0 0/.3)}
.ke .may{height:100%;box-sizing:border-box;border-radius:6vw;padding:2.4vw}
.ke .may img{display:block;height:100%;width:auto;border-radius:4vw}
.ke .may .man{height:100%}.man{position:relative;--k:calc(var(--h,800px)/932);color:#111}.man.sang{color:#fff}
.dao{position:absolute;left:50%;top:calc(var(--k)*11);width:calc(var(--k)*126);height:calc(var(--k)*37);translate:-50% 0;border-radius:calc(var(--k)*19);background:#000}
.gio{position:absolute;left:calc(var(--k)*51);top:calc(var(--k)*19);width:calc(var(--k)*54);text-align:center;font:600 calc(var(--k)*17)/calc(var(--k)*22) -apple-system,'SF Pro Text','Inter',system-ui,sans-serif;letter-spacing:-.01em}
.bieu{position:absolute;right:calc(var(--k)*30);top:calc(var(--k)*23);display:flex;align-items:center;gap:calc(var(--k)*6)}
.bieu svg{height:calc(var(--k)*12);width:auto;fill:currentColor}.bieu svg:last-child{height:calc(var(--k)*13)}
.vuot{position:absolute;left:50%;bottom:calc(var(--k)*8);width:calc(var(--k)*134);height:calc(var(--k)*5);translate:-50% 0;border-radius:99px;background:currentColor}
.may-0,.may-1,.may-2{position:absolute}.may-0 img,.may-1 img,.may-2 img{display:block;width:100%}
/* BA MÁY (1.11: ảnh giao diện sáng/tối/chủ đề + ảnh 28 ngôn ngữ): máy giữa nổi lên trên, hai bên nghiêng */
.ba .may-0,.ba .may-1,.ba .may-2{width:46%;border-radius:4.4vw;padding:1.8vw}
.ba .may-0 img,.ba .may-1 img,.ba .may-2 img{border-radius:3vw}
/* máy giữa to + nổi trước; hai bên nép sau, mép ngoài vừa chạm lề — không bị cắt, không trống đáy */
.ba .may-0{left:26%;top:29%;transform:translateX(-50%) rotate(-6deg)}
.ba .may-1{left:50%;top:25%;width:56%;transform:translateX(-50%);z-index:2;box-shadow:0 3vw 8vw rgb(0 0 0/.45)}
.ba .may-2{left:74%;top:29%;transform:translateX(-50%) rotate(6deg)}
.may-0,.may-1{width:58%;top:27%;border-radius:5vw;padding:2vw}
.may-0 img,.may-1 img{border-radius:3.4vw}
.may-0{left:32%;transform:translateX(-50%) rotate(-6deg)}
.may-1{left:68%;top:33%;transform:translateX(-50%) rotate(6deg)}
</style></head><body${doi ? (ba ? ' class="ba"' : '') : ' class="mot"'}><div class="cap">${esc(to)}<small>${esc(phu)}</small></div>${than}<script>
/* Màn máy: --h = chiều cao ảnh hiển thị (mọi kích thước đảo động / chữ tính theo pt × h/932); màu chữ thanh trạng thái theo
   độ sáng nền app ở dải trên (đen trên nền sáng, trắng trên nền tối). */
for(const m of document.querySelectorAll('.man')){const i=m.querySelector('img');const lam=()=>{m.style.setProperty('--h',i.clientHeight+'px');try{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(Math.round(i.naturalWidth*.06),Math.round(i.naturalHeight*30/932),Math.round(i.naturalWidth*.1),4).data;let s=0;for(let k=0;k<d.length;k+=4)s+=.2126*d[k]+.7152*d[k+1]+.0722*d[k+2];if(s/(d.length/4)<140)m.classList.add('sang');}catch(e){}};i.complete?lam():i.addEventListener('load',lam);}
/* Co chữ khi tràn vùng chữ. Đo bằng Range (chữ căn giữa: phần tràn LÊN TRÊN không vào scrollHeight) và đo lại sau khi phông tải
   xong — thiếu hai điều này thì "Spela tillsammans…" mất dòng đầu (sv 16.12.2026). */
{const c=document.querySelector('.mot .cap');const co=()=>{if(!c)return;const r=document.createRange();r.selectNodeContents(c);let f=9.6,g=4.6;const dat=()=>{c.style.fontSize=f+'vw';c.querySelector('small').style.fontSize=g+'vw';};dat();while(r.getBoundingClientRect().height>c.clientHeight-1&&f>6){f-=.3;g-=.12;dat();}};co();window.__coChu=co;}</script></body></html>`;
}

export async function chay({ goi, js, bam, bamDung, cho, chup, doiKhung }) {
  const lang = await js(`localStorage.getItem('mm.lang')`) ?? 'en';
  const L = nhan(lang), chu = CHU[lang];
  if (!chu) throw new Error(`anh-store-chu.mjs thiếu ngôn ngữ ${lang}`);
  const tho = {};   // ảnh thô theo cảnh, base64 PNG
  /** Màn Chơi nhanh: bàn 20 thẻ + đồng hồ "Thong thả" (bước phụ Luật bàn → Xong) — ảnh có viên giờ trên HUD */
  const batDongHo20 = async () => {
    await bamDung('20'); await cho(400);
    await bam(L.luat); await cho(700); await bamDung(L.thongTha.replace(/\s+/g, '')); await cho(300); await bamDung(L.xong.replace(/\s+/g, '')); await cho(700);
  };
  const chupTho = async (k) => { tho[k] = [...(tho[k] ?? []), (await goi('Page.captureScreenshot', { format: 'png' })).result.data]; };
  /** Huy hiệu mở khoá đang bay (MoKhoaFx `.mk-huy`) — chờ xong mới bấm tiếp. `.mk-fx` LUÔN có trên trang (khung hạt), đừng chờ nó. */
  const choMoKhoa = async () => { for (let i = 0; i < 40 && await js(`!!document.querySelector('.mk-huy, .mo-khoa-toast')`); i++) await cho(1000); };
  const trangChu = async () => { await js(`localStorage.removeItem('mm.online'); location.href = location.origin + '/?lang=${lang}'; true`); await cho(2200); await choMoKhoa(); };
  // Người chơi ĐÃ CÓ hồ sơ (bỏ màn chào đặt tên) + đã nhận quà Premium (không bật bảng Premium, không đổi nền ngẫu nhiên)
  // + đã xem mẹo lần đầu Tìm Thẻ (không để bong bóng mẹo lọt vào ảnh store)
  await js(`(() => { localStorage.setItem('mm.anCai', '1'); localStorage.setItem('mm.premium.tang', String(Date.now())); localStorage.setItem('mm.premium.goi', JSON.stringify({ goi: 'thang', tu: Date.now(), het: Date.now() + 30 * 864e5, tang: true })); localStorage.setItem('mm.premium.chiNut', '1'); localStorage.setItem('mm.canh.nn', '0'); localStorage.setItem('mm.meo.timThe', '1'); localStorage.setItem('mm.thachGioiThieu', '1'); localStorage.setItem('mm.thachDaXem', '1'); const s = JSON.parse(localStorage.getItem('mm.v2') || '{}');
    s.prefs = { ...(s.prefs || {}), themes: ['animals'] }; s.names = [${JSON.stringify(chu.ten[0])}]; s.totalScore = 12480; s.hoSo = { mat: '🦊', mau: '#ff9a1f', xong: true };
    localStorage.setItem('mm.v2', JSON.stringify(s)); location.reload(); return true; })()`);
  await cho(2200);

  /** Giao diện của cảnh: sáng/tối (giả lập theo máy — app để "Tự động") + chủ đề (lib/canh.ts, Premium đã bật ở trên). */
  const giaoDien = async (nen, canh) => {
    await goi('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: nen === 'toi' ? 'dark' : 'light' }] });
    await js(`(() => { ${canh && canh !== 'goc' ? `localStorage.setItem('mm.canh', '${canh}')` : "localStorage.removeItem('mm.canh')"}; localStorage.setItem('mm.canh.nn', '0'); return true; })()`);
  };
  const theo = async (id) => { const c = CANH.find((x) => x.id === id); await giaoDien(c.nen, c.canh); };

  // 1–2. VÁN 1v1 ONLINE THẬT (1.13, mockup C + D): máy này (Sam, sáng) tạo phòng, một trình duyệt phụ (Mia) vào bằng link mời,
  //    hai bên bỏ phiếu bàn 16 thẻ rồi đánh THẬT qua máy chủ. Ảnh 1 = màn Sam lúc hai bên đều có điểm; ảnh 2 = màn Mia (tối) lúc
  //    VICTORY. Kịch bản đọc ký hiệu lá đã lật để ghép (như người nhớ tốt): Sam ăn vài cặp rồi cố ý trượt, Mia dọn bàn → Mia thắng.
  //    Bộ hình phòng = Đồ ăn + Con vật (nhiều màu, dễ nhìn) qua prefs.banOnline. Chạy với server RIÊNG (flipmatch-test / node:dev).
  await theo('online1v1');
  const BO = { level: 6, themeIds: ['food', 'animals'], options: { time: 0, lives: 0, peek: 0, shuffle: 0, special: 0 } };
  await js(`(() => { const s = JSON.parse(localStorage.getItem('mm.v2') || '{}'); s.prefs = { ...(s.prefs || {}), banOnline: ${JSON.stringify(BO)} };
    localStorage.setItem('mm.v2', JSON.stringify(s)); return true; })()`);
  await trangChu(); await bam(L.online); await cho(1500);
  await js(`document.querySelector('.tao-phong')?.click(); true`); await cho(2500);
  const ma = await js(`new URLSearchParams(location.search).get('room')`);
  if (!ma) throw new Error('không tạo được phòng online (server có API không?)');
  const { chromium } = await import('playwright');
  const phu = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  try {
    const goc = await js('location.origin');
    const [rong, cao] = await js('[innerWidth, innerHeight]');
    const ctx = await phu.newContext({ viewport: { width: rong, height: cao }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark' });   // màn Mia chỉ dùng cho ảnh 2 (tối)
    await ctx.addInitScript((h) => {
      if (!localStorage.getItem('mm.v2')) localStorage.setItem('mm.v2', JSON.stringify({ names: ['Mia'], hoSo: { mat: '🐼', mau: '#3fbf4a', xong: true } }));
      for (const [k, v] of [['mm.anCai', '1'], ['mm.premium.tang', String(Date.now())], ['mm.premium.chiNut', '1'], ['mm.canh.nn', '0'], ['mm.lang', h.lang]]) localStorage.setItem(k, v);
      localStorage.removeItem('mm.canh');
      // vùng an toàn như máy chính (chup-store.mjs) + ẩn dải báo
      document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = (h.ipad ? '' : '#app{padding-top:59px!important;padding-bottom:34px!important}') + '.dai-bao{display:none!important}'; document.head.appendChild(st); });
    }, { lang, ipad: process.env.KHUNG === 'ipad' });
    const pg = await ctx.newPage();
    await pg.goto(`${goc}/?room=${ma}&lang=${lang}`); await pg.waitForTimeout(3000);
    await js(`(() => { const st = document.createElement('style'); st.textContent = '.dai-bao{display:none!important}'; document.head.appendChild(st); return true; })()`);
    // 15.12.2026: chỉ chờ nút Sẵn sàng 3 s thì máy chủ chậm là ván KHÔNG bắt đầu → ảnh 1v1 chụp nhầm phòng chờ (de it tr el hu).
    // Bấm lại tới khi Sam thấy ô bỏ phiếu bàn / lá bài (setReady(true) bấm nhiều lần vẫn an toàn).
    let daVao = false;
    for (let k = 0; k < 25 && !daVao; k++) {
      await pg.evaluate(() => { document.querySelector('.nut-san')?.click(); });
      await cho(800);
      await js(`document.querySelector('.nut-bat-dau')?.click(); true`); await cho(1200);
      daVao = await js(`!!document.querySelector('.ct-o, button.card')`);
    }
    if (!daVao) throw new Error(`[${lang}] ván 1v1 không bắt đầu (Mia chưa sẵn sàng?) — không chụp ảnh phòng chờ`);
    // Bỏ phiếu: ô cuối = bàn lớn nhất (16) — bấm theo vị trí, chữ số khác nhau từng ngôn ngữ
    const bauLon = `(() => { const o = [...document.querySelectorAll('.ct-o')]; o[o.length - 1]?.click(); return o.length; })()`;
    await js(bauLon); await pg.evaluate(bauLon); await cho(9000);
    const DOC = `[...document.querySelectorAll('button.card')].map((e) => { const f = e.querySelector('.front'); return [f?.textContent.trim() || f?.querySelector('img')?.getAttribute('src') || '', e.classList.contains('done'), e.classList.contains('up')]; })`;
    const may = [
      { ten: 'Sam', doc: () => js(DOC), bam: (i) => js(`document.querySelectorAll('button.card')[${i}].click(); true`), an: 0 },
      { ten: 'Mia', doc: () => pg.evaluate(DOC), bam: (i) => pg.evaluate((i) => { document.querySelectorAll('button.card')[i].click(); }, i), an: 0 },
    ];
    const biet = new Map();
    let daChup = false;
    // Ảnh 2: hết ván ở lượt Mia → chờ khung hiệu ứng kết cục (KetCucFx `.ketcuc-fx`) rồi chụp lúc chữ VICTORY vừa đập xong
    // (chữ đập 0,35 s, bảng kết quả hiện ở 2,3 s — lib/ketcuc-fx HIEN_BANG_MS). Gọi sau MỌI lượt Mia: cặp cuối hay là hai lá chưa ai lật.
    // Ảnh 1: màn Sam ngay khi HAI BÊN đều đã ăn cặp — bàn còn nhiều lá úp, hai thanh điểm đều có số
    const chupDang = async () => { if (!daChup && may[1].an >= 1 && (may[0].an >= 1 || may[1].an >= 2)) { await cho(900); await chupTho('online1v1'); daChup = true; } };
    // Ảnh 2 — trang TỰ DỪNG HÌNH, vòng canh chạy song song chỉ việc chụp. Bảng kết quả lên sau 3,5 s, thẻ danh hiệu sau
    // 3,9 s (lib/ketcuc-fx HIEN_BANG_MS) mà máy CI chụp chậm: đua giờ là lúc được lúc lỡ (16.12.2026). Nên trong trang chụp:
    // hoãn các hẹn giờ 3,4–4,3 s, và 1,4 s sau khi `.ketcuc-fx` hiện (chữ đập xong, vương miện đã đội) thì đóng băng mọi hoạt ảnh CSS.
    await pg.evaluate(() => {
      const hen = window.setTimeout.bind(window);
      window.setTimeout = (f, ms, ...x) => hen(f, ms >= 3400 && ms <= 4300 ? ms + 60000 : ms, ...x);
      const canh = setInterval(() => {
        if (!document.querySelector('.ketcuc-fx')) return;
        clearInterval(canh);
        hen(() => { document.getAnimations().forEach((h) => h.pause()); window.__dungHinh = true; }, 1400);
      }, 50);
    });
    let thoiCanh = false;
    const canhThang = (async () => {
      while (!thoiCanh && !tho.thang1v1 && !pg.isClosed()) {
        try {
          if (await pg.evaluate(() => !!window.__dungHinh)) {
            const t0 = Date.now();
            if (process.env.CHO_THANG) await cho(+process.env.CHO_THANG);   // chỉ để thử máy chậm
            const anh = (await pg.screenshot({ type: 'png' })).toString('base64');
            console.log(`  [${lang}] VICTORY chụp xong sau ${Date.now() - t0} ms`);
            tho.thang1v1 = [anh];
          } else await cho(150);
        } catch (e) { console.log(`  [${lang}] vòng canh VICTORY dừng: ${e.message}`); break; }
      }
    })();
    for (let vong = 0; vong < 40; vong++) {
      for (const m of may) {
        const t = await m.doc(); if (!t.length) continue;
        t.forEach(([sym], i) => { if (sym) biet.set(i, sym); });
        const con = t.map((_, i) => i).filter((i) => !t[i][1]);
        if (!con.length) break;
        let cap = null; const thay = new Map();
        for (const i of con) { const k = biet.get(i); if (!k) continue; if (thay.has(k)) { cap = [thay.get(k), i]; break; } thay.set(k, i); }
        const chua = con.filter((i) => !biet.has(i));
        // Sam ăn tối đa 2 cặp rồi cố ý trượt (lật hai lá đã biết khác nhau / chưa biết) → Mia thắng ván
        const coTruot = m.ten === 'Sam' && m.an >= 2;
        let a, b;
        if (cap && !coTruot) [a, b] = cap;
        else {
          a = chua[0] ?? con[0];
          await m.bam(a); await cho(500);
          const t2 = await m.doc(); if (!t2[a]?.[2]) continue;   // chưa tới lượt máy này — lá không lật
          if (t2[a]?.[0]) biet.set(a, t2[a][0]);
          const k = biet.get(a);
          b = coTruot ? (con.find((i) => i !== a && biet.has(i) && biet.get(i) !== k) ?? chua.find((i) => i !== a) ?? con.find((i) => i !== a))
            : (con.find((i) => i !== a && k && biet.get(i) === k) ?? chua.find((i) => i !== a) ?? con.find((i) => i !== a));
          await m.bam(b); await cho(450);
          const t3 = await m.doc(); if (t3[b]?.[0]) biet.set(b, t3[b][0]);
          if (biet.get(a) && biet.get(a) === biet.get(b)) m.an++;
          // (VICTORY do vòng canh song song lo)
          await chupDang();
          await cho(1300); continue;
        }
        await m.bam(a); await cho(500);
        if (!(await m.doc())[a]?.[2]) continue;   // chưa tới lượt máy này
        await m.bam(b); await cho(450); m.an++;
        // (VICTORY do vòng canh song song lo)
        await chupDang();
        await cho(1300);
      }
      if ((await may[0].doc()).every(([, xong]) => xong)) break;
    }
    if (!daChup) throw new Error(`[${lang}] không chụp được cảnh 1v1 đang đấu — không dùng ảnh hết ván/phòng chờ`);
    // Ảnh 2 (màn Mia, tối, VICTORY + pháo hoa) đã chụp ngay sau cặp cuối ở vòng trên; Sam ăn cặp cuối thì vẫn lấy màn Mia
    for (let k = 0; k < 150 && !tho.thang1v1; k++) await cho(100);   // cặp cuối vừa ghép — chờ vòng canh
    thoiCanh = true; await canhThang;
    if (!tho.thang1v1) throw new Error(`[${lang}] không bắt được khung VICTORY — không dùng ảnh bảng điểm`);
  } finally { await phu.close(); }
  // Rời phòng hẳn: xoá phiên online (lib/phien-online `mm.online`) — không thì mọi lần về trang chủ app lại mở phòng
  // Lúc rời trang app ghi lại phiên — nên sang trang TĨNH cùng tên miền (không chạy app) rồi mới xoá
  await js(`location.href = location.origin + '/privacy.html'; true`); await cho(1500);
  await js(`(() => { localStorage.removeItem('mm.online'); localStorage.removeItem('mm.roiPhongCho'); return true; })()`);

  // 2. ĐANG CHƠI (Hoa anh đào, tối): ván 20 thẻ có đồng hồ — chụp lúc 6/10 cặp + một lá vừa mở (hiệu ứng ăn cặp + lửa chuỗi)
  await theo('choi');
  await trangChu(); await bam(L.nhanh); await cho(700);
  await bam(L.thuong); await cho(400);
  await batDongHo20();
  await bam(L.batDau); await cho(1200);
  // Tấm "Trước khi vào màn" (1.11.40+) chắn bàn — bấm Bắt đầu của tấm (theo class, chữ khác nhau từng ngôn ngữ)
  await js(`document.querySelector('.tv-nut .chinh')?.click(); true`); await cho(3200);
  await ghepCap(js, cho, 6, false);
  await cho(2600);   // viên "Chuỗi N" tắt hẳn — không che đồng hồ / điểm trên HUD
  await ghepCap(js, cho, 0, true);
  await chupTho('choi');

  // 3. TÌM THẺ (sáng, nền gốc): đếm 3-2-1 + nhìn 5 thẻ + úp + lật thẻ giữa → chụp khi thẻ giữa đã ngửa
  await theo('timThe');
  await trangChu(); await bam(L.nhanh); await cho(900);
  await bam(L.tt); await cho(700);
  // Nút bắt đầu Tìm Thẻ bấm theo CLASS: `tt.batDau` là hàm số nhiều ở ar/cs/pl/ro/uk (CI 30.11.2026 hỏng nhóm sv/pl/cs/ro)
  await js(`document.querySelector('.nh-bat-dau').click(); true`); await cho(14700); await chupTho('timThe');

  // 4. CHIẾN DỊCH (Thiên hà, tối): tiến độ dựng sẵn 12 màn để bản đồ không trơn — ảnh minh hoạ
  await theo('chienDich');
  const sao = [3, 3, 4, 2, 3, 3, 4, 3, 2, 3, 3, 4];
  await js(`(() => { const s = JSON.parse(localStorage.getItem('mm.v2') || '{}'); s.levels = s.levels || {};
    ${JSON.stringify(sao)}.forEach((n, i) => s.levels['campaign:' + (i + 1)] = { stars: Math.min(n, 3), score: 400 + i * 90, ...(n === 4 ? { hh: true } : {}) });
    localStorage.setItem('mm.v2', JSON.stringify(s)); return true; })()`);
  await trangChu(); await bam(L.cd); await cho(2000); await chupTho('chienDich');

  // 5. ĐẤU MÁY (Hoa anh đào, sáng)
  await theo('may');
  await trangChu(); await bam(L.may); await cho(900);
  await bam(L.thuong); await cho(500);   // màn đấu máy cũng nhớ kiểu chơi trước (Tìm Thẻ) — về Cổ điển
  await chupTho('may');

  // 6. CHỈ SỐ TRÍ NHỚ (tối): 28 ngày nhật ký đi lên dần, đủ 5 cột — ảnh minh hoạ
  await theo('triNho');
  await js(`(() => { const s = JSON.parse(localStorage.getItem('mm.v2') || '{}'); const tn = {}; const nay = new Date();
    for (let d = 27; d >= 0; d--) {
      const t = new Date(nay); t.setDate(nay.getDate() - d);
      const k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
      const p = Math.min(1, Math.max(0, (27 - d) / 27 + 0.05 * Math.sin(d * 1.7)));
      const nho = (a) => [Math.round(a * (0.45 + 0.5 * p)), Math.round(a * (0.4 + 0.5 * p)), Math.round(a * (0.3 + 0.55 * p)), Math.round(a * (0.2 + 0.55 * p)), Math.round(a * (0.1 + 0.5 * p))];
      const quen = (a) => [Math.round(a * (0.55 - 0.5 * p)), Math.round(a * (0.6 - 0.5 * p)), Math.round(a * (0.7 - 0.55 * p)), Math.round(a * (0.8 - 0.55 * p)), Math.round(a * (0.9 - 0.5 * p))];
      tn[k] = { ban: { 7: { van: 2, nho: nho(6), quen: quen(6), may: [0.4, 0.3, 0.5, 0.2, 0.1] }, 11: { van: 2, nho: nho(9), quen: quen(9), may: [0.5, 0.4, 0.6, 0.3, 0.15] },
        18: { van: 1, nho: nho(14), quen: quen(14), may: [0.6, 0.5, 0.7, 0.3, 0.2] } }, tam: 8 + Math.round(10 * p) };
    }
    s.triNho = tn; localStorage.setItem('mm.v2', JSON.stringify(s)); return true; })()`);
  await trangChu(); await bam(L.tn); await cho(1800); await chupTho('triNho');

  // 7. CHƠI CHUNG MỘT MÁY (sáng): Chơi nhanh · 3 người · bàn 20 — chọn theo VỊ TRÍ ô (.nut-o: Một mình/2/3/4 rồi các cỡ bàn
  //    4/6/12/16/20…), chữ số khác nhau từng ngôn ngữ. Ghép 5 cặp — trượt là đổi lượt nên ba thanh điểm đều có số.
  await theo('cungMay');
  await trangChu(); await bam(L.nhanh); await cho(700);
  await bam(L.thuong); await cho(400);
  await js(`document.querySelectorAll('.nut-o')[2].click(); true`); await cho(400);
  await js(`document.querySelectorAll('.nut-o')[8].click(); true`); await cho(400);
  await js(`document.querySelector('.btn-primary')?.click(); true`); await cho(1500);
  await js(`document.querySelector('.tv-nut .chinh')?.click(); true`); await cho(3200);
  await ghepCap(js, cho, 5, false);
  await cho(2600); await chupTho('cungMay');

  // 8. THỬ THÁCH HÀNG NGÀY (tối): tấm bốn cửa — luật trong ảnh là luật của ngày chụp
  await theo('thuThach');
  await trangChu(); await js(`document.querySelector('.o-tt')?.click(); true`); await cho(2200); await chupTho('thuThach');

  // 9. THÁCH ĐẤU (sáng): máy chủ thử (Worker) KHÔNG có /api/thach/* (chỉ bản Node) → hộp thư DỰNG SẴN: ghi đè fetch trên mọi
  //    trang nạp sau đây (cảnh cuối, không ảnh hưởng cảnh khác). Cần danh tính khách để taiHop chịu gọi.
  await theo('thachDau');
  await goi('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const now = Date.now(), H = 36e5, n = (name, mat, mau, qg) => ({ name, mat, mau, qg }), L0 = { tim: 0, gio: 0, xem: 0, xao: 0 };
    const den = [
      { ma: 'a1', tu: n('Mia', '🐼', '#3fbf4a', 'US'), soThe: 20, diem: 1840, ms: 52000, luot: 14, vanId: 1, link: false, luc: now - 2 * H, han: now + 20 * H, cuoc: 10000, trang: 'cho', toi: null, luat: L0 },
      { ma: 'a2', tu: n('Leo', '🦁', '#ff9a1f', 'GB'), soThe: 16, diem: 1520, ms: 41000, luot: 11, vanId: 2, link: false, luc: now - 5 * H, han: now + 15 * H, cuoc: 5000, trang: 'cho', toi: null, luat: L0 },
      { ma: 'a3', tu: n('Yuki', '🐰', '#e0457e', 'JP'), soThe: 24, diem: 2210, ms: 66000, luot: 18, vanId: 3, link: false, luc: now - 8 * H, han: now + 10 * H, cuoc: 20000, trang: 'cho', toi: null, luat: L0 },
      { ma: 'a4', tu: n('Noah', '🐨', '#2b7bd6', 'CA'), soThe: 16, diem: 1300, ms: 45000, luot: 12, vanId: 4, link: false, luc: now - 26 * H, han: now - 2 * H, cuoc: 5000, trang: 'xong', toi: { diem: 1610, ms: 39000, luot: 10, ket: 1, vanId: 5 } },
      { ma: 'a5', tu: n('Ana', '🐱', '#9b5de5', 'BR'), soThe: 20, diem: 1700, ms: 50000, luot: 13, vanId: 6, link: false, luc: now - 50 * H, han: now - 20 * H, cuoc: 10000, trang: 'xong', toi: { diem: 1950, ms: 47000, luot: 12, ket: 1, vanId: 7 } },
      { ma: 'a6', tu: n('Kai', '🐯', '#f15bb5', 'DE'), soThe: 12, diem: 1210, ms: 30000, luot: 8, vanId: 8, link: false, luc: now - 80 * H, han: now - 40 * H, cuoc: 2000, trang: 'xong', toi: { diem: 1100, ms: 33000, luot: 9, ket: -1, vanId: 9 } },
    ];
    const f0 = window.fetch.bind(window);
    window.fetch = (u, o) => { const s = String((u && u.url) || u);
      if (!s.includes('/api/thach/')) return f0(u, o);
      return Promise.resolve(new Response(JSON.stringify(s.includes('/hop') ? { di: [], den, daDung: 0 } : {}), { status: 200, headers: { 'Content-Type': 'application/json' } })); };
  })()` });
  await js(`(() => { const s = JSON.parse(localStorage.getItem('mm.v2') || '{}'); s.khach = s.khach || { id: 'anhstorekhach0000000000x' }; localStorage.setItem('mm.v2', JSON.stringify(s));
    localStorage.setItem('mm.thachPopup', JSON.stringify(['a1', 'a2', 'a3'])); return true; })()`);   // không bật tấm "X thách bạn" (ThachBao) che hộp thư
  await trangChu(); await bam(L.online); await cho(1500);
  // Có lời mời đang chờ thì app tự mở tab Thách đấu (MenuScreen moOnline); bấm tab theo CHỮ cho chắc — `.thach` là lớp nút
  // kiểu thạch dùng khắp app (nút Danh hiệu trên thanh đầu cũng có), đừng chọn theo lớp.
  await bam(L.thd); await cho(2500);
  await chupTho('thachDau');
  await js(`location.href = location.origin + '/privacy.html'; true`); await cho(1200);
  await js(`(() => { localStorage.removeItem('mm.online'); return true; })()`);

  // Ghép: thay cả tài liệu bằng khuôn rồi chụp đúng khung — đổi sang cỡ KHUNG ẢNH RA (màn app đã chụp ở cỡ iPhone 15 Pro Max)
  await doiKhung();
  const { result: { frameTree } } = await goi('Page.getFrameTree');
  for (const [i, c] of CANH.entries()) {
    await goi('Page.navigate', { url: 'about:blank' }); await cho(300);
    await goi('Page.setDocumentContent', { frameId: frameTree.frame.id, html: khuon(c, chu[c.id], tho[c.id], lang) });
    // display=block + stylesheet nạp chậm: fonts.ready trả về TRƯỚC khi phông bắt đầu tải → ảnh mất chữ.
    // Chờ stylesheet, rồi nạp hẳn hai phông với đúng chữ cần vẽ (CJK/Thái rơi về Noto của máy).
    await js(`(async () => {
      const l = document.querySelector('link[rel=stylesheet]');
      if (!l.sheet) await new Promise((r) => { l.onload = r; l.onerror = r; setTimeout(r, 8000); });
      const t = document.querySelector('.cap').textContent;
      await Promise.all([document.fonts.load('900 40px Grandstander', t), document.fonts.load('700 20px "Be Vietnam Pro"', t)]);
      await document.fonts.ready;
      window.__coChu?.();   // co lại theo phông thật
      await Promise.all([...document.images].map((i) => i.decode()));
      return true; })()`);
    await cho(300);
    await chup(`${String(i + 1).padStart(2, '0')}-${c.id}`);
  }
}
