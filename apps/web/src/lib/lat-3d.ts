/**
 * LẬT LÁ BẰNG THREE.JS (THỬ — chỉ bật trong debug, 30.11.2026; bản chạy thử chủ dự án xem:
 * https://claude.ai/artifact/MPCEutHhQ36DEbEUa1C33F).
 *
 * Lá ĐỨNG YÊN vẫn là HTML (CardTile). Lá ĐANG LẬT: CardTile ẩn `.inner` của nó, module này dựng một khối 3D đúng chỗ, đúng cỡ
 * — mặt lưng / mặt ngửa CHÉP từ chính lá HTML (dải màu + hoạ tiết của mặt lưng, nền + viền + emoji/chữ của mặt ngửa) —
 * nhấc lên, xoay, cạnh dày thật, bóng đổ xuống bàn, rồi đáp xuống và trả lại lá HTML.
 *
 *  - MỘT khung vẽ WebGL phủ cả màn (`pointer-events: none`), chỉ vẽ khi có lá đang lật — bàn đứng yên tốn 0.
 *  - Mặt lá KHÔNG chiếu đèn (chủ dự án: "lúc lật bài hơi bị lóa") — màu y lá HTML, chỉ tối nhẹ khi nghiêng. Cạnh có đèn.
 *  - Hình vẽ ĐÚNG tỉ lệ lá HTML (chủ dự án: "icon bị phóng to… như rời khỏi lá bài") — đo chỗ emoji thật trên lá.
 *  - Máy không có WebGL / bật "giảm chuyển động": `coTheLat3D()` = false, CardTile lật kiểu cũ.
 */
import * as THREE from 'three';

const LAT_MS = 420;
const DAY = 2.5;          // tổng bề dày (px) — cùng --day-la 1,25 px mỗi mặt
const NHAC = 18;          // nhấc lên bao nhiêu lúc giữa cú lật
const PHAN_GIAI = 2;      // ảnh mặt lá vẽ ở 2× cỡ lá cho nét

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let cam: THREE.PerspectiveCamera;
let matCanh: THREE.MeshStandardMaterial;
let den: THREE.DirectionalLight;
let khung: HTMLCanvasElement;
let dangLat = 0;
let hong = false;

export function coTheLat3D(): boolean {
  if (hong || typeof document === 'undefined') return false;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return dung() !== null;
}

function dung(): THREE.WebGLRenderer | null {
  if (renderer) return renderer;
  try {
    khung = document.createElement('canvas');
    khung.className = 'lat-3d';
    khung.setAttribute('aria-hidden', 'true');
    Object.assign(khung.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: '40' });
    renderer = new THREE.WebGLRenderer({ canvas: khung, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(35, 1, 1, 6000);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8090b0, 0.65));
    den = new THREE.DirectionalLight(0xffffff, 0.55);
    den.castShadow = true;
    // Ảnh bóng DỒN quanh lá đang lật (đặt lại mỗi lần lật, xem `dungBong`) — trải cả màn thì mỗi điểm bóng to, vỡ thành ô
    den.shadow.mapSize.set(1024, 1024);
    den.shadow.bias = -0.0004;
    den.shadow.normalBias = 0.6;
    scene.add(den, den.target);
    const bong = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ opacity: 0.25 }));
    bong.position.z = -1;
    bong.receiveShadow = true;
    scene.add(bong);
    matCanh = new THREE.MeshStandardMaterial({ color: 0xebe5d8, roughness: 0.7 });
    khung.addEventListener('webglcontextlost', () => { hong = true; khung.remove(); });
    return renderer;
  } catch {
    hong = true;
    renderer = null;
    return null;
  }
}

function coKhung(): void {
  const w = innerWidth, h = innerHeight;
  renderer!.setSize(w, h, false);
  cam.aspect = w / h;
  const d = (h / 2) / Math.tan(THREE.MathUtils.degToRad(17.5));
  cam.position.set(0, 0, d);
  cam.lookAt(0, 0, 0);
  // TẦM NHÌN ÔM SÁT MẶT BÀN (30.11.2026, chủ dự án: "nháy nháy nhằng nhằng như ti vi đời cũ"): near 1 / far 6000 làm bộ
  // đệm chiều sâu ở khoảng cách ~1300px chỉ phân biệt được ~0,1 đơn vị, mà mặt hình cách mặt khối 0,02 → GPU điện thoại
  // lúc vẽ mặt này lúc vẽ mặt kia (z-fighting). Lá chỉ nhấc tối đa ~20px nên ±300 quanh mặt bàn là thừa.
  cam.near = Math.max(1, d - 300);
  cam.far = d + 300;
  cam.updateProjectionMatrix();
  const toi = document.documentElement.dataset.theme === 'dark';
  matCanh.color.set(toi ? 0xbdb5a8 : 0xebe5d8);
}

/** Đèn + ảnh bóng ôm sát lá đang lật (tâm x, y; cỡ lá d) — bóng nét, không vỡ ô. */
function dungBong(x: number, y: number, d: number): void {
  den.target.position.set(x, y, 0);
  den.position.set(x - 150, y + 220, 600);
  const k = d * 1.6;
  Object.assign(den.shadow.camera, { left: -k, right: k, top: k, bottom: -k, near: 100, far: 1200 });
  den.shadow.camera.updateProjectionMatrix();
}

function boGoc(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** "linear-gradient(162deg, rgb(..), rgb(..) 56%, rgb(..))" → tô lên canvas; không đọc được thì để màu nền. */
function toGradient(g: CanvasRenderingContext2D, css: string, w: number, h: number): boolean {
  const m = css.match(/linear-gradient\((.*)\)\s*$/);
  if (!m) return false;
  const phan = m[1]!.split(/,(?![^(]*\))/).map((s) => s.trim());
  let goc = 180;
  if (/deg$/.test(phan[0]!)) goc = parseFloat(phan.shift()!);
  const a = THREE.MathUtils.degToRad(goc - 90);
  const dai = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
  const gr = g.createLinearGradient(w / 2 - Math.cos(a) * dai / 2, h / 2 - Math.sin(a) * dai / 2, w / 2 + Math.cos(a) * dai / 2, h / 2 + Math.sin(a) * dai / 2);
  phan.forEach((p, i) => {
    const mm = p.match(/^(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)\s*([\d.]+%)?/i);
    if (mm) gr.addColorStop(mm[2] ? parseFloat(mm[2]) / 100 : i / Math.max(1, phan.length - 1), mm[1]!);
  });
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  return true;
}

/**
 * "radial-gradient(110% 80% at 50% 35%, rgb(..), rgb(..) 85%)" → tô elip lên canvas (30.11.2026: mặt ngửa dùng dải TRÒN —
 * trước chỉ đọc dải thẳng nên mặt ngửa 3D rơi về nền trắng, giao diện tối lộ rõ "mặt bị trắng một lúc").
 */
function toRadial(g: CanvasRenderingContext2D, css: string, w: number, h: number): boolean {
  const m = css.match(/radial-gradient\((.*)\)\s*$/);
  if (!m) return false;
  const phan = tachLop(m[1]!);
  let rx = w * 0.71, ry = h * 0.71, cx = w / 2, cy = h / 2;
  if (!/^(rgba?\(|#)/i.test(phan[0]!)) {
    const dau = phan.shift()!;
    const [hinh = '', tam = ''] = dau.split(/\s+at\s+/);
    const kt = hinh.trim().split(/\s+/).filter((x) => /^[\d.]+(%|px)$/.test(x));
    const doi = (x: string, goc: number): number => (x.endsWith('%') ? (parseFloat(x) / 100) * goc : parseFloat(x));
    if (kt[0]) { rx = doi(kt[0], w); ry = kt[1] ? doi(kt[1], h) : rx; }
    const [tx = '50%', ty = '50%'] = tam.trim().split(/\s+/);
    if (tam) { cx = doi(tx, w); cy = doi(ty, h); }
  }
  g.save();
  g.translate(cx, cy);
  g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  phan.forEach((p, i) => {
    const mm = p.match(/^(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)\s*([\d.]+%)?/i);
    if (mm) gr.addColorStop(mm[2] ? Math.min(1, parseFloat(mm[2]) / 100) : i / Math.max(1, phan.length - 1), mm[1]!);
  });
  g.fillStyle = gr;
  g.fillRect(-cx, -cy * (rx / ry), w, h * (rx / ry));
  g.restore();
  return true;
}

const anhCache = new Map<string, Promise<HTMLImageElement | null>>();
function napAnh(url: string): Promise<HTMLImageElement | null> {
  if (!anhCache.has(url)) anhCache.set(url, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; }));
  return anhCache.get(url)!;
}

/** Tách danh sách CSS theo dấu phẩy NGOÀI ngoặc ("url(a), linear-gradient(x, y)" → 2 phần). */
const tachLop = (v: string): string[] => {
  const ra: string[] = []; let sau = 0, tu = 0;
  for (let i = 0; i < v.length; i++) { const c = v[i]; if (c === '(') sau++; else if (c === ')') sau--; else if (c === ',' && sau === 0) { ra.push(v.slice(tu, i).trim()); tu = i + 1; } }
  ra.push(v.slice(tu).trim());
  return ra.filter(Boolean);
};
/** "39.5% auto" / "100% 100%" / "auto" / "cover" / "contain" → cỡ vẽ (px) của ảnh `anh` trong hộp w × h. */
function coAnh(css: string, anh: HTMLImageElement, w: number, h: number): [number, number] {
  const tl = (anh.naturalWidth || w) / (anh.naturalHeight || h);
  if (css === 'cover') { const k = Math.max(w / (anh.naturalWidth || w), h / (anh.naturalHeight || h)); return [anh.naturalWidth * k, anh.naturalHeight * k]; }
  if (css === 'contain') { const k = Math.min(w / (anh.naturalWidth || w), h / (anh.naturalHeight || h)); return [anh.naturalWidth * k, anh.naturalHeight * k]; }
  const [a = 'auto', b = 'auto'] = css.split(/\s+/);
  const doi = (x: string, goc: number): number | null => (x === 'auto' ? null : x.endsWith('%') ? (parseFloat(x) / 100) * goc : parseFloat(x));
  let cw = doi(a, w), ch = doi(b, h);
  if (cw === null && ch === null) { cw = anh.naturalWidth || w; ch = anh.naturalHeight || h; }
  else if (cw === null) cw = ch! * tl;
  else if (ch === null) ch = cw / tl;
  return [cw, ch!];
}
/** Vẽ MỌI lớp nền của một phần tử (hoặc ::before): dải màu tuyến tính + ảnh url() đúng cỡ/vị trí, lớp DƯỚI vẽ trước. */
async function veNen(g: CanvasRenderingContext2D, cs: CSSStyleDeclaration, w: number, h: number): Promise<void> {
  const anhs = tachLop(cs.backgroundImage === 'none' ? '' : cs.backgroundImage);
  const cos = tachLop(cs.backgroundSize), vts = tachLop(cs.backgroundPosition);
  for (let i = anhs.length - 1; i >= 0; i--) {
    const l = anhs[i]!;
    if (/^linear-gradient/.test(l)) { toGradient(g, l, w, h); continue; }
    if (/^radial-gradient/.test(l)) { toRadial(g, l, w, h); continue; }
    const url = l.match(/^url\("?(.*?)"?\)$/)?.[1];
    if (!url) continue;
    const anh = await napAnh(url);
    if (!anh) continue;
    const [cw, ch] = coAnh(cos[i % cos.length] ?? 'auto', anh, w, h);
    const [px = '0%', py = '0%'] = (vts[i % vts.length] ?? '0% 0%').split(/\s+/);
    const x = px.endsWith('%') ? (w - cw) * parseFloat(px) / 100 : parseFloat(px);
    const y = py.endsWith('%') ? (h - ch) * parseFloat(py) / 100 : parseFloat(py);
    g.drawImage(anh, x, y, cw, ch);
  }
}

/** Chép MỘT mặt lá HTML lên canvas (màu nền, mọi lớp nền, hoạ tiết ::before, viền, emoji/chữ) đúng tỉ lệ. */
async function chepMat(mat: HTMLElement, w: number, h: number): Promise<THREE.CanvasTexture> {
  const c = document.createElement('canvas');
  c.width = Math.round(w * PHAN_GIAI); c.height = Math.round(h * PHAN_GIAI);
  const g = c.getContext('2d')!;
  g.scale(PHAN_GIAI, PHAN_GIAI);
  const cs = getComputedStyle(mat);
  const r = parseFloat(cs.borderTopLeftRadius) || 12;
  boGoc(g, 0, 0, w, h, r); g.clip();
  // Màu nền dự phòng: màu nền thật, không có thì màu ĐẦU TIÊN trong dải nền — KHÔNG trắng (giao diện tối lộ ngay)
  const mauDau = cs.backgroundImage.match(/rgba?\([^)]*\)/)?.[0];
  g.fillStyle = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : (mauDau ?? '#fff');
  g.fillRect(0, 0, w, h);
  await veNen(g, cs, w, h);
  // Hoạ tiết mặt lưng ở ::before (card-backs.css: ảnh nền SVG 100% × 100%, mờ 92%)
  const tr = getComputedStyle(mat, '::before');
  // Skin Kẹo TẮT lớp này (keo-la.css: display none) — lớp ẩn thì không vẽ
  if (tr.content !== 'none' && tr.display !== 'none' && tr.visibility !== 'hidden' && tr.backgroundImage !== 'none') {
    g.globalAlpha = parseFloat(tr.opacity) || 1;
    await veNen(g, tr, w, h);
    g.globalAlpha = 1;
  }
  // Emoji (ảnh) hoặc chữ — vẽ đúng CHỖ + CỠ như trên lá thật
  const q = mat.getBoundingClientRect();
  const img = mat.querySelector<HTMLImageElement>('img.emoji:not(.cho)');
  if (img?.complete && img.naturalWidth) {
    const b = img.getBoundingClientRect();
    g.drawImage(img, b.left - q.left, b.top - q.top, b.width, b.height);
  } else {
    const chu = (mat.textContent ?? '').trim();
    if (chu) {
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      g.fillStyle = cs.color; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(chu, w / 2, h / 2);
    }
  }
  // Viền
  const bw = parseFloat(cs.borderTopWidth) || 0;
  if (bw > 0) { g.lineWidth = bw * 2; g.strokeStyle = cs.borderTopColor; boGoc(g, 0, 0, w, h, r); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Vật liệu mặt lá: không chiếu đèn + ưu tiên chiều sâu (polygonOffset) — luôn thắng mặt khối ngay dưới, không nháy. */
function matMat(map: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

function hinhBo(W: number, H: number, R: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-W / 2 + R, -H / 2); s.lineTo(W / 2 - R, -H / 2); s.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R);
  s.lineTo(W / 2, H / 2 - R); s.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2); s.lineTo(-W / 2 + R, H / 2);
  s.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R); s.lineTo(-W / 2, -H / 2 + R); s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2);
  return s;
}

/**
 * Lật lá `la` (nút `.card` của CardTile) sang `lenNgua`. CardTile đã ẩn `.inner` trước khi gọi; `xong` chạy khi đáp xuống
 * (hoặc ngay nếu hỏng giữa chừng — không bao giờ để lá biến mất).
 */
export async function lat3D(la: HTMLElement, lenNgua: boolean): Promise<void> {
  if (!dung()) return;
  const lung = la.querySelector<HTMLElement>('.face.back');
  const ngua = la.querySelector<HTMLElement>('.face.front');
  if (!lung || !ngua) return;
  const q = la.getBoundingClientRect();
  if (q.width < 4 || q.height < 4) return;
  const W = q.width, H = q.height, R = parseFloat(getComputedStyle(lung).borderTopLeftRadius) || 12;
  const [tL, tN] = await Promise.all([chepMat(lung, W, H), chepMat(ngua, W, H)]);
  if (!khung.isConnected) document.body.appendChild(khung);
  coKhung();
  const hinh = hinhBo(W, H, R);
  const uv = (geo: THREE.BufferGeometry): void => {
    const p = geo.attributes.position!, u = geo.attributes.uv!;
    for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + W / 2) / W, (p.getY(i) + H / 2) / H);
  };
  const vat = Math.min(0.4, DAY * 0.2);
  const than = new THREE.Mesh(new THREE.ExtrudeGeometry(hinh, { depth: DAY, bevelEnabled: true, bevelThickness: vat, bevelSize: vat, bevelSegments: 2, curveSegments: 10 }), matCanh);
  than.position.z = -DAY / 2; than.castShadow = true;
  const gL = new THREE.ShapeGeometry(hinh, 10); uv(gL);
  const mL = new THREE.Mesh(gL, matMat(tL)); mL.position.z = DAY / 2 + vat + 0.12;
  const gN = new THREE.ShapeGeometry(hinh, 10); uv(gN);
  const mN = new THREE.Mesh(gN, matMat(tN)); mN.rotation.y = Math.PI; mN.position.z = -DAY / 2 - vat - 0.12;
  const nhom = new THREE.Group();
  nhom.add(than, mL, mN);
  nhom.position.set(q.left + W / 2 - innerWidth / 2, -(q.top + H / 2 - innerHeight / 2), 0);
  dungBong(nhom.position.x, nhom.position.y, Math.max(W, H));
  scene.add(nhom);
  dangLat++;
  await new Promise<void>((ok) => {
    const t0 = performance.now(), tu = lenNgua ? 0 : Math.PI, den = lenNgua ? Math.PI : 0;
    const buoc = (): void => {
      const k = Math.min(1, (performance.now() - t0) / LAT_MS);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      nhom.rotation.y = tu + (den - tu) * e;
      const nhac = Math.sin(Math.PI * k);
      nhom.position.z = nhac * NHAC; nhom.rotation.x = -nhac * 0.08;
      const toi = 1 - 0.22 * (1 - Math.abs(Math.cos(nhom.rotation.y)));
      (mL.material as THREE.MeshBasicMaterial).color.setScalar(toi);
      (mN.material as THREE.MeshBasicMaterial).color.setScalar(toi);
      renderer!.render(scene, cam);
      if (k < 1) requestAnimationFrame(buoc); else ok();
    };
    requestAnimationFrame(buoc);
  });
  scene.remove(nhom);
  than.geometry.dispose(); gL.dispose(); gN.dispose(); tL.dispose(); tN.dispose();
  (mL.material as THREE.Material).dispose(); (mN.material as THREE.Material).dispose();
  if (--dangLat === 0) { renderer!.render(scene, cam); renderer!.clear(); }
}
