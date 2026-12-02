/**
 * Lớp dữ liệu của demo phát lại hồi cứu.
 * Nguồn: Demo-Carbon/src/data/aqiDemoData.json (sao chép nguyên vẹn từ repository, không sửa số liệu).
 * Mọi quyết định cảnh báo được tính trên GIÁ TRỊ GỐC (không làm tròn trước).
 */
import raw from './aqiDemoData.json';

export type Split = 'test' | 'holdout';
export type ThresholdMode = 'f2' | '201';
export type MapMode = 'aqi_t' | 'pred_l3' | 'actual_t1';
export type OutcomeCode = 'TP' | 'FN' | 'FP' | 'TN';

export interface Rec {
  c: string;
  t: string;
  t1: string;
  s: Split;
  aqi: number; // AQI quan sát ngày t (= baseline "ngày mai = hôm nay")
  y: number; // AQI thực tế ngày t+1
  l1: number;
  l2: number;
  l3: number; // Ridge L3 (mô hình chính)
  l4: number; // tham chiếu, dùng thời tiết ngày đích
  hgb: number;
  clim: number;
  mean: number;
}

export interface Daily {
  aqi: number | null;
  miss: boolean;
  susp: boolean;
  pm25: number | null;
  pm25_miss: boolean;
  temp: number | null;
  hum: number | null;
  wind: number | null;
  blh: number | null;
  rain: number | null;
}

export interface AlertCounts {
  TP: number;
  FP: number;
  FN: number;
  TN: number;
  recall: number | null;
  precision: number | null;
  F1: number | null;
}

export interface CitySplitStats {
  n: number;
  heavy: number;
  aqi_mean: number;
  mae_base: number;
  mae_l3: number;
  alerts_f2_l3: AlertCounts;
  alerts_f2_base: AlertCounts;
  alerts_201_l3: AlertCounts;
  alerts_201_base: AlertCounts;
}

interface CityRaw {
  id: string;
  name: string;
  smallSampleWarning: boolean;
  requested_lat: number;
  requested_lon: number;
  splits: { train: { n: number; heavy: number }; test: CitySplitStats; holdout: CitySplitStats };
}

export interface ModelRow {
  split: Split;
  model: string;
  n: number;
  heavy: number;
  MAE: number;
  RMSE: number;
  R2: number;
}
export interface PairedRow {
  split: Split;
  block_days: number;
  n_blocks: number;
  modelA: string;
  modelB: string;
  dMAE: number;
  lo: number;
  hi: number;
  verdict: string;
}
export interface AlertRow extends AlertCounts {
  split: Split;
  model: string;
  threshold_type: string;
  threshold: number;
}

export const DATA = raw as unknown as {
  provenance: Record<string, unknown>;
  cities: CityRaw[];
  calendar: Record<Split, string[]>;
  summaryMetrics: { models: ModelRow[]; pairedMae: PairedRow[]; alerts: AlertRow[] };
  records: Rec[];
  daily: Record<string, Record<string, Daily>>;
};

/* ---------- Ngày tháng ---------- */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}
export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
export function fmtDM(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

/* ---------- Thành phố: số 1–8 cố định, nhóm theo vùng Bắc → Nam ---------- */
const ORDER = ['Delhi', 'Gurugram', 'Lucknow', 'Jaipur', 'Amritsar', 'Hyderabad', 'Bengaluru', 'Chennai'];
const REGION: Record<string, string> = {
  Delhi: 'Vùng thủ đô (NCR)',
  Gurugram: 'Vùng thủ đô (NCR)',
  Lucknow: 'Đồng bằng sông Hằng',
  Jaipur: 'Rajasthan',
  Amritsar: 'Punjab',
  Hyderabad: 'Cao nguyên Deccan',
  Bengaluru: 'Cao nguyên Nam Ấn',
  Chennai: 'Ven biển Đông Nam',
};

export interface City {
  id: string;
  num: number;
  name: string;
  region: string;
  lat: number;
  lon: number;
  stats: CityRaw['splits'];
  smallSample: boolean;
}

export const CITIES: City[] = ORDER.map((id, i) => {
  const c = DATA.cities.find((x) => x.id === id)!;
  return {
    id,
    num: i + 1,
    name: c.name,
    region: REGION[id],
    lat: c.requested_lat,
    lon: c.requested_lon,
    stats: c.splits,
    smallSample: c.smallSampleWarning,
  };
});
export const cityById = (id: string): City => CITIES.find((c) => c.id === id) ?? CITIES[0];

/* ---------- Hai giai đoạn riêng: Test và Holdout (không trộn) ---------- */
export interface SplitInfo {
  key: Split;
  label: string;
  rangeLabel: string;
  tDates: string[]; // các ngày t hợp lệ (t = ngày đích − 1)
  tMin: string;
  tMax: string;
}
function buildSplit(key: Split, label: string): SplitInfo {
  const cal = DATA.calendar[key];
  const tDates = cal.map((d) => addDays(d, -1));
  return {
    key,
    label,
    rangeLabel: `${fmtDate(cal[0])} – ${fmtDate(cal[cal.length - 1])}`,
    tDates,
    tMin: tDates[0],
    tMax: tDates[tDates.length - 1],
  };
}
export const SPLITS: Record<Split, SplitInfo> = {
  test: buildSplit('test', 'Test'),
  holdout: buildSplit('holdout', 'Holdout'),
};

/* ---------- Tra cứu ---------- */
const REC_BY_T = new Map<string, Rec>();
for (const r of DATA.records) REC_BY_T.set(`${r.c}|${r.t}`, r);

/** Bản ghi dự báo cho (thành phố, ngày t) trong đúng giai đoạn; null nếu artifact không có. */
export function getRec(city: string, t: string, split: Split): Rec | null {
  const r = REC_BY_T.get(`${city}|${t}`);
  return r && r.s === split ? r : null;
}
export function getDaily(city: string, date: string): Daily | null {
  return DATA.daily[city]?.[date] ?? null;
}
/** AQI quan sát của một ngày; null = thiếu (không bao giờ thay bằng 0). */
export function obsAqi(city: string, date: string): number | null {
  const d = getDaily(city, date);
  return d && d.aqi !== null && d.aqi !== undefined ? d.aqi : null;
}

/* ---------- Ngưỡng ---------- */
export const HEAVY = 201; // mốc ngày nặng thực tế: AQI(t+1) ≥ 201
export interface Thresholds {
  l3: number;
  base: number;
  label: string;
}
export function getThr(mode: ThresholdMode): Thresholds {
  return mode === 'f2' ? { l3: 166, base: 160, label: 'F2' } : { l3: 201, base: 201, label: '201' };
}

/* ---------- Định dạng số (dấu phẩy thập phân) ---------- */
export const MINUS = '−';
export function vn(v: number | null | undefined, digits = 2): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const s = Math.abs(v).toFixed(digits).replace('.', ',');
  return (v < 0 ? MINUS : '') + s;
}
export function isNear(v: number, thr: number, margin = 1.5): boolean {
  return Math.abs(v - thr) <= margin;
}
/**
 * Hiển thị AQI: số nguyên giữ nguyên; số thực 2 chữ số thập phân;
 * nếu cách một ngưỡng ≤ 1,5 điểm thì hiện đủ 6 chữ số thập phân để không gây hiểu sai do làm tròn.
 */
export function fmtAqi(v: number | null | undefined, thrs: number[] = []): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  if (Number.isInteger(v)) return String(v);
  if (thrs.some((t) => isNear(v, t))) return v.toFixed(6).replace('.', ',');
  return v.toFixed(2).replace('.', ',');
}
export function fmtSigned(v: number): string {
  const a = Math.abs(v);
  const s = Number.isInteger(a) ? String(a) : a.toFixed(2).replace('.', ',');
  if (v > 0) return `+${s}`;
  if (v < 0) return `${MINUS}${s}`;
  return '0';
}
export function pct(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return `${(v * 100).toFixed(1).replace('.', ',')}%`;
}

/* ---------- Kết quả cảnh báo ---------- */
export interface OutcomeMeta {
  code: OutcomeCode;
  label: string;
  symbol: string;
  rule: string;
  cls: string;
}
export const OUTCOME: Record<OutcomeCode, OutcomeMeta> = {
  TP: {
    code: 'TP',
    label: 'Báo đúng',
    symbol: '✓',
    rule: 'Có cảnh báo và thực tế t+1 ≥ 201',
    cls: 'bg-teal-50 text-teal-900 border-teal-200',
  },
  FN: {
    code: 'FN',
    label: 'Bỏ sót',
    symbol: '✕',
    rule: 'Không cảnh báo nhưng thực tế t+1 ≥ 201',
    cls: 'bg-rose-50 text-rose-900 border-rose-200',
  },
  FP: {
    code: 'FP',
    label: 'Báo nhầm',
    symbol: '!',
    rule: 'Có cảnh báo nhưng thực tế t+1 < 201',
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  TN: {
    code: 'TN',
    label: 'Không cảnh báo đúng',
    symbol: '✓',
    rule: 'Không cảnh báo và thực tế t+1 < 201',
    cls: 'bg-slate-50 text-slate-800 border-slate-200',
  },
};
/** Phân loại trên giá trị gốc, không làm tròn trước. */
export function evaluate(pred: number, actual: number, thr: number): OutcomeMeta {
  const alert = pred >= thr;
  const heavy = actual >= HEAVY;
  if (alert && heavy) return OUTCOME.TP;
  if (!alert && heavy) return OUTCOME.FN;
  if (alert && !heavy) return OUTCOME.FP;
  return OUTCOME.TN;
}

/* ---------- Thang màu CPCB (quy ước dữ liệu) ---------- */
export interface Bucket {
  key: string;
  name: string;
  en: string;
  from: number; // biên vẽ trên thước
  to: number;
  range: string;
  color: string;
}
export const BUCKETS: Bucket[] = [
  { key: 'good', name: 'Tốt', en: 'Good', from: 0, to: 50, range: '0–50', color: '#43a976' },
  { key: 'sat', name: 'Đạt', en: 'Satisfactory', from: 50, to: 100, range: '51–100', color: '#9cc23f' },
  { key: 'mod', name: 'Trung bình', en: 'Moderate', from: 100, to: 201, range: '101–200', color: '#e9bc3f' },
  { key: 'poor', name: 'Kém', en: 'Poor', from: 201, to: 300, range: '201–300', color: '#ef8d3e' },
  { key: 'vpoor', name: 'Rất kém', en: 'Very Poor', from: 300, to: 400, range: '301–400', color: '#df544f' },
  { key: 'sev', name: 'Nguy hại', en: 'Severe', from: 400, to: 500, range: '401+', color: '#8f2c4c' },
];
export function bucketOf(v: number): Bucket {
  if (v <= 50) return BUCKETS[0];
  if (v <= 100) return BUCKETS[1];
  if (v < 201) return BUCKETS[2];
  if (v <= 300) return BUCKETS[3];
  if (v <= 400) return BUCKETS[4];
  return BUCKETS[5];
}
export function mix(hex: string, target: string, amount: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex);
  const b = p(target);
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/* ---------- Ký hiệu chuỗi dữ liệu (dùng thống nhất ở thẻ, thước, biểu đồ) ---------- */
export const SERIES = {
  base: { symbol: '○', label: 'Baseline', color: '#55606f' },
  l3: { symbol: '◆', label: 'Dự báo L3', color: '#4654c9' },
  actual: { symbol: '■', label: 'Thực tế t+1', color: '#111827' },
};

/* ---------- Ca tiêu biểu: tên trung tính, ghi chú chỉ hiện sau khi mở thực tế ---------- */
export interface CaseBookmark {
  id: string;
  n: number;
  city: string;
  t: string;
  split: Split;
  note: string;
}
export const CASES: CaseBookmark[] = [
  {
    id: 'c1',
    n: 1,
    city: 'Gurugram',
    t: '2019-11-19',
    split: 'test',
    note: 'AQI(t) = 148 nên baseline không báo. L3 dự báo vượt ngưỡng và thực tế t+1 = 223 (≥ 201). Đây là một ví dụ minh họa, không đại diện cho toàn tập.',
  },
  {
    id: 'c2',
    n: 2,
    city: 'Amritsar',
    t: '2020-01-03',
    split: 'test',
    note: 'Dự báo gốc L3 = 165,973826 < 166 nên không báo ở chế độ F2 dù làm tròn sẽ thành 166. Thực tế t+1 = 221. Minh họa quy tắc xét ngưỡng trên giá trị gốc.',
  },
  {
    id: 'c3',
    n: 3,
    city: 'Delhi',
    t: '2019-10-18',
    split: 'test',
    note: 'AQI(t) = 265; cả L3 và baseline đều báo, thực tế t+1 = 170 (< 201) nên cả hai cùng báo nhầm.',
  },
  {
    id: 'c4',
    n: 4,
    city: 'Delhi',
    t: '2019-07-15',
    split: 'test',
    note: 'AQI(t) = 180: baseline báo ở chế độ F2 (≥ 160), L3 = 144,04 không báo; thực tế t+1 = 117. Ở chế độ 201/201 cả hai đều không báo.',
  },
  {
    id: 'c5',
    n: 5,
    city: 'Delhi',
    t: '2019-11-02',
    split: 'test',
    note: 'Thực tế t+1 = 659, vượt mốc 500 của thang. Thước dùng vùng “>500” có ký hiệu » và vẫn hiện số thật; biểu đồ cột tự nới trục.',
  },
  {
    id: 'c6',
    n: 6,
    city: 'Amritsar',
    t: '2019-08-25',
    split: 'test',
    note: 'Artifact phát lại không có bản ghi dự báo cho cặp ngày này; AQI quan sát ngày t+1 bị thiếu. Demo giữ nguyên lựa chọn và báo thiếu, không suy đoán nguyên nhân.',
  },
  {
    id: 'c7',
    n: 7,
    city: 'Lucknow',
    t: '2020-05-26',
    split: 'holdout',
    note: 'Ca thuộc kỳ Holdout (đối chiếu bổ sung, không dùng để chọn mô hình hay ngưỡng). Toàn kỳ chỉ có 18 cặp ngày nặng; khoảng tin cậy ΔMAE chứa 0.',
  },
];

export function provenance(key: string): string {
  const v = DATA.provenance[key];
  return String(v ?? '—').replace(/^"|"$/g, '');
}
