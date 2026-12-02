import { BUCKETS, HEAVY, SERIES, fmtAqi, mix, type Thresholds } from '../data/aqi';
import { layoutRow, textWidth, useTweenArray, useWidth } from '../hooks';

interface Props {
  aqiT: number | null;
  l3: number | null;
  actual: number | null; // CHỈ được truyền khi đã mở thực tế
  revealed: boolean;
  thr: Thresholds;
}

const PAD = 14;
const THR_Y = 12;
const PILL_TOP = 20;
const PILL_H = 28;
const BAND_TOP = 64;
const BAND_H = 28;
const BAND_BOT = BAND_TOP + BAND_H;
const TICK_Y = 105;
const ACT_TOP = 112;
const HEAVY_Y = 159;
const H = 166;
const OVER_MAX = 700; // vùng >500 được nén, chỉ giữ thứ tự; số thật luôn hiện trên nhãn

interface Pill {
  key: 'base' | 'l3' | 'actual';
  v: number;
  label: string;
  value: string;
  w: number;
  lw: number;
}

function makePill(key: Pill['key'], v: number, thrs: number[]): Pill {
  const s = SERIES[key];
  const over = v > 500;
  const label = `${s.symbol} ${key === 'base' ? 'Baseline = AQI(t)' : s.label}${over ? ' · vượt 500' : ''}`;
  const value = `${fmtAqi(v, thrs)}${over ? ' »' : ''}`;
  const lw = textWidth(label, 12, 600);
  const w = 9 + lw + 7 + textWidth(value, 14, 800) + 9;
  return { key, v, label, value, w, lw };
}

export function AqiRuler({ aqiT, l3, actual, revealed, thr }: Props) {
  const [ref, W] = useWidth<HTMLDivElement>(760);
  const inner = W - PAD * 2;
  const ovW = Math.max(64, inner * 0.11);
  const gapB = 14;
  const mainW = inner - ovW - gapB;
  const ovX0 = PAD + mainW + gapB;
  const xOf = (v: number) =>
    v <= 500 ? PAD + (Math.max(0, v) / 500) * mainW : ovX0 + 8 + Math.min(1, (v - 500) / (OVER_MAX - 500)) * (ovW - 16);

  const showActual = revealed && actual !== null;
  const targets = [aqiT === null ? null : xOf(aqiT), l3 === null ? null : xOf(l3), showActual ? xOf(actual as number) : null];
  const [xb, xl, xa] = useTweenArray(targets, 380);

  // Hàng trên: Baseline và Dự báo L3 — xếp linh hoạt để không chồng chữ / tràn khung
  const top: { pill: Pill; x: number }[] = [];
  if (aqiT !== null && xb !== null) top.push({ pill: makePill('base', aqiT, []), x: xb });
  if (l3 !== null && xl !== null) top.push({ pill: makePill('l3', l3, [thr.l3]), x: xl });
  const topC = layoutRow(top.map((p) => ({ x: p.x, w: p.pill.w })), PAD, W - PAD, 8);

  const act = showActual && xa !== null ? { pill: makePill('actual', actual as number, []), x: xa } : null;
  const actC = act ? layoutRow([{ x: act.x, w: act.pill.w }], PAD, W - PAD)[0] : 0;

  const same = thr.l3 === thr.base;
  const xThrL3 = xOf(thr.l3);
  const xThrBase = xOf(thr.base);
  const xHeavy = xOf(HEAVY);
  const baseThrLabel = xThrBase - 6 > 190 ? `Ngưỡng báo · Baseline ≥ ${thr.base}` : `Baseline ≥ ${thr.base}`;

  const ticks = [0, 50, 100, 300, 400, 500];
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

  const renderPill = (p: { pill: Pill; x: number }, c: number, y: number, dir: 'down' | 'up', cls?: string) => {
    const s = SERIES[p.pill.key];
    const ax = clamp(p.x, c - p.pill.w / 2 + 10, c + p.pill.w / 2 - 10);
    const tipY = dir === 'down' ? BAND_TOP : BAND_BOT;
    const k = dir === 'down' ? -1 : 1;
    return (
      <g key={p.pill.key} className={cls} data-testid={`ruler-${p.pill.key}`} data-x={p.x.toFixed(1)}>
        {/* vạch đúng vị trí trên thước */}
        <line x1={p.x} x2={p.x} y1={BAND_TOP - 1} y2={BAND_BOT + 1} stroke="#ffffff" strokeWidth="4.5" />
        <line x1={p.x} x2={p.x} y1={BAND_TOP - 1} y2={BAND_BOT + 1} stroke={s.color} strokeWidth="2" strokeDasharray={p.pill.key === 'base' ? '4 2.5' : undefined} />
        <line x1={ax} y1={dir === 'down' ? y + PILL_H : y} x2={p.x} y2={tipY + k * 8} stroke={s.color} strokeWidth="1.3" />
        <path d={`M${p.x - 5} ${tipY + k * 9} L${p.x + 5} ${tipY + k * 9} L${p.x} ${tipY + k * 1.5} Z`} fill={s.color} />
        <rect x={c - p.pill.w / 2} y={y} width={p.pill.w} height={PILL_H} rx="9" fill="#ffffff" stroke={s.color} strokeWidth={p.pill.key === 'actual' ? 1.8 : 1.3} strokeDasharray={p.pill.key === 'base' ? '5 3' : undefined} />
        <text x={c - p.pill.w / 2 + 9} y={y + 18.5} fontSize="12" fontWeight="600" fill={s.color}>
          {p.pill.label}
        </text>
        <text x={c - p.pill.w / 2 + 9 + p.pill.lw + 7} y={y + 19} fontSize="14" fontWeight="800" fill="#111827">
          {p.pill.value}
        </text>
      </g>
    );
  };

  return (
    <section className="panel px-3 sm:px-4 pt-3 pb-2" aria-label="Thước AQI so sánh">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-bold text-slate-800">Thước AQI · ngày t+1</h2>
        <p className="text-[12.5px] text-slate-600 flex flex-wrap gap-x-3 justify-end" role="status">
          {aqiT === null && <span data-testid="ruler-note-base">○ Baseline: thiếu AQI(t)</span>}
          {l3 === null && <span data-testid="ruler-note-l3">◆ Dự báo L3: không có bản ghi</span>}
        </p>
      </div>
      <div ref={ref} className="mt-1">
        <svg width={W} height={H} className="block" role="img" aria-label={`Thước AQI một dải từ 0 đến 500 và vùng trên 500. ${aqiT !== null ? `Baseline ${fmtAqi(aqiT)}.` : ''} ${l3 !== null ? `Dự báo L3 ${fmtAqi(l3, [thr.l3])}.` : ''} ${showActual ? `Thực tế ${fmtAqi(actual)}.` : 'Thực tế chưa hiển thị.'}`}>
          <defs>
            <clipPath id="band-clip">
              <rect x={PAD} y={BAND_TOP} width={mainW} height={BAND_H} rx="8" />
            </clipPath>
            <pattern id="ov-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill={mix(BUCKETS[5].color, '#ffffff', 0.35)} />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#ffffff" strokeWidth="2" opacity="0.55" />
            </pattern>
          </defs>

          {/* Một dải thước duy nhất */}
          <g clipPath="url(#band-clip)">
            {BUCKETS.map((b) => (
              <rect key={b.key} x={xOf(b.from)} y={BAND_TOP} width={xOf(b.to) - xOf(b.from)} height={BAND_H} fill={mix(b.color, '#ffffff', 0.35)} />
            ))}
          </g>
          {BUCKETS.map((b) => {
            const sw = xOf(b.to) - xOf(b.from);
            return textWidth(b.name, 11.5, 600) < sw - 6 ? (
              <text key={b.key} x={(xOf(b.from) + xOf(b.to)) / 2} y={BAND_TOP + 18} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#111827">
                {b.name}
              </text>
            ) : null;
          })}
          {BUCKETS.slice(1).map((b) => (
            <line key={b.key} x1={xOf(b.from)} x2={xOf(b.from)} y1={BAND_TOP} y2={BAND_BOT} stroke="#ffffff" strokeWidth="1.5" />
          ))}
          {/* Vùng vượt thang (nén) */}
          <path d={`M${PAD + mainW + 3} ${BAND_BOT + 3} l5 -${BAND_H + 6} M${PAD + mainW + 7} ${BAND_BOT + 3} l5 -${BAND_H + 6}`} stroke="#64748b" strokeWidth="1.3" />
          <rect x={ovX0} y={BAND_TOP} width={ovW} height={BAND_H} rx="8" fill="url(#ov-hatch)" />
          <text x={ovX0 + ovW / 2} y={BAND_TOP + 18} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#111827">
            &gt;500
          </text>

          {/* Mốc số */}
          {ticks.map((v) =>
            act && Math.abs(xOf(v) - act.x) < 16 ? null : (
              <text key={v} x={xOf(v)} y={TICK_Y} textAnchor={v === 0 ? 'start' : 'middle'} fontSize="11.5" fill="#64748b">
                {v}
              </text>
            ),
          )}

          {/* Ngưỡng CẢNH BÁO của dự báo: nét đứt, nhãn phía trên */}
          <g data-testid="ruler-thr">
            <line x1={xThrL3} x2={xThrL3} y1={same ? 3 : 3} y2={BAND_BOT} stroke={SERIES.l3.color} strokeWidth="1.3" strokeDasharray="4 3" />
            {!same && <line x1={xThrBase} x2={xThrBase} y1={3} y2={BAND_BOT} stroke={SERIES.base.color} strokeWidth="1.3" strokeDasharray="4 3" />}
            {same ? (
              <text x={xThrL3 - 6} y={THR_Y} textAnchor="end" fontSize="11.5" fontWeight="600" fill="#334155">
                Ngưỡng báo · L3 và Baseline ≥ {thr.l3}
              </text>
            ) : (
              <>
                <text x={xThrBase - 6} y={THR_Y} textAnchor="end" fontSize="11.5" fontWeight="600" fill={SERIES.base.color}>
                  {baseThrLabel}
                </text>
                <text x={xThrL3 + 6} y={THR_Y} textAnchor="start" fontSize="11.5" fontWeight="600" fill={SERIES.l3.color}>
                  L3 ≥ {thr.l3}
                </text>
              </>
            )}
          </g>

          {/* Mốc NGÀY NẶNG thực tế: nét liền, nhãn phía dưới */}
          <g data-testid="ruler-heavy">
            <line x1={xHeavy} x2={xHeavy} y1={BAND_TOP} y2={HEAVY_Y + 3} stroke="#111827" strokeWidth="1.6" />
            <text x={xHeavy + 6} y={HEAVY_Y} textAnchor="start" fontSize="11.5" fontWeight="600" fill="#111827">
              Mốc ngày nặng (thực tế): AQI(t+1) ≥ {HEAVY}
            </text>
          </g>

          {/* Con trỏ dự báo (trên) */}
          {top.map((p, i) => renderPill(p, topC[i], PILL_TOP, 'down'))}

          {/* Con trỏ thực tế (dưới) — chỉ sau khi mở */}
          {act ? (
            renderPill(act, actC, ACT_TOP, 'up', 'anim-rise')
          ) : (
            <g data-testid="ruler-actual-status">
              <rect x={PAD} y={ACT_TOP + 2} width={textWidth(revealed ? '■ Thực tế t+1: thiếu' : '■ Thực tế t+1: đang ẩn', 12, 600) + 18} height={PILL_H - 4} rx="8" fill="#fbfbf9" stroke="#94a3b8" strokeDasharray="4 3" />
              <text x={PAD + 9} y={ACT_TOP + 18.5} fontSize="12" fontWeight="600" fill="#475569">
                {revealed ? '■ Thực tế t+1: thiếu' : '■ Thực tế t+1: đang ẩn'}
              </text>
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
