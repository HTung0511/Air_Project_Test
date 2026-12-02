"""Đối chiếu độc lập dữ liệu demo với repository Air_Project_Test.

Chạy:  python3 scripts/verify_data.py <đường dẫn tới bản clone Air_Project_Test>

Kiểm:
 1. MAE và bảng đếm cảnh báo tính lại từ 2.922 bản ghi so với summaryMetrics trong JSON.
 2. AQI(t), AQI(t+1) của từng bản ghi so với data/processed/air_quality_8cities_weather.csv.
 3. AQI(t+1) so với data/raw/city_day.csv.
KHÔNG kiểm: giá trị dự báo L1–L3/HGB (tệp R2_B04_baseline_predictions.csv không có trên nhánh main).
"""
import csv, json, os, sys

repo = sys.argv[1] if len(sys.argv) > 1 else '.'
here = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(here, '..', 'src', 'data', 'aqiDemoData.json'), encoding='utf-8'))
R = d['records']
ok = True

def check(cond, msg):
    global ok
    print(('OK   ' if cond else 'FAIL ') + msg)
    ok = ok and cond

for s in ('test', 'holdout'):
    rs = [r for r in R if r['s'] == s]
    for key, name in (('aqi', 'Ngày mai = hôm nay'), ('l1', 'Ridge L1'), ('l2', 'Ridge L2'), ('l3', 'Ridge L3'), ('hgb', 'HGB L3')):
        mae = sum(abs(r[key] - r['y']) for r in rs) / len(rs)
        ref = next(m for m in d['summaryMetrics']['models'] if m['split'] == s and m['model'] == name)
        check(abs(mae - ref['MAE']) < 1e-4 and ref['n'] == len(rs), f'{s} MAE {name}: {mae:.4f} (JSON {ref["MAE"]:.4f})')
    for key, name, typ, thr in (('l3', 'Ridge L3', 'F2', 166), ('aqi', 'Ngày mai = hôm nay', 'F2', 160), ('l3', 'Ridge L3', '201', 201), ('aqi', 'Ngày mai = hôm nay', '201', 201)):
        tp = sum(r[key] >= thr and r['y'] >= 201 for r in rs); fp = sum(r[key] >= thr and r['y'] < 201 for r in rs)
        fn = sum(r[key] < thr and r['y'] >= 201 for r in rs); tn = len(rs) - tp - fp - fn
        ref = next(a for a in d['summaryMetrics']['alerts'] if a['split'] == s and a['model'] == name and a['threshold_type'] == typ)
        check((tp, fp, fn, tn) == (ref['TP'], ref['FP'], ref['FN'], ref['TN']), f'{s} {name} @{typ}: TP/FP/FN/TN = {tp}/{fp}/{fn}/{tn}')

proc = os.path.join(repo, 'Air-Project-main', 'data', 'processed', 'air_quality_8cities_weather.csv')
rawp = os.path.join(repo, 'Air-Project-main', 'data', 'raw', 'city_day.csv')
if os.path.exists(proc):
    rows = {(r['City'], r['Date'][:10]): r for r in csv.DictReader(open(proc, encoding='utf-8'))}
    bad = sum(1 for r in R if (r['c'], r['t']) not in rows or (r['c'], r['t1']) not in rows or float(rows[(r['c'], r['t'])]['AQI']) != r['aqi'] or float(rows[(r['c'], r['t1'])]['AQI']) != r['y'])
    check(bad == 0, f'{len(R)} bản ghi: AQI(t), AQI(t+1) khớp CSV processed (lệch: {bad})')
else:
    print('SKIP không thấy', proc)
if os.path.exists(rawp):
    raw = {(r['City'], r['Date']): r.get('AQI') for r in csv.DictReader(open(rawp, encoding='utf-8'))}
    bad = sum(1 for r in R if raw.get((r['c'], r['t1'])) in (None, '') or float(raw[(r['c'], r['t1'])]) != r['y'])
    check(bad == 0, f'AQI(t+1) khớp raw city_day.csv (lệch: {bad})')
else:
    print('SKIP không thấy', rawp)
print('KẾT QUẢ:', 'ĐẠT' if ok else 'CÓ LỖI')
sys.exit(0 if ok else 1)
