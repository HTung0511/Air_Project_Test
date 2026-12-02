# Bàn giao · Demo phát lại dự báo AQI ngày hôm sau (8 thành phố Ấn Độ)

Demo là **phát lại hồi cứu** các dự báo đã lưu của dự án Air Project, không phải hệ dự báo thời gian thực.
Không có số liệu nào được tạo mới: tệp `src/data/aqiDemoData.json` được sao chép nguyên vẹn từ `Demo-Carbon/src/data/` trên nhánh `main`.

## 1. Chạy demo

```bash
npm install
npm run dev        # chạy thử khi phát triển
npm run build      # tạo dist/index.html (một tệp duy nhất, đã nhúng JS/CSS/dữ liệu)
npm run preview    # xem bản build
```

`dist/index.html` có thể mở trực tiếp bằng trình duyệt (`file://`). Không dùng phông chữ, bản đồ hay API bên ngoài.

Phím tắt: `1`–`8` chọn thành phố · `←` `→` đổi ngày (giữ Shift: 7 ngày) · `Space` mở/ẩn thực tế · `D` mở chi tiết · `Esc` đóng · `?` bảng phím tắt.

| Phím | Thành phố | Phím | Thành phố |
|---|---|---|---|
| 1 | Delhi | 5 | Amritsar |
| 2 | Gurugram | 6 | Hyderabad |
| 3 | Lucknow | 7 | Bengaluru |
| 4 | Jaipur | 8 | Chennai |

## 2. Thay đổi chính và lý do

| Phần | Thay đổi | Lý do |
|---|---|---|
| Màn hình chính | Bỏ toàn bộ chú thích dài (nguồn, F01, thang màu, phương pháp); chỉ giữ nhãn ngắn: thành phố, t/t+1, dự báo, thực tế, baseline, kỳ, ngưỡng, trạng thái thiếu/ẩn | Người thuyết trình nói bằng lời; nội dung đầy đủ nằm ở ngăn **Chi tiết** (4 tab). F01 vẫn ghi là **còn mở**. |
| Màu sắc | Nền sáng, nút và hộp màu nhạt; không còn nút vàng trên nền tối. Màu nhấn của giao diện là chàm, tách khỏi màu CPCB | Theo yêu cầu; tránh nhầm màu chọn với màu AQI. |
| Mini map 2,5D | 8 trụ tròn, số dưới chân, giá trị trên đầu trụ, vòng chọn mờ trượt giữa các chân trụ; không có thanh đo và không có dải chú thích | Phối cảnh làm đo bằng mắt dễ sai → đọc số. Giá trị thiếu vẽ đĩa nét đứt ghi “thiếu”, không gán 0. |
| Thước AQI | Một dải ngang; Baseline và L3 trỏ từ trên, thực tế trỏ từ dưới; ngưỡng cảnh báo nét đứt (nhãn trên), mốc ngày nặng 201 nét liền (nhãn dưới); nhãn tự đẩy tách; vùng “>500” có ký hiệu » và số thật | Phân vai hai loại mốc; không cắt cụt giá trị vượt thang. |
| Diễn biến AQI | Biểu đồ **cột**: 10 ngày quan sát đến hết t, cột dự báo L3 (gạch chéo), cột thực tế (viền đậm) chỉ có sau khi mở | Theo yêu cầu; phân biệt bằng hoa văn + ký hiệu + chữ, không chỉ màu. |
| Thẻ | Thẻ dự báo: “▲ +71,35 so với AQI hôm nay”. Thẻ thực tế: “▲ +75 so với AQI hôm qua”, rồi hai dòng kết quả riêng cho Ridge L3 và Baseline | Tách mức thay đổi AQI khỏi kết quả cảnh báo. |
| Chống lộ kết quả | Giá trị thực tế chỉ rời lớp dữ liệu khi đã mở: không có trong DOM, tooltip, nhãn trợ năng, trục, màu. Ca tiêu biểu đặt tên trung tính “1…7”; dải ngày chỉ tô AQI đến hết ngày t | Tránh lộ t+1 qua kênh phụ. |
| Chuyển động | Vòng chọn trượt, trụ/cột/con trỏ nội suy vị trí (nhãn số luôn là số thật), ngăn chi tiết trượt vào, phản hồi nút. Tất cả chạy một lần, dưới 0,6 giây | Giúp theo dõi thay đổi; `prefers-reduced-motion` → chuyển tức thời. |
| Phím tắt | 1–8 chọn thành phố, có bảng số ↔ tên và công tắc tắt phím một ký tự | Không cản ô nhập liệu, modal, tổ hợp Ctrl/Alt/⌘. |

Khác biệt cần biết so với Demo-Carbon:

- Bảng “Lời dẫn & Checklist” trong ứng dụng đã bỏ; ghi chú ca nằm ở tab “Ca đang xem” và chỉ hiện sau khi mở thực tế. Tài liệu lời dẫn gốc vẫn ở `Demo-Carbon/deliverables/` trong repository.
- Số thứ tự thành phố được xếp lại theo vùng (Bắc → Nam) như bảng trên.
- Trên map, chân trụ là **sơ đồ**: Delhi dịch gần 2° về phía đông, các thành phố khác dưới 1°, để trụ và nhãn không che nhau (Delhi–Gurugram chỉ cách ~30 km). Điều này được ghi trong tab “Phương pháp & cách đọc”.
- Số trên trụ làm tròn đến đơn vị; giá trị đầy đủ ở thẻ và thước.

## 3. Đã kiểm thử

Môi trường: Chromium headless (Playwright 1.49) trên Linux, mở `dist/index.html` qua `file://`. Phông hệ thống của máy kiểm là DejaVu Sans (rộng hơn Segoe UI / SF).

Kích thước: **1280×720, 1280×800, 1440×900**. Kết quả: **339/339 phép kiểm đạt** (`scripts/ui-test.cjs`). Ảnh chụp ở `docs/screenshots/`.

- Ẩn thực tế: giá trị t+1 không xuất hiện trong văn bản, thuộc tính `aria-label`/`title`, chữ SVG; không có con trỏ thực tế trên thước; chế độ “Thực tế” của map bị khóa; trục cột không đổi theo giá trị ẩn.
- Mở/ẩn bằng Space và bằng nút; đổi thành phố/ngày thì tự ẩn lại; “Luôn mở thực tế” hoạt động.
- Phím 1–8 và bấm 8 trụ / 8 nút đều chọn đúng; ngày được giữ khi đổi thành phố.
- Gõ số trong ô ngày không đổi thành phố; Ctrl+số bị bỏ qua; tắt phím tắt thì số bị bỏ qua; trong ngăn Chi tiết phím tắt không tác động, tiêu điểm bị giữ trong hộp thoại và trả về nút mở khi đóng.
- Người dùng bàn phím: Tab tới nút rồi Space → kích hoạt đúng nút đó; Enter trên trụ được Tab tới → chọn trụ.
- Ngày thiếu (Amritsar 25–26/08/2019): giữ nguyên lựa chọn, báo “Không có bản ghi dự báo” / “Thiếu AQI quan sát”, không còn số của ca trước; trụ ghi “thiếu”.
- Sát ngưỡng: 165,973826 < 166 → không báo → Bỏ sót (F2); 200,945807 < 201 → không báo (chế độ 201).
- Vượt 500: 659 hiện “659 »” trong vùng >500; hai con trỏ cùng vượt 500 không chồng nhau; trục cột nới tới 700.
- Chồng nhãn / tràn: không có ở các ca trên và ở 140 tổ hợp thành phố–ngày ngẫu nhiên (70 + 35 + 35) — thước, cột, map, thẻ, tên thành phố, không cuộn ngang. Giá trị thực tế và kết quả cảnh báo của các tổ hợp này khớp dữ liệu.
- Hai kỳ: mỗi kỳ nhớ ngày riêng; ngày ngoài kỳ bị từ chối kèm thông báo, không tự nhảy.
- Chuyển động: vòng chọn đang trượt ở ~100 ms; với `prefers-reduced-motion` vòng và cột về đích ngay, nội dung hiện đủ.
- Không có yêu cầu mạng và không có lỗi console khi chạy từ `file://`.

Số đo tham khảo trên máy kiểm: tải trang ~0,2 giây; 30 lần đổi ngày liên tiếp ~0,35–0,48 giây.

## 4. Lỗi đã tái hiện và đã sửa

| Lỗi | Cách sửa |
|---|---|
| Space sau khi bấm chuột vào nút thành phố không mở thực tế (trình duyệt bật `:focus-visible` ngay khi nhấn phím) | Tự theo dõi tiêu điểm đến từ Tab hay chuột. |
| Esc không đóng bảng phím tắt khi tiêu điểm ở ô chọn | Xử lý Esc trước khi bỏ qua ô nhập. |
| Space trong ngăn Chi tiết vô tình bấm nút Đóng | Tiêu điểm ban đầu đặt vào hộp thoại. |
| Bộ chọn chế độ của map bị cắt chữ; tên thành phố bị cắt; tiêu đề thẻ xuống dòng | Bố cục lại, rút nhãn. |
| Nhãn trụ che số chân trụ ở cụm phía Bắc và ở Hyderabad/Chennai | Giãn sơ đồ chân trụ. |
| Nhãn cột “Dự báo L3” và “Thực tế · ẩn” chồng nhau; hai dòng “không có / bản ghi” chạm nhau; baseline nét đứt chạy xuyên nhãn giá trị | Rút nhãn, tách dòng, thêm nền nhãn. |
| Tương phản thấp: chữ trên dải “Nguy hại”, tùy chọn bị khóa | Đậm màu chữ. |

## 5. Chưa kiểm tra

- Máy chiếu thật, Windows/macOS, Firefox, Safari, màn hình cảm ứng, cửa sổ hẹp hơn 1280 px.
- Trình đọc màn hình thật (NVDA, VoiceOver). Mới kiểm cấu trúc: vai trò, nhãn, thứ tự Tab, vùng `aria-live`.
- Tương phản mới tính cho một số cặp màu chính, chưa quét toàn bộ.
- “Offline” mới kiểm ở mức: mở từ `file://`, không phát sinh yêu cầu mạng. Chưa thử ngắt mạng trên máy trình chiếu.
- Hiệu năng trên máy cấu hình thấp.

## 6. Nguồn và điều kiện kiểm chứng số liệu

Đã kiểm lại (`python3 scripts/verify_data.py <bản clone Air_Project_Test>`):

- AQI(t) và AQI(t+1) của cả 2.922 bản ghi khớp `Air-Project-main/data/processed/air_quality_8cities_weather.csv`; AQI(t+1) khớp `data/raw/city_day.csv` (0 dòng lệch).
- MAE của 5 mô hình và bảng đếm cảnh báo (L3 và baseline, ngưỡng F2 và 201, cả hai kỳ) tính lại từ 2.922 bản ghi khớp số tổng hợp trong JSON. Ví dụ Test: MAE baseline 23,47 → L3 19,52; F2: L3 377/113/12/1.445, baseline 374/143/15/1.415.

Chưa kiểm, chỉ dẫn lại từ tài liệu dự án:

- Giá trị dự báo L1–L3/HGB: tệp `R2_B04_baseline_predictions.csv` (commit `13e93ae`) không có trên nhánh `main` nên chưa đối chiếu lại.
- Khoảng tin cậy bootstrap, siêu tham số, số liệu F01 (57/8.912 dòng; MAE 19,517 so với 19,519): chưa chạy lại mô hình.
- Khoảng tin cậy ΔMAE ở Holdout: demo dùng [−2,70; +0,48]; tài liệu dự án ghi một script khác cho [−2,80; +0,50]. Cả hai chứa 0.
- Tài liệu lời dẫn cũ ghi L3 của Ca 1 là 219,346148 và Ca 3 là 232,730306; JSON là 219,345854 và 232,732653. Demo dùng JSON; hiển thị 2 chữ số (219,35; 232,73) và kết quả cảnh báo không đổi. Chưa rõ nguồn lệch.

Kết luận mới do demo đưa ra: không có. Mọi diễn giải (F01 còn mở, Holdout chỉ đối chiếu, khoảng tin cậy chứa 0, không suy diễn nhân quả, cỡ mẫu nhỏ) giữ nguyên trạng thái trong báo cáo dự án.
