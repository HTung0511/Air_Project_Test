import { useRef, useState } from 'react';
import { CASES, SPLITS, addDays, bucketOf, cityById, fmtDate, obsAqi, type Split } from '../data/aqi';
import { useWidth } from '../hooks';

interface Props {
  split: Split;
  onSplit: (s: Split) => void;
  t: string;
  onT: (t: string) => void;
  city: string;
  revealed: boolean;
  activeCase: string | null;
  onCase: (id: string) => void;
}

const STRIP_H = 40;
const LABEL_H = 13;
const MONTH_H = 15;

export function Timeline({ split, onSplit, t, onT, city, revealed, activeCase, onCase }: Props) {
  const info = SPLITS[split];
  const [ref, W] = useWidth<HTMLDivElement>(1100);
  const [err, setErr] = useState<string | null>(null);
  const dragging = useRef(false);

  const t1 = addDays(t, 1);
  const days = [...info.tDates, addDays(info.tMax, 1)]; // thêm 1 cột để vẽ dấu t+1 của ngày cuối
  const n = info.tDates.length;
  const colW = W / days.length;
  const idx = info.tDates.indexOf(t);
  const barW = Math.max(1.5, colW - 1);

  const pick = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const i = Math.min(n - 1, Math.max(0, Math.floor((clientX - r.left) / colW)));
    setErr(null);
    if (info.tDates[i] !== t) onT(info.tDates[i]);
  };
  const step = (d: number) => {
    const i = Math.min(n - 1, Math.max(0, idx + d));
    setErr(null);
    if (i !== idx) onT(info.tDates[i]);
  };

  const markX = (idx + 1) * colW;
  const flip = markX > W - 30;

  return (
    <section className="panel px-3 sm:px-4 pt-3 pb-2" aria-label="Dòng thời gian">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {/* Hai giai đoạn riêng */}
        <div role="radiogroup" aria-label="Giai đoạn đánh giá" className="flex rounded-xl bg-slate-100/80 p-0.5 gap-0.5">
          {(['test', 'holdout'] as Split[]).map((s) => {
            const on = split === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                data-testid={`split-${s}`}
                onClick={() => {
                  setErr(null);
                  onSplit(s);
                }}
                title={`Ngày đích t+1: ${SPLITS[s].rangeLabel}`}
                className={`px-3 py-1.5 rounded-[10px] text-[13px] font-semibold cursor-pointer transition-all duration-150 active:scale-[0.97] ${
                  on ? 'bg-white text-indigo-800 shadow-[0_1px_3px_rgba(31,41,55,0.14)]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kỳ {SPLITS[s].label}
              </button>
            );
          })}
        </div>

        {/* Chọn ngày t tự do */}
        <div className="flex items-center gap-1.5">
          <button type="button" className="btn w-8 h-8 text-[15px]" onClick={() => step(-1)} disabled={idx <= 0} aria-label="Lùi một ngày" data-testid="prev-day">
            ‹
          </button>
          <label className="flex items-center gap-1.5 text-[13px] text-slate-600">
            <span className="font-semibold text-slate-700">Ngày t</span>
            <input
              type="date"
              data-testid="date-input"
              className="h-8 rounded-[10px] border border-slate-300 bg-white px-2 text-[13px] font-semibold text-slate-800 tnum"
              value={t}
              min={info.tMin}
              max={info.tMax}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                if (info.tDates.includes(v)) {
                  setErr(null);
                  onT(v);
                } else {
                  setErr(`Ngày ${fmtDate(v)} nằm ngoài kỳ ${info.label} (t từ ${fmtDate(info.tMin)} đến ${fmtDate(info.tMax)}). Giữ nguyên ngày đang chọn.`);
                }
              }}
            />
          </label>
          <button type="button" className="btn w-8 h-8 text-[15px]" onClick={() => step(1)} disabled={idx >= n - 1} aria-label="Tiến một ngày" data-testid="next-day">
            ›
          </button>
        </div>

        <p className="text-[13.5px] text-slate-700 tnum" data-testid="pair-label">
          <span className="font-bold text-slate-900">{cityById(city).name}</span>
          <span className="mx-1.5 text-slate-400">·</span>
          t = <span className="font-semibold">{fmtDate(t)}</span>
          <span className="mx-1.5 text-indigo-600" aria-hidden="true">→</span>
          <span className="sr-only">dự báo cho</span>
          t+1 = <span className="font-semibold">{fmtDate(t1)}</span>
        </p>

        {/* Ca tiêu biểu: tên trung tính, không lộ kết quả */}
        <div className="flex items-center gap-1.5 ml-auto" role="group" aria-label="Ca tiêu biểu">
          <span className="text-[12.5px] text-slate-500 mr-0.5">Ca tiêu biểu</span>
          {CASES.map((c) => {
            const on = activeCase === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`case-${c.n}`}
                aria-pressed={on}
                aria-label={`Ca ${c.n}: ${c.city}, t = ${fmtDate(c.t)}, kỳ ${SPLITS[c.split].label}`}
                title={`${c.city} · t = ${fmtDate(c.t)} · kỳ ${SPLITS[c.split].label}`}
                onClick={() => {
                  setErr(null);
                  onCase(c.id);
                }}
                className={`btn h-8 min-w-8 px-2 text-[13px] tnum ${on ? 'btn-on' : ''}`}
              >
                {c.n}
              </button>
            );
          })}
        </div>
      </div>

      {err && (
        <p role="alert" className="anim-fade mt-2 text-[12.5px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5" data-testid="date-error">
          {err}
        </p>
      )}

      {/* Dải ngày: chỉ tô AQI đã biết đến hết ngày t (và t+1 sau khi mở thực tế) */}
      <div
        ref={ref}
        className="mt-2 relative cursor-pointer touch-none"
        role="slider"
        tabIndex={0}
        aria-label={`Chọn ngày t trong kỳ ${info.label}`}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={Math.max(0, idx)}
        aria-valuetext={`t = ${fmtDate(t)}, t+1 = ${fmtDate(t1)}`}
        data-testid="strip"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pick(e.clientX, e.currentTarget);
        }}
        onPointerMove={(e) => dragging.current && pick(e.clientX, e.currentTarget)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={(e) => {
          if (e.key === 'Home') {
            e.preventDefault();
            step(-n);
          } else if (e.key === 'End') {
            e.preventDefault();
            step(n);
          } else if (e.key === 'PageUp') {
            e.preventDefault();
            step(-7);
          } else if (e.key === 'PageDown') {
            e.preventDefault();
            step(7);
          }
        }}
      >
        <svg width={W} height={LABEL_H + STRIP_H + MONTH_H} className="block" aria-hidden="true">
          <line x1="0" x2={W} y1={LABEL_H + STRIP_H} y2={LABEL_H + STRIP_H} stroke="#e2e8f0" />
          {days.map((d, i) => {
            const x = i * colW;
            const known = d <= t || (revealed && d === t1);
            const monthStart = d.slice(8) === '01' && x < W - 44;
            const v = known ? obsAqi(city, d) : null;
            let bar;
            if (!known) {
              bar = <rect x={x + 0.5} y={LABEL_H + STRIP_H - 3} width={barW} height="3" fill="#dfe4ea" rx="1" />;
            } else if (v === null) {
              // thiếu AQI quan sát: khung rỗng nét đứt, không phải 0
              bar = <rect x={x + 0.5} y={LABEL_H + STRIP_H - 9} width={barW} height="8.5" fill="#fff" stroke="#64748b" strokeWidth="0.9" strokeDasharray="1.6 1.6" />;
            } else {
              const h = 3 + (Math.min(v, 500) / 500) * (STRIP_H - 5);
              bar = <rect x={x + 0.5} y={LABEL_H + STRIP_H - h} width={barW} height={h} fill={bucketOf(v).color} opacity={d === t || d === t1 ? 1 : 0.78} rx="1" />;
            }
            return (
              <g key={d}>
                {monthStart && (
                  <>
                    <line x1={x} x2={x} y1={LABEL_H} y2={LABEL_H + STRIP_H + 3} stroke="#cbd5e1" strokeDasharray="2 3" />
                    <text x={x + 3} y={LABEL_H + STRIP_H + 12.5} fontSize="11" fill="#64748b">
                      {`Th${Number(d.slice(5, 7))}/${d.slice(2, 4)}`}
                    </text>
                  </>
                )}
                {bar}
              </g>
            );
          })}
          {/* Dấu t và t+1 */}
          {idx >= 0 && (
            <g>
              <rect x={idx * colW - 0.5} y={LABEL_H - 1} width={colW + 1} height={STRIP_H + 2} fill="none" stroke="#4654c9" strokeWidth="1.6" rx="2" />
              <rect x={(idx + 1) * colW + 0.5} y={LABEL_H - 1} width={colW} height={STRIP_H + 2} fill="#4654c9" fillOpacity="0.07" stroke="#4654c9" strokeWidth="1.1" strokeDasharray="3 2" rx="2" />
              <text x={flip ? idx * colW - 4 : markX - 2} y={10} textAnchor="end" fontSize="11.5" fontWeight="700" fill="#2c3796">
                {flip ? 't · t+1' : 't'}
              </text>
              {!flip && (
                <text x={markX + 3} y={10} textAnchor="start" fontSize="11.5" fontWeight="700" fill="#4654c9">
                  t+1
                </text>
              )}
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
