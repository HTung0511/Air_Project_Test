import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * Theo dõi tiêu điểm hiện tại đến từ bàn phím (Tab) hay từ chuột/chạm.
 * Không dùng :focus-visible vì trình duyệt bật nó ngay khi nhấn phím bất kỳ.
 * - Người dùng bàn phím (Tab tới nút): Space/Enter kích hoạt đúng nút đó.
 * - Người thuyết trình vừa bấm chuột: Space vẫn là phím “mở/ẩn thực tế”.
 */
let lastInput: 'pointer' | 'key' = 'pointer';
let focusByKey = false;
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    () => {
      lastInput = 'pointer';
      focusByKey = false;
    },
    true,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Tab') lastInput = 'key';
    },
    true,
  );
  window.addEventListener(
    'focusin',
    () => {
      focusByKey = lastInput === 'key';
    },
    true,
  );
}
export const focusedByKeyboard = (): boolean => focusByKey;

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Nội suy mượt một mảng số tới giá trị đích (dùng cho chiều cao trụ/cột, vị trí con trỏ).
 * - Chỉ nội suy VỊ TRÍ hình học; nhãn số luôn hiển thị giá trị thật ngay lập tức.
 * - null ↔ số: nhảy tức thời (không trượt từ dữ liệu cũ sang dữ liệu thiếu hay ngược lại).
 * - prefers-reduced-motion: nhảy tức thời.
 */
export function useTweenArray(targets: (number | null)[], ms = 420): (number | null)[] {
  const [vals, setVals] = useState<(number | null)[]>(targets);
  const cur = useRef<(number | null)[]>(targets);
  const raf = useRef(0);
  const key = targets.map((v) => (v === null ? 'n' : v.toFixed(3))).join('|');

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    if (prefersReducedMotion()) {
      cur.current = targets;
      setVals(targets);
      return;
    }
    const from = cur.current;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      const next = targets.map((t, i) => {
        const f = from[i];
        if (t === null) return null;
        if (f === null || f === undefined) return t;
        return f + (t - f) * e;
      });
      cur.current = next;
      setVals(next);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ms]);

  // Đồng bộ null ngay trong lần render hiện tại để không bao giờ vẽ lại số cũ khi dữ liệu thiếu/đang ẩn
  return targets.map((t, i) => (t === null ? null : vals[i] ?? t));
}

/** Đo chiều rộng thực của phần tử để vẽ SVG theo điểm ảnh (không co méo chữ). */
export function useWidth<T extends HTMLElement>(fallback = 760): [RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setW(Math.max(280, Math.floor(el.getBoundingClientRect().width)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export const SVG_FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif';

let ctx: CanvasRenderingContext2D | null = null;
const cache = new Map<string, number>();
/** Đo bề rộng chữ để xếp nhãn tránh chồng lấn. */
export function textWidth(text: string, size: number, weight = 400): number {
  const k = `${weight}|${size}|${text}`;
  const hit = cache.get(k);
  if (hit !== undefined) return hit;
  let w = text.length * size * 0.58;
  try {
    if (!ctx) ctx = document.createElement('canvas').getContext('2d');
    if (ctx) {
      ctx.font = `${weight} ${size}px ${SVG_FONT}`;
      w = ctx.measureText(text).width;
    }
  } catch {
    /* giữ ước lượng */
  }
  cache.set(k, w);
  return w;
}

/**
 * Xếp các nhãn trên một hàng: giữ gần vị trí thật, đẩy tách khi chồng nhau, không tràn khỏi [min, max].
 * Trả về tâm nhãn theo đúng thứ tự đầu vào.
 */
export function layoutRow(items: { x: number; w: number }[], min: number, max: number, gap = 8): number[] {
  const idx = items.map((_, i) => i).sort((a, b) => items[a].x - items[b].x);
  const c = idx.map((i) => Math.min(max - items[i].w / 2, Math.max(min + items[i].w / 2, items[i].x)));
  const w = idx.map((i) => items[i].w);
  for (let it = 0; it < 12; it++) {
    let moved = false;
    for (let k = 0; k < c.length - 1; k++) {
      const need = (w[k] + w[k + 1]) / 2 + gap;
      const d = need - (c[k + 1] - c[k]);
      if (d > 0.01) {
        c[k] -= d / 2;
        c[k + 1] += d / 2;
        moved = true;
      }
    }
    // kẹp biên rồi dồn lại
    for (let k = 0; k < c.length; k++) {
      const lo = k === 0 ? min + w[k] / 2 : c[k - 1] + (w[k - 1] + w[k]) / 2 + gap;
      if (c[k] < lo) c[k] = lo;
    }
    for (let k = c.length - 1; k >= 0; k--) {
      const hi = k === c.length - 1 ? max - w[k] / 2 : c[k + 1] - (w[k + 1] + w[k]) / 2 - gap;
      if (c[k] > hi) c[k] = hi;
    }
    if (!moved) break;
  }
  const out: number[] = new Array(items.length);
  idx.forEach((orig, k) => (out[orig] = c[k]));
  return out;
}
