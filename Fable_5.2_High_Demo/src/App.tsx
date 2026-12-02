import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CASES, CITIES, SPLITS, addDays, cityById, fmtAqi, fmtDate, getRec, getThr, obsAqi, type MapMode, type Split, type ThresholdMode } from './data/aqi';
import { focusedByKeyboard } from './hooks';
import { MiniMap } from './components/MiniMap';
import { Timeline } from './components/Timeline';
import { Cards } from './components/Cards';
import { AqiRuler } from './components/AqiRuler';
import { BarChart } from './components/BarChart';
import { DetailDrawer, type DetailTab } from './components/DetailDrawer';

const INTERACTIVE_ROLES = new Set(['button', 'radio', 'tab', 'switch', 'slider', 'link', 'checkbox']);

export default function App() {
  // Khởi động ở Ca 1 (Gurugram, t = 19/11/2019, kỳ Test), thực tế đang ẩn
  const [city, setCity] = useState('Gurugram');
  const [split, setSplit] = useState<Split>('test');
  const [t, setT] = useState('2019-11-19');
  const [lastT, setLastT] = useState<Record<Split, string>>({ test: '2019-11-19', holdout: '2020-05-26' });
  const [thrMode, setThrMode] = useState<ThresholdMode>('f2');
  const [revealed, setRevealed] = useState(false);
  const [alwaysReveal, setAlwaysReveal] = useState(false);
  const [mapMode, setMapMode] = useState<MapMode>('aqi_t');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<DetailTab>('case');
  const [helpOpen, setHelpOpen] = useState(false);
  const [shortcutsOn, setShortcutsOn] = useState(true);
  const helpRef = useRef<HTMLDivElement | null>(null);

  const t1 = addDays(t, 1);
  const thr = getThr(thrMode);
  const rec = getRec(city, t, split);
  const aqiT = obsAqi(city, t);
  const l3 = rec ? rec.l3 : null;
  // Giá trị thực tế CHỈ rời khỏi lớp dữ liệu khi đã mở → không thể lộ qua DOM, tooltip, trục hay màu
  const actual = revealed ? obsAqi(city, t1) : null;
  const effMapMode: MapMode = !revealed && mapMode === 'actual_t1' ? 'aqi_t' : mapMode;
  const activeCase = CASES.find((c) => c.city === city && c.t === t && c.split === split)?.id ?? null;

  const mapValues = useMemo(
    () =>
      CITIES.map((c) => {
        if (effMapMode === 'aqi_t') return obsAqi(c.id, t);
        if (effMapMode === 'pred_l3') return getRec(c.id, t, split)?.l3 ?? null;
        return revealed ? obsAqi(c.id, t1) : null;
      }),
    [effMapMode, t, t1, split, revealed],
  );

  /* ---------- Thao tác: đổi lựa chọn thì ẩn lại thực tế (trừ khi bật “Luôn mở”) ---------- */
  const selectCity = useCallback(
    (id: string) => {
      if (id === city) return;
      setCity(id);
      setRevealed(alwaysReveal);
    },
    [city, alwaysReveal],
  );
  const selectT = useCallback(
    (next: string) => {
      if (next === t) return;
      setT(next);
      setLastT((p) => ({ ...p, [split]: next }));
      setRevealed(alwaysReveal);
    },
    [t, split, alwaysReveal],
  );
  const selectSplit = useCallback(
    (s: Split) => {
      if (s === split) return;
      setSplit(s);
      setT(lastT[s]);
      setRevealed(alwaysReveal);
    },
    [split, lastT, alwaysReveal],
  );
  const selectCase = useCallback(
    (id: string) => {
      const c = CASES.find((x) => x.id === id);
      if (!c || (c.city === city && c.t === t && c.split === split)) return;
      setCity(c.city);
      setSplit(c.split);
      setT(c.t);
      setLastT((p) => ({ ...p, [c.split]: c.t }));
      setRevealed(alwaysReveal);
    },
    [city, t, split, alwaysReveal],
  );
  const toggleReveal = useCallback(() => setRevealed((r) => !r), []);
  const closeDetail = useCallback(() => setDetailOpen(false), []);

  /* ---------- Phím tắt ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; // không cản phím của trình duyệt / công nghệ hỗ trợ
      if (detailOpen) return; // modal tự xử lý phím của nó
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName ?? '';
      if (e.key === 'Escape') {
        if (helpOpen) setHelpOpen(false);
        return;
      }
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return; // không cản ô nhập liệu
      if (!shortcutsOn) return;
      const role = el?.getAttribute?.('role') ?? '';
      const onControl = tag === 'BUTTON' || tag === 'A' || INTERACTIVE_ROLES.has(role);
      const kbFocused = onControl && focusedByKeyboard();

      if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        selectCity(CITIES[Number(e.key) - 1].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (kbFocused && (role === 'radio' || role === 'tab')) return;
        e.preventDefault();
        const dates = SPLITS[split].tDates;
        const i = dates.indexOf(t);
        const d = (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 7 : 1);
        const j = Math.min(dates.length - 1, Math.max(0, i + d));
        selectT(dates[j]);
      } else if (e.key === ' ') {
        if (kbFocused) return; // người dùng bàn phím: Space kích hoạt nút đang được chọn
        e.preventDefault();
        toggleReveal();
      } else if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setHelpOpen(false);
        setDetailOpen(true);
      } else if (e.key === '?') {
        e.preventDefault();
        setHelpOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detailOpen, helpOpen, shortcutsOn, split, t, selectCity, selectT, toggleReveal]);

  // Đóng bảng phím tắt khi bấm ra ngoài
  useEffect(() => {
    if (!helpOpen) return;
    const onDown = (e: PointerEvent) => {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) setHelpOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [helpOpen]);

  const c = cityById(city);
  const live =
    `${c.name}, kỳ ${SPLITS[split].label}, ngày t ${fmtDate(t)}. ` +
    `AQI hôm nay ${aqiT === null ? 'thiếu' : fmtAqi(aqiT)}. Dự báo L3 cho ${fmtDate(t1)}: ${l3 === null ? 'không có bản ghi' : fmtAqi(l3, [thr.l3])}. ` +
    (revealed ? `Thực tế: ${actual === null ? 'thiếu' : fmtAqi(actual)}.` : 'Thực tế đang ẩn.');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e3e6df]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-5 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center shrink-0" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="text-[16px] font-bold text-slate-900 leading-tight truncate">Air Project · Dự báo AQI ngày hôm sau</h1>
              <p className="text-[12.5px] text-slate-600 leading-tight">8 thành phố Ấn Độ · phát lại hồi cứu, không phải thời gian thực</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <div className="flex items-center gap-1.5">
              <span className="text-[12.5px] text-slate-600" id="thr-label">
                Ngưỡng báo
              </span>
              <div role="radiogroup" aria-labelledby="thr-label" className="flex rounded-xl bg-slate-100/80 p-0.5 gap-0.5">
                {(
                  [
                    ['f2', 'F2 · 166 / 160', 'Chọn trên Train để ưu tiên recall: L3 ≥ 166, baseline ≥ 160'],
                    ['201', '201 / 201', 'L3 ≥ 201, baseline ≥ 201'],
                  ] as [ThresholdMode, string, string][]
                ).map(([k, label, title]) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={thrMode === k}
                    title={title}
                    data-testid={`thr-${k}`}
                    onClick={() => setThrMode(k)}
                    className={`px-2.5 py-1.5 rounded-[10px] text-[12.5px] font-semibold cursor-pointer tnum transition-all duration-150 active:scale-[0.97] ${
                      thrMode === k ? 'bg-white text-indigo-800 shadow-[0_1px_3px_rgba(31,41,55,0.14)]' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={alwaysReveal}
              data-testid="always-reveal"
              onClick={() => {
                const next = !alwaysReveal;
                setAlwaysReveal(next);
                setRevealed(next);
              }}
              className={`btn px-2.5 py-1.5 text-[12.5px] ${alwaysReveal ? 'btn-on' : ''}`}
            >
              <span className={`relative inline-block w-7 h-4 rounded-full transition-colors duration-200 ${alwaysReveal ? 'bg-indigo-500' : 'bg-slate-300'}`} aria-hidden="true">
                <span className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform duration-200 ${alwaysReveal ? 'translate-x-3' : ''}`} />
              </span>
              Luôn mở thực tế
            </button>

            <div className="relative" ref={helpRef}>
              <button type="button" className={`btn px-2.5 py-1.5 text-[12.5px] ${helpOpen ? 'btn-on' : ''}`} aria-expanded={helpOpen} aria-controls="help-pop" onClick={() => setHelpOpen((v) => !v)} data-testid="help-btn">
                Phím tắt <kbd>?</kbd>
              </button>
              {helpOpen && (
                <div id="help-pop" role="group" aria-label="Phím tắt" data-testid="help-pop" className="anim-pop absolute right-0 top-[calc(100%+8px)] w-[330px] panel p-3.5 z-40">
                  <ul className="text-[13px] text-slate-700 space-y-1.5">
                    <li className="flex items-center justify-between gap-2">
                      <span>Chọn thành phố</span>
                      <span><kbd>1</kbd> – <kbd>8</kbd></span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Lùi / tiến 1 ngày (giữ Shift: 7 ngày)</span>
                      <span><kbd>←</kbd> <kbd>→</kbd></span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Mở / ẩn thực tế</span>
                      <kbd>Space</kbd>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span>Mở chi tiết · đóng</span>
                      <span><kbd>D</kbd> · <kbd>Esc</kbd></span>
                    </li>
                  </ul>
                  <ol className="grid grid-cols-2 gap-x-3 gap-y-1 mt-3 pt-3 border-t border-slate-200 text-[13px] text-slate-700">
                    {CITIES.map((x) => (
                      <li key={x.id} className="flex items-center gap-1.5">
                        <kbd>{x.num}</kbd> {x.name}
                      </li>
                    ))}
                  </ol>
                  <label className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-200 text-[13px] text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={shortcutsOn} onChange={(e) => setShortcutsOn(e.target.checked)} data-testid="shortcuts-toggle" className="w-4 h-4 accent-indigo-600" />
                    Bật phím tắt một ký tự
                  </label>
                  <p className="text-[12px] text-slate-500 mt-1.5">Phím tắt tự tắt khi đang gõ trong ô nhập, khi mở Chi tiết, hoặc khi giữ Ctrl/Alt/⌘.</p>
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary px-3 py-1.5 text-[13px]"
              data-testid="detail-btn"
              onClick={() => {
                setHelpOpen(false);
                setDetailOpen(true);
              }}
            >
              Chi tiết <kbd>D</kbd>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-5 py-3 space-y-3">
        <Timeline split={split} onSplit={selectSplit} t={t} onT={selectT} city={city} revealed={revealed} activeCase={activeCase} onCase={selectCase} />

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(440px,37%)_minmax(0,1fr)] gap-3 items-start">
          <MiniMap values={mapValues} mode={effMapMode} onMode={setMapMode} selected={city} onSelect={selectCity} revealed={revealed} t={t} t1={t1} />
          <div className="space-y-3 min-w-0">
            <Cards t={t} t1={t1} aqiT={aqiT} l3={l3} hasRec={!!rec} actual={actual} revealed={revealed} thr={thr} onReveal={() => setRevealed(true)} onHide={() => setRevealed(false)} />
            <AqiRuler aqiT={aqiT} l3={l3} actual={actual} revealed={revealed} thr={thr} />
            <BarChart city={city} t={t} t1={t1} l3={l3} actual={actual} revealed={revealed} thr={thr} />
          </div>
        </div>
      </main>

      <p className="sr-only" aria-live="polite" data-testid="live">
        {live}
      </p>

      <DetailDrawer
        open={detailOpen}
        onClose={closeDetail}
        tab={detailTab}
        onTab={setDetailTab}
        city={city}
        t={t}
        t1={t1}
        split={split}
        rec={rec}
        aqiT={aqiT}
        actual={actual}
        revealed={revealed}
        thr={thr}
        thrMode={thrMode}
        activeCase={activeCase}
      />
    </div>
  );
}
