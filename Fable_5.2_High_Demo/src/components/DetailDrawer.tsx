import { useEffect, useRef, type ReactNode } from 'react';
import {
  BUCKETS,
  CASES,
  DATA,
  HEAVY,
  SPLITS,
  cityById,
  evaluate,
  fmtAqi,
  fmtDate,
  fmtSigned,
  getDaily,
  pct,
  provenance,
  vn,
  type AlertCounts,
  type Rec,
  type Split,
  type ThresholdMode,
  type Thresholds,
} from '../data/aqi';

export type DetailTab = 'case' | 'results' | 'method' | 'limits';
const TABS: { key: DetailTab; label: string }[] = [
  { key: 'case', label: 'Ca đang xem' },
  { key: 'results', label: 'Kết quả tổng hợp' },
  { key: 'method', label: 'Phương pháp & cách đọc' },
  { key: 'limits', label: 'Giới hạn & nguồn' },
];

interface Props {
  open: boolean;
  onClose: () => void;
  tab: DetailTab;
  onTab: (t: DetailTab) => void;
  city: string;
  t: string;
  t1: string;
  split: Split;
  rec: Rec | null;
  aqiT: number | null;
  actual: number | null; // CHỈ được truyền khi đã mở thực tế
  revealed: boolean;
  thr: Thresholds;
  thrMode: ThresholdMode;
  activeCase: string | null;
}

const int = (n: number) => n.toLocaleString('vi-VN');
const BASE = 'Ngày mai = hôm nay';

function H3({ children }: { children: ReactNode }) {
  return <h3 className="text-[14.5px] font-bold text-slate-900 mt-5 mb-2 first:mt-0">{children}</h3>;
}
function P({ children }: { children: ReactNode }) {
  return <p className="text-[13.5px] leading-relaxed text-slate-700 mb-2">{children}</p>;
}
function Note({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'amber' }) {
  return (
    <div className={`text-[13px] leading-relaxed rounded-xl border px-3 py-2 mb-2 ${tone === 'amber' ? 'bg-amber-50/70 border-amber-200 text-amber-950' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
      {children}
    </div>
  );
}
const th = 'text-left text-[12px] font-semibold text-slate-500 px-2 py-1.5 border-b border-slate-200';
const td = 'text-[13px] text-slate-800 px-2 py-1.5 border-b border-slate-100 tnum';

function AlertTable({ rows }: { rows: { name: string; a: AlertCounts | undefined }[] }) {
  return (
    <table className="w-full border-collapse mb-2">
      <thead>
        <tr>
          <th className={th}>Mô hình</th>
          <th className={th} title="Báo đúng">Báo đúng</th>
          <th className={th}>Báo nhầm</th>
          <th className={th}>Bỏ sót</th>
          <th className={th}>Không báo đúng</th>
          <th className={th}>Recall</th>
          <th className={th}>Precision</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <td className={`${td} font-semibold`}>{r.name}</td>
            <td className={td}>{r.a ? int(r.a.TP) : '—'}</td>
            <td className={td}>{r.a ? int(r.a.FP) : '—'}</td>
            <td className={td}>{r.a ? int(r.a.FN) : '—'}</td>
            <td className={td}>{r.a ? int(r.a.TN) : '—'}</td>
            <td className={td}>{r.a ? pct(r.a.recall) : '—'}</td>
            <td className={td}>{r.a ? pct(r.a.precision) : '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SplitResults({ split, thrMode, thr }: { split: Split; thrMode: ThresholdMode; thr: Thresholds }) {
  const m = DATA.summaryMetrics;
  const models = [BASE, 'Ridge L1', 'Ridge L2', 'Ridge L3', 'HGB L3'].map((name) => m.models.find((x) => x.split === split && x.model === name));
  const first = models.find(Boolean);
  const paired = m.pairedMae.find((x) => x.split === split && x.block_days === 14 && x.modelA === 'Ridge L3' && x.modelB === BASE);
  const type = thrMode === 'f2' ? 'F2' : '201';
  const al = (name: string) => m.alerts.find((x) => x.split === split && x.model === name && x.threshold_type === type);
  return (
    <div className="rounded-2xl border border-slate-200 p-3 mb-3" data-testid={`results-${split}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
        <h4 className="text-[14px] font-bold text-slate-900">
          Kỳ {SPLITS[split].label}
          {split === 'holdout' && <span className="font-semibold text-slate-600"> · chỉ để đối chiếu</span>}
        </h4>
        <span className="text-[12.5px] text-slate-600 tnum">
          ngày đích {SPLITS[split].rangeLabel} · n = {first ? int(first.n) : '—'} · {first ? int(first.heavy) : '—'} cặp ngày nặng
        </span>
      </div>
      <table className="w-full border-collapse mb-2">
        <thead>
          <tr>
            <th className={th}>Mô hình</th>
            <th className={th}>MAE (điểm AQI)</th>
            <th className={th}>RMSE</th>
          </tr>
        </thead>
        <tbody>
          {models.map((r) =>
            r ? (
              <tr key={r.model} className={r.model === 'Ridge L3' ? 'bg-indigo-50/60' : ''}>
                <td className={`${td} font-semibold`}>{r.model === BASE ? 'Baseline (ngày mai = hôm nay)' : r.model}</td>
                <td className={td}>{vn(r.MAE)}</td>
                <td className={td}>{vn(r.RMSE)}</td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
      {paired && (
        <P>
          ΔMAE (L3 − baseline) = <strong className="tnum">{vn(paired.dMAE)}</strong>; khoảng tin cậy bootstrap 95%{' '}
          <span className="tnum">
            [{vn(paired.lo)}; {vn(paired.hi)}]
          </span>{' '}
          — {paired.lo < 0 && paired.hi < 0 ? 'khoảng không chứa 0.' : 'khoảng chứa 0: chưa đủ bằng chứng kết luận L3 cải thiện MAE ở kỳ này (cũng không có nghĩa hai mô hình tương đương).'}
        </P>
      )}
      <p className="text-[12.5px] font-semibold text-slate-600 mb-1">
        Cảnh báo ngày nặng · ngưỡng {thrMode === 'f2' ? `F2 (L3 ≥ ${thr.l3}, baseline ≥ ${thr.base})` : '201 / 201'}
      </p>
      <AlertTable rows={[{ name: 'Ridge L3', a: al('Ridge L3') }, { name: 'Baseline', a: al(BASE) }]} />
    </div>
  );
}

export function DetailDrawer(p: Props) {
  const { open, onClose, tab, onTab, city, t, t1, split, rec, aqiT, actual, revealed, thr, thrMode, activeCase } = p;
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  // Modal: giữ tiêu điểm trong ngăn, Esc để đóng, trả tiêu điểm về nút mở
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus(); // tiêu điểm vào chính hộp thoại: Space/Enter không vô tình bấm nút Đóng
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab' && panelRef.current) {
        const f = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])')).filter((el) => !el.hasAttribute('disabled'));
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const c = cityById(city);
  const daily = getDaily(city, t);
  const cs = c.stats[split];
  const caseInfo = CASES.find((x) => x.id === activeCase);
  const cityAlerts = thrMode === 'f2' ? { l3: cs.alerts_f2_l3, base: cs.alerts_f2_base } : { l3: cs.alerts_201_l3, base: cs.alerts_201_base };

  const modelRows: { name: string; v: number; main?: boolean }[] = rec
    ? [
        { name: 'Baseline · ngày mai = hôm nay', v: rec.aqi },
        { name: 'Ridge L1 · lịch sử AQI + mùa', v: rec.l1 },
        { name: 'Ridge L2 · + 5 chất ô nhiễm ngày t', v: rec.l2 },
        { name: 'Ridge L3 · + 9 biến thời tiết đến ngày t', v: rec.l3, main: true },
        { name: 'HGB L3 · cùng đặc trưng, mô hình cây', v: rec.hgb },
        ...(revealed ? [{ name: 'Ridge L4 · dùng thời tiết ngày t+1 (chỉ tham chiếu)', v: rec.l4 }] : []),
      ]
    : [];

  return (
    <div className="fixed inset-0 z-50" data-testid="drawer">
      <div className="absolute inset-0 bg-slate-900/25 backdrop-blur-[1.5px] anim-fade" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        className="outline-none anim-drawer absolute right-0 top-0 h-full w-[min(680px,100vw)] bg-white border-l border-slate-200 shadow-[-18px_0_48px_-24px_rgba(31,41,55,0.35)] flex flex-col"
      >
        <header className="px-5 pt-4 pb-3 border-b border-slate-200">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="drawer-title" className="text-[17px] font-bold text-slate-900">
                Chi tiết
              </h2>
              <p className="text-[13px] text-slate-600 tnum" data-testid="drawer-context">
                {c.name} · t = {fmtDate(t)} → t+1 = {fmtDate(t1)} · kỳ {SPLITS[split].label}
              </p>
            </div>
            <button ref={closeRef} type="button" onClick={onClose} className="btn px-2.5 py-1.5 text-[13px]" data-testid="drawer-close">
              Đóng <kbd>Esc</kbd>
            </button>
          </div>
          <div role="tablist" aria-label="Mục chi tiết" className="flex flex-wrap gap-1 mt-3">
            {TABS.map((x) => (
              <button
                key={x.key}
                type="button"
                role="tab"
                id={`tab-${x.key}`}
                aria-selected={tab === x.key}
                aria-controls="drawer-panel"
                data-testid={`tab-${x.key}`}
                onClick={() => onTab(x.key)}
                className={`btn px-2.5 py-1.5 text-[13px] ${tab === x.key ? 'btn-on' : ''}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </header>

        <div id="drawer-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab} className="anim-fade flex-1 overflow-y-auto px-5 py-4">
          {/* ================= CA ĐANG XEM ================= */}
          {tab === 'case' && (
            <div>
              <H3>Dự báo của các mô hình cho ngày t+1</H3>
              {!rec ? (
                <Note>
                  Artifact phát lại không có bản ghi dự báo cho cặp ngày này. AQI quan sát ngày t: <strong>{aqiT === null ? 'thiếu' : fmtAqi(aqiT)}</strong>
                  {revealed && (
                    <>
                      ; AQI quan sát ngày t+1: <strong>{actual === null ? 'thiếu' : fmtAqi(actual)}</strong>
                    </>
                  )}
                  . Demo không suy đoán nguyên nhân dòng bị loại.
                </Note>
              ) : (
                <>
                  <table className="w-full border-collapse mb-2">
                    <thead>
                      <tr>
                        <th className={th}>Mô hình</th>
                        <th className={th}>Dự báo t+1</th>
                        <th className={th}>Thay đổi so với AQI(t)</th>
                        <th className={th}>Sai số = dự báo − thực tế</th>
                      </tr>
                    </thead>
                    <tbody>
                      {modelRows.map((r) => (
                        <tr key={r.name} className={r.main ? 'bg-indigo-50/60' : ''}>
                          <td className={`${td} ${r.main ? 'font-bold' : ''}`}>{r.name}</td>
                          <td className={td}>{fmtAqi(r.v, r.main ? [thr.l3] : [])}</td>
                          <td className={td}>{fmtSigned(r.v - rec.aqi)}</td>
                          <td className={td} data-testid="err-cell">
                            {revealed && actual !== null ? fmtSigned(r.v - actual) : <span className="text-slate-400">đang ẩn</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Note>
                    <strong>Quy ước:</strong> sai số = dự báo − thực tế (dương: dự báo cao hơn thực tế). Đây là sai số của riêng một ca — khác với “mức thay đổi so với AQI(t)” trên thẻ và khác MAE (trung bình |sai số| trên toàn kỳ).
                  </Note>
                  <Note>
                    L1, L2, L3 là ba mô hình được khớp riêng. Chênh lệch giữa chúng trong một ca <strong>không</strong> phải là đóng góp nhân quả của chất ô nhiễm hay thời tiết.
                  </Note>
                  <H3>Quyết định cảnh báo (tính trên giá trị gốc)</H3>
                  <P>
                    L3: <span className="tnum">{fmtAqi(rec.l3, [thr.l3])}</span> {rec.l3 >= thr.l3 ? '≥' : '<'} {thr.l3} → <strong>{rec.l3 >= thr.l3 ? 'có cảnh báo' : 'không cảnh báo'}</strong>. Baseline:{' '}
                    <span className="tnum">{fmtAqi(rec.aqi)}</span> {rec.aqi >= thr.base ? '≥' : '<'} {thr.base} → <strong>{rec.aqi >= thr.base ? 'có cảnh báo' : 'không cảnh báo'}</strong>.
                    {revealed && actual !== null && (
                      <>
                        {' '}
                        Thực tế t+1 = <span className="tnum">{fmtAqi(actual)}</span> ({actual >= HEAVY ? `≥ ${HEAVY}, ngày nặng` : `< ${HEAVY}`}) → L3: <strong>{evaluate(rec.l3, actual, thr.l3).label}</strong>; Baseline:{' '}
                        <strong>{evaluate(rec.aqi, actual, thr.base).label}</strong>.
                      </>
                    )}
                  </P>
                </>
              )}

              <H3>Ghi chú ca tiêu biểu</H3>
              {caseInfo ? (
                revealed ? (
                  <Note>
                    <strong>Ca {caseInfo.n}.</strong> {caseInfo.note}
                  </Note>
                ) : (
                  <Note>Ghi chú của ca {caseInfo.n} chỉ hiện sau khi mở thực tế, để không lộ kết quả.</Note>
                )
              ) : (
                <P>Ngày đang xem được chọn tự do, không thuộc 7 ca tiêu biểu.</P>
              )}

              <H3>Bối cảnh ngày t ({fmtDate(t)})</H3>
              {daily ? (
                <dl className="grid grid-cols-3 gap-2 mb-2">
                  {[
                    ['PM2.5', daily.pm25 === null ? '—' : `${vn(daily.pm25)} µg/m³${daily.pm25_miss ? ' (ô gốc khuyết)' : ''}`],
                    ['Nhiệt độ TB', daily.temp === null ? '—' : `${vn(daily.temp, 1)} °C`],
                    ['Độ ẩm TB', daily.hum === null ? '—' : `${vn(daily.hum, 1)} %`],
                    ['Gió TB', daily.wind === null ? '—' : `${vn(daily.wind)} m/s`],
                    ['Lớp biên (BLH)', daily.blh === null ? '—' : `${vn(daily.blh, 0)} m`],
                    ['Mưa', daily.rain === null ? '—' : `${vn(daily.rain, 1)} mm`],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl border border-slate-200 px-2.5 py-1.5">
                      <dt className="text-[12px] text-slate-500">{k}</dt>
                      <dd className="text-[13.5px] font-semibold text-slate-800 tnum">{v}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <P>Không có dòng dữ liệu ngày này.</P>
              )}
              <P>Giá trị ngữ cảnh lấy từ bảng dữ liệu hồi cứu; không mặc định là đầu vào cuối cùng của mô hình.{daily?.susp ? ' Ngày này có cờ “điểm nghi vấn” trong bảng làm sạch.' : ''}</P>
            </div>
          )}

          {/* ================= KẾT QUẢ TỔNG HỢP ================= */}
          {tab === 'results' && (
            <div>
              <P>Hai kỳ được chấm riêng, không gộp số liệu. Ngưỡng và mô hình được chọn trên Train; Holdout chỉ dùng để đối chiếu.</P>
              <SplitResults split="test" thrMode={thrMode} thr={thr} />
              <SplitResults split="holdout" thrMode={thrMode} thr={thr} />
              <H3>
                {c.name} · kỳ {SPLITS[split].label}
              </H3>
              <P>
                n = {int(cs.n)} cặp ngày, {int(cs.heavy)} cặp ngày nặng · MAE baseline <span className="tnum">{vn(cs.mae_base)}</span> · MAE L3 <span className="tnum">{vn(cs.mae_l3)}</span> (Train: n = {int(c.stats.train.n)}).
              </P>
              <AlertTable rows={[{ name: 'Ridge L3', a: cityAlerts.l3 }, { name: 'Baseline', a: cityAlerts.base }]} />
              {cs.heavy < 30 && (
                <Note tone="amber">
                  Chỉ có {cs.heavy} cặp ngày nặng ở {c.name} trong kỳ này (dưới 30 — quy ước thận trọng của dự án): không đủ cỡ mẫu để kết luận về recall/precision của riêng thành phố.
                </Note>
              )}
              <Note>Chênh lệch về recall/precision giữa L3 và baseline trong các bảng đếm chưa tự chứng minh ý nghĩa thống kê; xem khoảng tin cậy trong báo cáo dự án.</Note>
            </div>
          )}

          {/* ================= PHƯƠNG PHÁP & CÁCH ĐỌC ================= */}
          {tab === 'method' && (
            <div>
              <H3>Bài toán</H3>
              <P>
                Đứng ở cuối ngày <strong>t</strong>, dùng dữ liệu đến hết ngày t để dự báo AQI ngày <strong>t+1</strong> và cảnh báo “ngày nặng” (AQI thực tế t+1 ≥ {HEAVY}). Demo là <strong>phát lại hồi cứu</strong> các dự báo đã lưu, không phải hệ dự báo thời gian thực.
              </P>
              <H3>Quy trình</H3>
              <ol className="list-decimal pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>Dữ liệu: AQI và chất ô nhiễm theo ngày của CPCB (qua Kaggle, <code>city_day.csv</code>); khí tượng ERA5 (qua Open-Meteo).</li>
                <li>Chia theo ngày đích t+1: Train ≤ 30/06/2019 (n = 5.741) · Test 01/07/2019–29/02/2020 (n = 1.947) · Holdout 01/03–01/07/2020 (n = 975).</li>
                <li>Mô hình: baseline “ngày mai = hôm nay”; Ridge L1 (lịch sử AQI + mùa), L2 (+ chất ô nhiễm ngày t), <strong>L3 (+ thời tiết đến ngày t) — mô hình chính</strong>; HGB L3 để so sánh. L4 dùng thời tiết ngày đích nên chỉ là tham chiếu hồi cứu.</li>
                <li>Siêu tham số và ngưỡng chọn bằng kiểm định chéo theo thời gian (4 lần chia) chỉ trong Train.</li>
                <li>Đánh giá trên Test; Holdout để đối chiếu bổ sung. Khoảng tin cậy: bootstrap theo khối 14 ngày (B = 4.000, seed = 0).</li>
              </ol>
              <H3>Hai loại mốc — đừng nhầm</H3>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>
                  <strong>Ngưỡng cảnh báo của dự báo</strong> (nét đứt trên thước): chế độ F2 — L3 ≥ 166, baseline ≥ 160, chọn trên dự báo out-of-fold của Train để ưu tiên recall; chế độ 201/201 — cả hai dùng 201.
                </li>
                <li>
                  <strong>Mốc ngày nặng thực tế</strong> (nét liền): AQI(t+1) ≥ {HEAVY}, cố định, dùng để chấm đúng/sai.
                </li>
                <li>Bốn kết quả: Báo đúng (có báo, thực tế nặng) · Bỏ sót (không báo, thực tế nặng) · Báo nhầm (có báo, thực tế không nặng) · Không cảnh báo đúng.</li>
              </ul>
              <H3>Quy tắc số</H3>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>Quyết định cảnh báo tính trên giá trị gốc, không làm tròn trước. Dự báo hiển thị 2 chữ số thập phân; khi cách ngưỡng ≤ 1,5 điểm thì hiện đủ 6 chữ số (ví dụ 165,973826 &lt; 166).</li>
                <li>Mức thay đổi trên thẻ dự báo = L3(t+1) − AQI(t); trên thẻ thực tế = AQI thực tế(t+1) − AQI(t). ▲ đỏ = tăng, ▼ xanh = giảm, luôn kèm dấu.</li>
                <li>Baseline luôn bằng AQI(t) nên mức thay đổi của baseline luôn là 0 và không được lặp lại trên thẻ.</li>
              </ul>
              <H3>Thang màu AQI (CPCB)</H3>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2">
                {BUCKETS.map((b) => (
                  <li key={b.key} className="flex items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[13px]">
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: b.color }} aria-hidden="true" />
                    <span>
                      <strong>{b.name}</strong> <span className="text-slate-500">({b.en})</span> <span className="tnum">{b.range}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <P>Dự báo là số thực: giá trị dưới 201 được xếp vào “Trung bình”, từ 201 trở lên là “Kém”, khớp với mốc ngày nặng.</P>
              <H3>Cách đọc mini map</H3>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>Mỗi trụ là một thành phố; màu theo thang CPCB; chiều cao tỉ lệ tuyến tính với giá trị và chỉ để so sánh tương đối. Map không có thanh đo vì phối cảnh 2,5D khiến đo bằng mắt dễ sai — hãy đọc con số trên đầu trụ.</li>
                <li>Số trên trụ làm tròn đến đơn vị; giá trị đầy đủ nằm ở thẻ và thước. Trụ nét đứt ghi “thiếu” nghĩa là không có giá trị (không phải 0).</li>
                <li>Vòng tròn và viền đậm chỉ đánh dấu thành phố đang chọn, không mang nghĩa AQI.</li>
                <li>8 trụ là 8 điểm đo rời rạc; vùng giữa các trụ không được nội suy. Vị trí chân trụ là sơ đồ: vì các thành phố phía Bắc rất sát nhau ở tỉ lệ này (Delhi–Gurugram chỉ khoảng 30 km), chân trụ được dịch nhẹ để không che nhau — Delhi gần 2° về phía đông, các thành phố khác dưới 1°; thứ tự Bắc–Nam, Đông–Tây được giữ nguyên. Đường viền Ấn Độ là hình khái quát.</li>
              </ul>
              <H3>Cách đọc thước, biểu đồ và dòng thời gian</H3>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>Thước: 0–500 theo tỉ lệ tuyến tính. Vùng “&gt;500” là vùng nén (chỉ giữ thứ tự), nhãn có ký hiệu » và luôn ghi số thật.</li>
                <li>Biểu đồ cột: 10 ngày lịch đến hết ngày t (màu đặc), cột dự báo L3 (gạch chéo), cột thực tế (viền đậm) chỉ có sau khi mở. Ngày thiếu vẽ khung nét đứt “thiếu”. Khi thực tế đang ẩn, trục tung chỉ tính từ các giá trị đã hiển thị.</li>
                <li>Dòng thời gian: chỉ tô AQI quan sát đến hết ngày t (và t+1 sau khi mở); các ngày sau đó để trống. Khung nét đứt = thiếu AQI quan sát.</li>
              </ul>
            </div>
          )}

          {/* ================= GIỚI HẠN & NGUỒN ================= */}
          {tab === 'limits' && (
            <div>
              <H3>Nguồn dữ liệu</H3>
              <P>
                CPCB qua Kaggle (<code>city_day.csv</code>) · ERA5 qua Open-Meteo (CC BY 4.0). Dự báo phát lại lấy từ <code className="break-all">{provenance('predictions_artifact')}</code> (commit <code>{provenance('predictions_commit').slice(0, 7)}</code>), gồm {int(Number(provenance('total_rows')))} cặp ngày: {int(Number(provenance('test_rows')))} Test và {int(Number(provenance('holdout_rows')))} Holdout.
              </P>
              <H3>Giới hạn còn mở</H3>
              <Note tone="amber">
                <strong>F01 — rò rỉ dữ liệu trong tiền xử lý: còn mở.</strong> Đặc trưng được cắt theo ngày t trên bảng đã làm sạch hồi cứu (nội suy tuyến tính ≤ 14 ngày, gắn cờ ngoại lai trên toàn chuỗi), nên chưa chứng minh được tính nhân quả đầu–cuối từ dữ liệu thô. Theo báo cáo DA/RA của dự án, kiểm thử walk-forward (V07) thấy 57/8.912 dòng đổi đặc trưng, không dòng nào thuộc Test/Holdout, MAE Test L3 19,517 so với 19,519. Kết quả này chưa được chạy lại trong bản demo và <strong>không</strong> có nghĩa là đã loại bỏ hoàn toàn rò rỉ.
              </Note>
              <Note tone="amber">
                <strong>F02 — tái lập chuỗi notebook:</strong> theo tài liệu dự án, notebook 04 (ghép thời tiết) chưa được nghiệm thu tái lập đầy đủ.
              </Note>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>Kỳ Test và Holdout là hai giai đoạn riêng, không trộn dữ liệu.</li>
                <li>Ngưỡng cảnh báo chọn trên Train, không chỉnh theo Test/Holdout. Holdout không dùng để chọn mô hình hay ngưỡng.</li>
                <li>{String((DATA.provenance.holdout_ci as Record<string, string> | undefined)?.conclusion ?? '').replace(/^"|"$/g, '')}</li>
                <li>Holdout (ngày đích 01/03–01/07/2020) chỉ có 18 cặp ngày nặng trên 975 cặp, nên recall/precision ở kỳ này dao động mạnh. Không gọi toàn bộ giai đoạn này là “phong tỏa”.</li>
                <li>Nơi có dưới 30 cặp ngày nặng (ví dụ các thành phố miền Nam) được coi là không đủ cỡ mẫu để kết luận về recall/precision — đây là quy ước thận trọng của dự án, không phải quy tắc thống kê phổ quát. Số liệu gộp theo nhóm không được gán cho từng thành phố.</li>
                <li>Khoảng tin cậy của ΔMAE là cho sai số trung bình toàn kỳ, không phải khoảng dự báo của từng ngày.</li>
                <li>Các ca tiêu biểu là ví dụ minh họa có thật, không đại diện cho toàn tập. Tương quan hay chênh lệch giữa các mô hình trong một ca không phải quan hệ nhân quả.</li>
              </ul>
              <H3>Đã kiểm trong bản demo này</H3>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>AQI(t) và AQI(t+1) của cả 2.922 bản ghi khớp <code>data/processed/air_quality_8cities_weather.csv</code>; AQI(t+1) khớp <code>data/raw/city_day.csv</code> (0 dòng lệch).</li>
                <li>MAE và bảng đếm cảnh báo (cả hai chế độ ngưỡng, cả hai kỳ) tính lại từ 2.922 bản ghi khớp số tổng hợp trong tệp dữ liệu.</li>
              </ul>
              <H3>Chưa kiểm</H3>
              <ul className="list-disc pl-5 text-[13.5px] leading-relaxed text-slate-700 mb-2 space-y-1">
                <li>Giá trị dự báo L1–L3/HGB chưa được đối chiếu lại với tệp CSV gốc của artifact, vì tệp này không có trên nhánh main; chỉ có thông tin nguồn gốc (commit, SHA-256 <code className="break-all">{provenance('predictions_sha256').slice(0, 16)}…</code>).</li>
                <li>Khoảng tin cậy bootstrap, siêu tham số và số liệu F01 được lấy từ tệp dữ liệu/tài liệu dự án, chưa chạy lại mô hình.</li>
                <li>Khoảng tin cậy ΔMAE ở Holdout: demo dùng [−2,70; +0,48] theo artifact RA/DA; tài liệu dự án ghi một script khác cho [−2,80; +0,50]. Hai phiên bản chưa được đối chiếu lại ở đây; cả hai đều chứa 0 nên diễn giải không đổi.</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
