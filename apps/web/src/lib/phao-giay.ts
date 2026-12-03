/**
 * PHÁO GIẤY (02.12.2026, mockup duyệt https://claude.ai/artifact/BKqw1dTzfwv8mhkts2Gp9M — kết quả lượt Thử thách): `n` mảnh giấy
 * màu rơi từ mép trên màn hình, xoay, tự gỡ khi xong. Phần tử `position: fixed` gắn <body>. Giảm chuyển động: không làm gì.
 */
const MAU = ['#ffc93c', '#3fbf4a', '#2f7bf6', '#ef4b5f', '#ff8a1f', '#b06cff'];
export function phaoGiay(n: number, ms = 1800): void {
  if (typeof document === 'undefined' || !document.body.animate) return;
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch { /* bỏ qua */ }
  const w = window.innerWidth, h = window.innerHeight;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i');
    e.setAttribute('aria-hidden', 'true');
    e.style.cssText = `position:fixed;top:-20px;left:${Math.random() * w}px;width:9px;height:14px;border-radius:2px;z-index:9999;pointer-events:none;background:${MAU[i % MAU.length]}`;
    document.body.appendChild(e);
    const a = e.animate(
      [{ transform: 'translateY(0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${(Math.random() - 0.5) * 90}px, ${h + 40}px) rotate(${(Math.random() - 0.5) * 720}deg)`, opacity: 0.9 }],
      { duration: ms * (0.7 + Math.random() * 0.6), delay: Math.random() * 400, easing: 'cubic-bezier(.2,.6,.4,1)' }
    );
    a.onfinish = () => e.remove();
    a.oncancel = () => e.remove();
  }
}
