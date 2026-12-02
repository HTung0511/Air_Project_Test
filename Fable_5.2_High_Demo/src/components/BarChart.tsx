import { BUCKETS, HEAVY, SERIES, addDays, bucketOf, fmtAqi, fmtDM, fmtDate, mix, obsAqi, type Thresholds } from '../data/aqi';
import { textWidth, useTweenArray, useWidth } from '../hooks';

interface Props {
  city: string;
  t: string;
  t1: string;
  l3: number | null;
  actual: number | null; // CHỈ được truyền khi đã mở thực tế
  revealed: boolean;
  thr: Thresholds;
}

const H = 216;
const ML = 38;
const MR = 12;
const MT = 22;
const MB = 46;
const PLOT_H = H - MT - MB;
const GROUP_GAP = 18;
const N_OBS = 10;

function niceMax(m: number): number {
  for (const c of [250, 300, 400, 500, 600, 700, 800, 1000]) if (c >= m * 1.06) return c;
  return Math.ceil((m * 1.06) / 200) * 200;
}

export function BarChart({ city, t, t1, l3, actual, revealed, thr }: Props) {
  const [ref, W] = useWidth<HTMLDivElement>(760);
  const days = Array.from({ length: N_OBS }, (_, i) => addDays(t, i - (N_OBS - 1)));
  const obs = days.map((d) => obsAqi(city, d));
  const aqiT = obs[N_OBS - 1];
  const showActual = revealed && actual !== null;

  // Trục tung KHÔNG phụ thuộc giá trị thực tế khi đang ẩn
  const visible = [...obs.filter((v): v is number => v !== null), HEAVY];
  if (l3 !== null) visible.push(l3);
  if (showActual) visible.push(actual as number);
  const yMax = niceMax(Math.max(...visible));
  const hOf = (v: number) => (v / yMax) * PLOT_H;
  const yOf = (v: number) => MT + PLOT_H - hOf(v);
  const base = MT + PLOT_H;

  const s = (W - ML - MR - GROUP_GAP) / (N_OBS + 2.8);
  const obsW = Math.min(38, s * 0.64);
  const bigS = s * 1.4;
  const bigW = Math.min(48, bigS * 0.62);
  const cxObs = (i: number) => ML + i * s + s / 2;
  const cxF = ML + N_OBS * s + GROUP_GAP + bigS / 2;
  const cxA = cxF + bigS;

  const tween = useTweenArray([...obs.map((v) => (v === null ? null : hOf(v))), l3 === null ? null : hOf(l3), showActual ? hOf(actual as number) : null], 420);

  const stepY = yMax <= 300 ? 50 : yMax <= 500 ? 100 : 200;
  const ticks: number[] = [];
  for (let v = 0; v <= yMax; v += stepY) if (Math.abs(v - HEAVY) > stepY * 0.35) ticks.push(v);

  const halo = { stroke: '#ffffff', strokeWidth: 3.5, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const };
  const l3Text = l3 === null ? '' : fmtAqi(l3, [thr.l3]);
  const fLabel = textWidth('◆ Dự báo L3', 11.5, 700) < bigS - 8 ? '◆ Dự báo L3' : '◆ L3';

  const summary =
    `Biểu đồ cột AQI của ${city}. ` +
    days.map((d, i) => `${fmtDM(d)}: ${obs[i] === null ? 'thiếu' : obs[i]}`).join('; ') +
    `. Dự báo L3 cho ${fmtDM(t1)}: ${l3 === null ? 'không có bản ghi' : l3Text}. ` +
    (revealed ? `Thực tế ${fmtDM(t1)}: ${actual === null ? 'thiếu' : actual}.` : 'Thực tế chưa hiển thị.');

  return (
    <section className="panel px-3 sm:px-4 pt-3 pb-2" aria-label="Biểu đồ cột diễn biến AQI">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-[15px] font-bold text-slate-800">Diễn biến AQI · 10 ngày đến hết t, rồi t+1</h2>
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-slate-600" aria-label="Chú giải">
          <li className="flex items-center gap-1">
            <svg width="11" height="12" aria-hidden="true"><rect width="11" height="12" rx="2" fill="#9aa5b1" /></svg>quan sát
          </li>
          <li className="flex items-center gap-1">
            <svg width="11" height="12" aria-hidden="true"><rect x="0.7" y="0.7" width="9.6" height="10.6" rx="2" fill="#fff" stroke="#55606f" strokeWidth="1.2" /><path d="M1 8l7-7M3 11l7-7" stroke="#55606f" strokeWidth="1.2" /></svg>◆ dự báo L3
          </li>
          <li className="flex items-center gap-1">
            <svg width="11" height="12" aria-hidden="true"><rect x="1" y="1" width="9" height="10" rx="2" fill="#9aa5b1" stroke="#111827" strokeWidth="1.8" /></svg>■ thực tế
          </li>
          <li className="flex items-center gap-1">
            <svg width="18" height="8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" stroke={SERIES.base.color} strokeWidth="1.6" strokeDasharray="4 3" /></svg>○ baseline = AQI(t)
          </li>
          <li className="flex items-center gap-1">
            <svg width="18" height="8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" stroke="#111827" strokeWidth="1.6" /></svg>{HEAVY} mốc ngày nặng
          </li>
        </ul>
      </div>
      <div ref={ref} className="mt-1">
        <svg width={W} height={H} className="block" role="img" aria-label={summary} data-testid="barchart" data-ymax={yMax}>
          <defs>
            {BUCKETS.map((b) => (
              <pattern key={b.key} id={`hatch-${b.key}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="7" height="7" fill={mix(b.color, '#ffffff', 0.78)} />
                <line x1="1.5" y1="0" x2="1.5" y2="7" stroke={mix(b.color, '#000000', 0.08)} strokeWidth="3" />
              </pattern>
            ))}
          </defs>

          {/* Lưới + trục */}
          {ticks.map((v) => (
            <g key={v}>
              <line x1={ML} x2={W - MR} y1={yOf(v)} y2={yOf(v)} stroke={v === 0 ? '#94a3b8' : '#e8ecef'} />
              <text x={ML - 6} y={yOf(v) + 4} textAnchor="end" fontSize="11.5" fill="#64748b">
                {v}
              </text>
            </g>
          ))}
          <line x1={ML} x2={W - MR} y1={yOf(HEAVY)} y2={yOf(HEAVY)} stroke="#111827" strokeWidth="1.2" />
          <text x={ML - 6} y={yOf(HEAVY) + 4} textAnchor="end" fontSize="11.5" fontWeight="700" fill="#111827">
            {HEAVY}
          </text>
          <rect x={ML + N_OBS * s + GROUP_GAP / 2} y={MT - 8} width={bigS * 2 + GROUP_GAP / 2} height={PLOT_H + 8} fill="#4654c9" fillOpacity="0.045" rx="8" />

          {/* 10 cột quan sát đến hết ngày t */}
          {days.map((d, i) => {
            const v = obs[i];
            const h = tween[i];
            const cx = cxObs(i);
            const isT = i === N_OBS - 1;
            return (
              <g key={i} data-testid={`bar-obs-${i}`} data-missing={v === null ? '1' : '0'}>
                {v === null || h === null ? (
                  <>
                    <rect x={cx - obsW / 2} y={base - 14} width={obsW} height="14" rx="3" fill="#ffffff" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 2.5" />
                    <text x={cx} y={base - 19} textAnchor="middle" fontSize="11.5" fontStyle="italic" fontWeight="600" fill="#475569">
                      thiếu
                    </text>
                  </>
                ) : (
                  <>
                    <rect x={cx - obsW / 2} y={base - h} width={obsW} height={Math.max(0, h)} rx="3" fill={bucketOf(v).color} stroke={isT ? '#1f2937' : 'none'} strokeWidth={isT ? 1.2 : 0} />
                    <text x={cx} y={base - h - 5} textAnchor="middle" fontSize="12" fontWeight={isT ? 800 : 600} fill="#1f2937" {...halo}>
                      {v}
                    </text>
                  </>
                )}
                <text x={cx} y={base + 15} textAnchor="middle" fontSize="11.5" fontWeight={isT ? 700 : 400} fill={isT ? '#111827' : '#64748b'}>
                  {isT ? `t · ${fmtDM(d)}` : fmtDM(d)}
                </text>
              </g>
            );
          })}
          {/* Nhóm quan sát */}
          <path d={`M${ML + 4} ${base + 22} v4 H${ML + N_OBS * s - 4} v-4`} fill="none" stroke="#cbd5e1" />
          <text x={ML + (N_OBS * s) / 2} y={base + 40} textAnchor="middle" fontSize="11.5" fill="#64748b">
            AQI quan sát · 10 ngày đến hết ngày t = {fmtDate(t)}
          </text>

          {/* Baseline = AQI(t), kéo sang vùng t+1 */}
          {aqiT !== null && (
            <g data-testid="bar-baseline">
              <line x1={cxObs(N_OBS - 1) + obsW / 2} x2={W - MR - 2} y1={yOf(aqiT)} y2={yOf(aqiT)} stroke={SERIES.base.color} strokeWidth="1.5" strokeDasharray="5 3.5" />
              <circle cx={W - MR - 5} cy={yOf(aqiT)} r="3.6" fill="#ffffff" stroke={SERIES.base.color} strokeWidth="1.5" />
            </g>
          )}

          {/* Cột dự báo L3 cho t+1 */}
          <g data-testid="bar-forecast" data-missing={l3 === null ? '1' : '0'}>
            {l3 === null || tween[N_OBS] === null ? (
              <>
                <rect x={cxF - bigW / 2} y={base - 14} width={bigW} height="14" rx="3" fill="#ffffff" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 2.5" />
                <text x={cxF} y={base - 36} textAnchor="middle" fontSize="11.5" fontStyle="italic" fontWeight="600" fill="#475569">
                  không có
                </text>
                <text x={cxF} y={base - 20} textAnchor="middle" fontSize="11.5" fontStyle="italic" fontWeight="600" fill="#475569">
                  bản ghi
                </text>
              </>
            ) : (
              <>
                <rect x={cxF - bigW / 2} y={base - (tween[N_OBS] as number)} width={bigW} height={Math.max(0, tween[N_OBS] as number)} rx="3" fill={`url(#hatch-${bucketOf(l3).key})`} stroke={mix(bucketOf(l3).color, '#000000', 0.3)} strokeWidth="1.5" />
                <rect x={cxF - (textWidth(l3Text, 12.5, 800) + 8) / 2} y={base - (tween[N_OBS] as number) - 18} width={textWidth(l3Text, 12.5, 800) + 8} height="15" rx="4" fill="#ffffff" fillOpacity="0.92" />
                <text x={cxF} y={base - (tween[N_OBS] as number) - 6} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#1f2937" {...halo}>
                  {l3Text}
                </text>
              </>
            )}
            <text x={cxF} y={base + 15} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={SERIES.l3.color}>
              {fLabel}
            </text>
          </g>

          {/* Cột thực tế t+1: chỉ sau khi mở */}
          <g data-testid="bar-actual" data-state={!revealed ? 'hidden' : actual === null ? 'missing' : 'shown'}>
            {!revealed ? (
              <>
                <rect x={cxA - bigW / 2} y={MT} width={bigW} height={PLOT_H} rx="5" fill="#fbfbf9" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="4 3" />
                <text x={cxA} y={MT + PLOT_H / 2 + 6} textAnchor="middle" fontSize="18" fontWeight="700" fill="#64748b">
                  ?
                </text>
              </>
            ) : actual === null || tween[N_OBS + 1] === null ? (
              <>
                <rect x={cxA - bigW / 2} y={base - 14} width={bigW} height="14" rx="3" fill="#ffffff" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 2.5" />
                <text x={cxA} y={base - 20} textAnchor="middle" fontSize="11.5" fontStyle="italic" fontWeight="600" fill="#475569">
                  thiếu
                </text>
              </>
            ) : (
              <g className="anim-fade">
                <rect x={cxA - bigW / 2} y={base - (tween[N_OBS + 1] as number)} width={bigW} height={Math.max(0, tween[N_OBS + 1] as number)} rx="3" fill={bucketOf(actual).color} stroke="#111827" strokeWidth="2" />
                <rect x={cxA - (textWidth(fmtAqi(actual), 12.5, 800) + 8) / 2} y={base - (tween[N_OBS + 1] as number) - 19} width={textWidth(fmtAqi(actual), 12.5, 800) + 8} height="15" rx="4" fill="#ffffff" fillOpacity="0.92" />
                <text x={cxA} y={base - (tween[N_OBS + 1] as number) - 7} textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#111827" {...halo}>
                  {fmtAqi(actual)}
                </text>
              </g>
            )}
            <text x={cxA} y={base + 15} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={revealed ? '#111827' : '#64748b'}>
              ■ Thực tế
            </text>
          </g>
          <path d={`M${cxF - bigS / 2 + 6} ${base + 22} v4 H${cxA + bigS / 2 - 6} v-4`} fill="none" stroke="#aab2ea" />
          <text x={(cxF + cxA) / 2} y={base + 40} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#2c3796">
            ngày t+1 · {fmtDate(t1)}
          </text>
        </svg>
      </div>
    </section>
  );
}
