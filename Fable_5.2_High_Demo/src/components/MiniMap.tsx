import { useMemo } from 'react';
import { BUCKETS, CITIES, bucketOf, fmtDate, mix, type MapMode } from '../data/aqi';
import { focusedByKeyboard, textWidth, useTweenArray } from '../hooks';

/* Khung vẽ: phép chiếu kinh–vĩ độ phẳng, nén trục Bắc–Nam để tạo mặt đất nghiêng (2,5D). */
const VB_W = 470;
const VB_H = 372;
const SX = 15;
const SY = 10.2;
const PADX = 14;
const TOP = 46;
const DEPTH = 10; // bề dày khối bản đồ
const R = 9; // bán kính trụ
const RY = 4;
const K = 0.155; // px trên 1 điểm AQI (tuyến tính, chỉ để so sánh tương đối)

/*
 * Cụm 5 thành phố phía Bắc rất sát nhau ở tỉ lệ mini map (Delhi–Gurugram chỉ ~30 km ≈ 3 px).
 * Chân trụ được dịch nhẹ theo sơ đồ để trụ, số và nhãn không che nhau:
 * Delhi dịch gần 2° về phía đông; các thành phố khác dưới 1°. Thứ tự Bắc–Nam, Đông–Tây giữa các thành phố được giữ nguyên.
 */
const NUDGE: Record<string, [number, number]> = {
  Delhi: [29, -8],
  Gurugram: [3, 0],
  Amritsar: [-14, -4],
  Jaipur: [-2, 12],
  Lucknow: [10, 6],
  Hyderabad: [7, -4],
  Bengaluru: [-5, 2],
  Chennai: [5, 0],
};

const proj = (lat: number, lon: number) => ({ x: PADX + (lon - 68) * SX, y: TOP + (37.2 - lat) * SY });

/* Đường viền khái quát lãnh thổ Ấn Độ (lat, lon) — lấy từ Demo-Carbon, vẽ offline. */
const OUTLINE: Array<[number, number]> = [
  [37.0, 74.6], [35.5, 76.9], [34.3, 78.9], [32.7, 79.4], [31.0, 79.8],
  [30.2, 81.0], [28.2, 81.0], [27.5, 83.9], [26.8, 88.1], [27.9, 88.7],
  [27.2, 89.0], [26.8, 92.1], [27.9, 93.5], [29.2, 96.1], [27.7, 97.1],
  [25.6, 95.1], [23.9, 93.3], [22.0, 92.6], [23.8, 91.2], [25.2, 89.8],
  [26.2, 88.2], [24.5, 88.8], [22.2, 89.0], [21.6, 87.5], [20.2, 86.7],
  [19.3, 85.0], [17.7, 83.3], [16.3, 81.8], [15.5, 80.1], [13.1, 80.3],
  [11.4, 79.8], [10.3, 79.9], [9.3, 79.1], [8.1, 77.5], [9.9, 76.2],
  [11.9, 75.3], [14.8, 74.1], [17.9, 73.0], [19.1, 72.8], [21.1, 72.6],
  [20.7, 70.9], [22.3, 69.0], [23.7, 68.4], [24.4, 71.1], [26.8, 69.5],
  [28.0, 70.7], [30.0, 73.9], [31.6, 74.5], [32.9, 74.7], [34.6, 73.9],
  [36.0, 74.1],
];

function smoothPath(): string {
  const pts = OUTLINE.map(([la, lo]) => proj(la, lo));
  const n = pts.length;
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${m0.x.toFixed(1)} ${m0.y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % n]);
    d += ` Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${m.x.toFixed(1)} ${m.y.toFixed(1)}`;
  }
  return d + 'Z';
}
const INDIA = smoothPath();

const POS = CITIES.map((c) => {
  const p = proj(c.lat, c.lon);
  const n = NUDGE[c.id] ?? [0, 0];
  return { x: p.x + n[0], y: p.y + n[1] };
});
const DRAW_ORDER = CITIES.map((_, i) => i).sort((a, b) => POS[a].y - POS[b].y);

const MODE_META: Record<MapMode, { short: string; caption: (t: string, t1: string) => string }> = {
  aqi_t: { short: 'AQI ngày t', caption: (t) => `AQI quan sát · ngày t = ${fmtDate(t)}` },
  pred_l3: { short: 'Dự báo L3', caption: (_t, t1) => `Dự báo L3 (làm tròn) · ngày t+1 = ${fmtDate(t1)}` },
  actual_t1: { short: 'Thực tế', caption: (_t, t1) => `AQI thực tế · ngày t+1 = ${fmtDate(t1)}` },
};

interface Props {
  values: (number | null)[];
  mode: MapMode;
  onMode: (m: MapMode) => void;
  selected: string;
  onSelect: (id: string) => void;
  revealed: boolean;
  t: string;
  t1: string;
}

export function MiniMap({ values, mode, onMode, selected, onSelect, revealed, t, t1 }: Props) {
  const heights = useMemo(() => values.map((v) => (v === null ? null : Math.max(2, v * K))), [values]);
  const tween = useTweenArray(heights, 460);
  const selIdx = Math.max(0, CITIES.findIndex((c) => c.id === selected));
  const sel = POS[selIdx];

  return (
    <section className="panel p-3 sm:p-4 flex flex-col" aria-label="Mini map 8 thành phố">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-bold text-slate-800 leading-tight shrink-0">8 thành phố</h2>
        <p className="text-[12.5px] text-slate-600 tnum text-right" data-testid="map-caption">
          {MODE_META[mode].caption(t, t1)}
        </p>
      </div>
      <div role="radiogroup" aria-label="Giá trị hiển thị trên bản đồ" className="grid grid-cols-3 rounded-xl bg-slate-100/80 p-0.5 gap-0.5 mt-2">
        {(['aqi_t', 'pred_l3', 'actual_t1'] as MapMode[]).map((m) => {
          const locked = m === 'actual_t1' && !revealed;
          const on = mode === m;
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={locked}
              data-testid={`map-mode-${m}`}
              title={locked ? 'Mở thực tế để xem' : undefined}
              onClick={() => !locked && onMode(m)}
              className={`px-1.5 py-1.5 rounded-[10px] text-[12.5px] font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.97] ${
                on
                  ? 'bg-white text-indigo-800 shadow-[0_1px_3px_rgba(31,41,55,0.14)]'
                  : locked
                    ? 'text-slate-500 cursor-not-allowed'
                    : 'text-slate-600 hover:text-slate-900 cursor-pointer'
              }`}
            >
              {MODE_META[m].short}
              {locked && <span className="font-normal"> (ẩn)</span>}
            </button>
          );
        })}
      </div>

      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full h-auto mt-1 select-none" role="group" aria-label="Bản đồ Ấn Độ 2,5D với 8 trụ AQI">
        <defs>
          <linearGradient id="land" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f7f9f6" />
            <stop offset="1" stopColor="#e7eee9" />
          </linearGradient>
          {BUCKETS.map((b) => (
            <linearGradient key={b.key} id={`cyl-${b.key}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor={mix(b.color, '#ffffff', 0.28)} />
              <stop offset="0.5" stopColor={b.color} />
              <stop offset="1" stopColor={mix(b.color, '#000000', 0.22)} />
            </linearGradient>
          ))}
          <filter id="soft" x="-20%" y="-20%" width="140%" height="160%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        {/* Khối bản đồ: bóng đổ, thành bên, mặt trên */}
        <path d={INDIA} transform={`translate(5 ${DEPTH + 12})`} fill="#64748b" opacity="0.16" filter="url(#soft)" />
        {[10, 8, 6, 4, 2].map((dy) => (
          <path key={dy} d={INDIA} transform={`translate(0 ${dy})`} fill="#bfcbc5" stroke="#bfcbc5" strokeWidth="1" />
        ))}
        <path d={INDIA} fill="url(#land)" stroke="#cdd8d2" strokeWidth="1.2" strokeLinejoin="round" />

        {/* Vòng chọn: trượt mượt giữa các chân trụ; tách khỏi màu và chiều cao AQI */}
        <g className="ring-glide" style={{ transform: `translate(${sel.x}px, ${sel.y}px)` }} data-testid="map-ring" data-city={selected}>
          <ellipse key={selected} className="anim-ripple" rx="21" ry="9.5" fill="none" stroke="#4654c9" strokeWidth="1.2" />
          <ellipse rx="21" ry="9.5" fill="#4654c9" fillOpacity="0.15" stroke="#4654c9" strokeOpacity="0.5" strokeWidth="1.4" />
        </g>

        {DRAW_ORDER.map((i) => {
          const c = CITIES[i];
          const p = POS[i];
          const v = values[i];
          const h = tween[i];
          const isSel = c.id === selected;
          const missing = v === null || h === null;
          const top = missing ? p.y : p.y - (h as number);
          const b = missing ? null : bucketOf(v as number);
          const label = missing ? 'thiếu' : String(Math.round(v as number));
          const lw = textWidth(label, 13, 700) + 10;
          const labelY = top - RY - 6;
          return (
            <g
              key={c.id}
              role="button"
              tabIndex={0}
              className="city-hit cursor-pointer"
              aria-pressed={isSel}
              aria-label={`${c.num}. ${c.name}: ${missing ? 'thiếu dữ liệu' : label}`}
              data-testid={`map-city-${c.num}`}
              data-missing={missing ? '1' : '0'}
              onClick={() => onSelect(c.id)}
              onKeyDown={(e) => {
                // Chỉ nhận Enter/Space khi trụ được chọn bằng bàn phím; nếu vừa bấm chuột thì Space vẫn là “mở thực tế”
                if ((e.key === 'Enter' || e.key === ' ') && focusedByKeyboard()) {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelect(c.id);
                }
              }}
            >
              <rect x={p.x - 16} y={labelY - 16} width="32" height={p.y + RY + 22 - (labelY - 16)} fill="transparent" />
              {!missing && <ellipse cx={p.x + 5} cy={p.y + 2} rx={R + 3} ry={RY + 1} fill="#334155" opacity="0.14" />}
              {missing ? (
                <ellipse cx={p.x} cy={p.y} rx={R} ry={RY} fill="#ffffff" stroke="#64748b" strokeWidth="1.3" strokeDasharray="2.5 2.5" />
              ) : (
                <g style={isSel ? { filter: 'drop-shadow(0 0 4px rgba(70,84,201,0.55))' } : undefined}>
                  <path
                    d={`M${p.x - R} ${top} L${p.x - R} ${p.y} A${R} ${RY} 0 0 0 ${p.x + R} ${p.y} L${p.x + R} ${top} Z`}
                    fill={`url(#cyl-${b!.key})`}
                    stroke={isSel ? '#1e2a78' : mix(b!.color, '#000000', 0.3)}
                    strokeWidth={isSel ? 1.5 : 0.6}
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx={p.x}
                    cy={top}
                    rx={R}
                    ry={RY}
                    fill={mix(b!.color, '#ffffff', 0.42)}
                    stroke={isSel ? '#1e2a78' : mix(b!.color, '#000000', 0.3)}
                    strokeWidth={isSel ? 1.5 : 0.6}
                  />
                </g>
              )}
              {/* Giá trị trên đầu trụ (số thật, không nội suy) */}
              {isSel && (
                <rect x={p.x - lw / 2} y={labelY - 12.5} width={lw} height="17" rx="5" fill="#ffffff" stroke="#4654c9" strokeWidth="1.2" />
              )}
              <text
                x={p.x}
                y={labelY}
                textAnchor="middle"
                fontSize={missing ? 11.5 : 13}
                fontWeight={missing ? 600 : 700}
                fontStyle={missing ? 'italic' : 'normal'}
                fill={missing ? '#475569' : '#111827'}
                stroke={isSel ? 'none' : '#ffffff'}
                strokeWidth="3"
                paintOrder="stroke"
                strokeLinejoin="round"
              >
                {label}
              </text>
              {/* Số dưới chân trụ */}
              <circle cx={p.x} cy={p.y + RY + 11} r="8" fill={isSel ? '#4654c9' : '#ffffff'} stroke={isSel ? '#2c3796' : '#94a3b8'} strokeWidth="1.1" />
              <text x={p.x} y={p.y + RY + 15} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={isSel ? '#ffffff' : '#334155'}>
                {c.num}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Bộ chọn bên ngoài map: số ↔ tên thành phố */}
      <div className="grid grid-cols-4 gap-1 mt-1" role="group" aria-label="Chọn thành phố">
        {CITIES.map((c) => {
          const on = c.id === selected;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              data-testid={`city-btn-${c.num}`}
              onClick={() => onSelect(c.id)}
              title={`Phím ${c.num}: ${c.name}`}
              className={`btn !gap-1 px-0.5 py-1.5 text-[12px] justify-start ${on ? 'btn-on' : ''}`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10.5px] font-bold shrink-0 border ${
                  on ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {c.num}
              </span>
              <span className="truncate" data-testid={`city-name-${c.num}`}>
                <span className="sr-only">Phím {c.num}: </span>
                {c.name}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-[12px] text-slate-500 mt-2 flex items-center gap-1.5">
        <kbd>1</kbd>–<kbd>8</kbd> <span>chọn thành phố theo số dưới chân trụ</span>
      </p>
    </section>
  );
}
