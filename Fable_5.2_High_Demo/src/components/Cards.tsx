import type { ReactNode } from 'react';
import { HEAVY, SERIES, bucketOf, evaluate, fmtAqi, fmtDate, fmtSigned, type OutcomeMeta, type Thresholds } from '../data/aqi';

interface Props {
  t: string;
  t1: string;
  aqiT: number | null; // AQI quan sát ngày t
  l3: number | null; // dự báo Ridge L3 cho t+1 (null = không có bản ghi)
  hasRec: boolean;
  actual: number | null; // CHỈ được truyền khi đã mở thực tế
  revealed: boolean;
  thr: Thresholds;
  onReveal: () => void;
  onHide: () => void;
}

function BucketChip({ v, extra }: { v: number; extra?: string }) {
  const b = bucketOf(v);
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-full pl-1.5 pr-2 py-0.5">
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: b.color }} aria-hidden="true" />
      {b.name}
      {extra && <span className="font-normal text-slate-600">· {extra}</span>}
    </span>
  );
}

/** Mức thay đổi AQI: luôn kèm mũi tên + dấu + nhãn mốc so sánh (không chỉ dựa vào màu). */
function Delta({ value, refLabel, testid }: { value: number; refLabel: string; testid: string }) {
  const up = value > 0;
  const down = value < 0;
  return (
    <p className="text-[13.5px] leading-snug" data-testid={testid}>
      <span className={`font-bold tnum ${up ? 'text-red-700' : down ? 'text-green-700' : 'text-slate-700'}`}>
        <span aria-hidden="true">{up ? '▲' : down ? '▼' : '→'}</span>
        <span className="sr-only">{up ? 'tăng' : down ? 'giảm' : 'không đổi'}</span> {fmtSigned(value)}
      </span>{' '}
      <span className="text-slate-600">{refLabel}</span>
    </p>
  );
}

function AlertChip({ who, on, expr, testid }: { who: string; on: boolean; expr: string; testid: string }) {
  return (
    <p
      data-testid={testid}
      data-alert={on ? '1' : '0'}
      className={`inline-flex flex-wrap items-center gap-x-1.5 text-[12.5px] rounded-lg border px-2 py-1 ${
        on ? 'bg-indigo-50 border-indigo-200 text-indigo-900' : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        {!on && <path d="M3 3l18 18" />}
      </svg>
      <span className="font-bold">
        {who}: {on ? 'có báo' : 'không báo'}
        <span className="sr-only"> cảnh báo ngày nặng</span>
      </span>
      <span className="tnum text-slate-600">({expr})</span>
    </p>
  );
}

function Shell({ children, tone = 'plain', testid, label }: { children: ReactNode; tone?: 'plain' | 'dashed'; testid: string; label: string }) {
  return (
    <article
      aria-label={label}
      data-testid={testid}
      className={`panel p-3.5 flex flex-col gap-1.5 min-h-[184px] ${tone === 'dashed' ? 'border-dashed !border-slate-300 !bg-[#fbfbf9]' : ''}`}
    >
      {children}
    </article>
  );
}

function Head({ symbol, color, title, date }: { symbol: string; color: string; title: string; date: string }) {
  return (
    <header className="flex items-baseline justify-between gap-2">
      <h3 className="text-[13.5px] font-bold text-slate-800">
        <span aria-hidden="true" style={{ color }} className="mr-1">
          {symbol}
        </span>
        {title}
      </h3>
      <span className="text-[12.5px] text-slate-500 tnum">{date}</span>
    </header>
  );
}

function Big({ text }: { text: string }) {
  const size = text.length > 7 ? 'text-[25px]' : 'text-[36px]';
  return (
    <span key={text} className={`anim-num inline-block font-extrabold tracking-tight text-slate-900 tnum leading-none ${size}`}>
      {text}
    </span>
  );
}

function OutcomeRow({ who, o, testid }: { who: string; o: OutcomeMeta; testid: string }) {
  return (
    <li data-testid={testid} data-code={o.code} title={o.rule} className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-0.5 ${o.cls}`}>
      <span className="text-[12.5px] font-semibold">{who}</span>
      <span className="text-[13px] font-bold">
        <span aria-hidden="true">{o.symbol}</span> {o.label}
      </span>
    </li>
  );
}

export function Cards({ t, t1, aqiT, l3, hasRec, actual, revealed, thr, onReveal, onHide }: Props) {
  const l3Alert = l3 !== null && l3 >= thr.l3; // so trên giá trị gốc
  const baseAlert = aqiT !== null && aqiT >= thr.base;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {/* ---------- Hôm nay (t) ---------- */}
      <Shell testid="card-today" label="AQI quan sát hôm nay, ngày t">
        <Head symbol={SERIES.base.symbol} color={SERIES.base.color} title="Hôm nay · t" date={fmtDate(t)} />
        {aqiT === null ? (
          <div className="flex-1 flex flex-col justify-center" data-testid="today-missing">
            <p className="text-[15px] font-bold text-slate-700">Thiếu AQI quan sát</p>
            <p className="text-[12.5px] text-slate-600">Không có baseline cho ngày t+1.</p>
          </div>
        ) : (
          <>
            <div className="flex items-end gap-2.5 mt-1">
              <Big text={fmtAqi(aqiT)} />
              <BucketChip v={aqiT} />
            </div>
            <p className="text-[13px] text-slate-600">AQI quan sát · cũng là baseline cho t+1</p>
            <div className="mt-auto">
              <AlertChip who="Baseline" on={baseAlert} expr={`${fmtAqi(aqiT)} ${baseAlert ? '≥' : '<'} ${thr.base}`} testid="alert-base" />
            </div>
          </>
        )}
      </Shell>

      {/* ---------- Dự báo L3 (t+1) ---------- */}
      <Shell testid="card-forecast" label="Dự báo Ridge L3 cho ngày t+1" tone={l3 === null ? 'dashed' : 'plain'}>
        <Head symbol={SERIES.l3.symbol} color={SERIES.l3.color} title="Dự báo L3 · t+1" date={fmtDate(t1)} />
        {l3 === null ? (
          <div className="flex-1 flex flex-col justify-center" data-testid="forecast-missing">
            <p className="text-[15px] font-bold text-slate-700">Không có bản ghi dự báo</p>
            <p className="text-[12.5px] text-slate-600">Cặp ngày này không có trong artifact phát lại. Lựa chọn được giữ nguyên.</p>
          </div>
        ) : (
          <>
            <div className="flex items-end gap-2.5 mt-1 flex-wrap">
              <Big text={fmtAqi(l3, [thr.l3])} />
              <BucketChip v={l3} />
            </div>
            {aqiT !== null && <Delta value={l3 - aqiT} refLabel="so với AQI hôm nay" testid="delta-forecast" />}
            <div className="mt-auto">
              <AlertChip who="L3" on={l3Alert} expr={`${fmtAqi(l3, [thr.l3])} ${l3Alert ? '≥' : '<'} ${thr.l3}`} testid="alert-l3" />
            </div>
          </>
        )}
      </Shell>

      {/* ---------- Thực tế (t+1) ---------- */}
      {!revealed ? (
        <Shell testid="card-actual" label="Thực tế ngày t+1 đang ẩn" tone="dashed">
          <Head symbol={SERIES.actual.symbol} color="#94a3b8" title="Thực tế · t+1" date={fmtDate(t1)} />
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center" data-testid="actual-hidden">
            <p className="text-[13.5px] font-semibold text-slate-600 flex items-center gap-1.5">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10.7 5.1A10.9 10.9 0 0 1 12 5c7 0 10 7 10 7a13.2 13.2 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
              Đang ẩn thực tế
            </p>
            <button type="button" onClick={onReveal} className="btn btn-primary px-3.5 py-2 text-[14px]" data-testid="reveal-btn">
              Mở thực tế <kbd>Space</kbd>
            </button>
          </div>
        </Shell>
      ) : (
        <Shell testid="card-actual" label="AQI thực tế ngày t+1">
          <header className="flex items-baseline justify-between gap-2">
            <h3 className="text-[13.5px] font-bold text-slate-800">
              <span aria-hidden="true" className="mr-1">
                {SERIES.actual.symbol}
              </span>
              Thực tế · t+1
            </h3>
            <button type="button" onClick={onHide} className="btn px-2 py-0.5 text-[12px] whitespace-nowrap" data-testid="hide-btn" title={`Ẩn lại thực tế ngày ${fmtDate(t1)}`}>
              Ẩn lại
            </button>
          </header>
          <div className="stagger flex flex-col gap-1.5 flex-1">
            {actual === null ? (
              <div data-testid="actual-missing">
                <p className="text-[15px] font-bold text-slate-700 mt-1">Thiếu AQI quan sát ngày t+1</p>
              </div>
            ) : (
              <div className="flex items-end gap-2 flex-wrap">
                <span className="font-extrabold tracking-tight text-slate-900 tnum leading-none text-[36px]" data-testid="actual-value">
                  {fmtAqi(actual)}
                </span>
                <span data-testid="heavy-flag">
                  <BucketChip v={actual} extra={actual >= HEAVY ? `ngày nặng (≥ ${HEAVY})` : `dưới mốc nặng ${HEAVY}`} />
                </span>
              </div>
            )}
            {actual !== null && aqiT !== null && <Delta value={actual - aqiT} refLabel="so với AQI hôm qua" testid="delta-actual" />}
            {hasRec && l3 !== null && actual !== null && aqiT !== null ? (
              <ul className="flex flex-col gap-1 mt-auto" aria-label="Kết quả cảnh báo">
                <OutcomeRow who="Ridge L3" o={evaluate(l3, actual, thr.l3)} testid="outcome-l3" />
                <OutcomeRow who="Baseline" o={evaluate(aqiT, actual, thr.base)} testid="outcome-base" />
              </ul>
            ) : (
              <p className="mt-auto text-[12.5px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5" data-testid="outcome-na">
                Không chấm cảnh báo: cặp ngày này không có trong tập đánh giá.
              </p>
            )}
          </div>
        </Shell>
      )}
    </div>
  );
}
