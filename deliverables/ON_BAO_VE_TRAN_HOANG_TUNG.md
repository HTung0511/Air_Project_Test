# HỒ SƠ ÔN BẢO VỆ — TRẦN HOÀNG TÙNG

**Nhiệm vụ:** Chennai, Hyderabad; Notebook 06 dự báo AQI; viết báo cáo.

**Trạng thái: bản v1.2 — thêm khung IPO+ và kịch bản cho từng phần; chưa xuất Google Docs.** Đây là tài liệu học lại quá trình, không phải chứng nhận cá nhân đã tự làm mọi thao tác. Các đoạn xưng “em” là lời giải thích để luyện sau khi hiểu và thực hành, không phải bằng chứng tác giả.

## 0. Đọc trước: đang nói về phiên bản nào?

- Phân tích code, CSV và output notebook tại snapshot main được lấy trong lượt này: **0337513d389ed46f371c1f59f1f747c462e62c13**. Mọi đường dẫn dưới đây tương đối với `Air-Project-main/` nếu không ghi khác.
- Số dự báo chi tiết lấy từ artifact R2_B04 tại **13e93ae12c483f01a573ee51ef9562a315e45068**; đây là kết quả lịch sử đã dùng trong dự án, không phải kết quả huấn luyện mới trong lượt này.
- Đã đọc notebook archive, code hiện hành, đếm trực tiếp CSV bằng Python chuẩn, xem hình outlier lưu trong notebook. **Không chạy lại notebook, mô hình, bootstrap hoặc tải API thời tiết.**
- Báo cáo Google Docs mới nhất chưa được đọc lại toàn văn trong lượt này. Không lấy báo cáo cũ làm nguồn quyết định số liệu. Phần viết báo cáo bên dưới là cách bảo vệ trách nhiệm và các mốc nội dung đã chốt, chưa phải đối chiếu từng trang bản Docs cuối. AI kiểm tra chéo cần lưu ý giới hạn này.
- Có ba lớp dễ nhầm: **notebook cũ và output lưu sẵn → checkpoint CSV cũ → pipeline/CSV cuối hiện tại**. Chúng không hoàn toàn đồng bộ. Tài liệu ghi rõ từng lớp thay vì ép số liệu bằng nhau.
- F01 vẫn mở theo trạng thái đã chốt trong phiên: kết quả là đánh giá hồi cứu trên artifact, **chưa chứng minh toàn bộ quy trình là dự báo realtime không rò rỉ**.

### Cách dùng tài liệu

### Quy tắc luyện nói IPO+ (bổ sung v1.2)

Mỗi phần có một thẻ IPO+ và kịch bản mở đầu; phần phân tích chi tiết bên dưới **vẫn giữ nguyên**, không bị thay bằng vài động từ. Khi bị hỏi sâu, phải mở lại từng bước, điều kiện, số liệu và công thức.

**Ba lớp của “kiểm soát”:**
1. **Quy tắc trong code:** hệ thống đang kiểm gì, không đồng nghĩa cá nhân đã tự kiểm.
2. **Bằng chứng đã có:** output/CSV, RA hoặc AI khác đã đối chiếu gì; ghi đúng chủ thể và phạm vi.
3. **Cá nhân tự thực hiện:** chỉ nói “em đã kiểm/phát hiện/sửa” khi Tùng thực sự làm và giải thích được kết quả.

Độc lập thể hiện ở khả năng lập luận và kiểm chứng, **không phải giả vờ không dùng AI**. Không dùng các câu minh họa chung như “dữ liệu sạch100%”, “độ chính xác72%→86%”, hoặc “em đổi mean sangmedian” nếu không có bằng chứng ở dự án này. Median trong pipeline là lựa chọn triển khai hiện có, chưa có bằng chứng Tùng tự thay từmean sau một thí nghiệm.

Trên slide chỉ giữ luồng3–5từ mỗiô và tối đa1–2mốc số. Kịch bản là gợi ý diễn đạt, không cần học nguyên văn. Mục tiêu nhớ đường đi và lý do; số chính xác có thể tra bảng. Mỗi ví dụ kiểm soát nên nói đủ: **nguy cơ → cách kiểm → kết quả → giới hạn**.


Lần 1: hiểu luồng raw → missing → outlier → clean → feature → dự báo → đánh giá. Lần 2: tự mở code ở các bước có tên hàm. Lần 3: tính tay ví dụ nội suy, lag, sai số và confusion matrix. Chỉ sau đó mới tập diễn đạt bằng lời của mình.

---

# PHẦN I — EM CHỊU TRÁCH NHIỆM VỀ ĐIỀU GÌ?

### Thẻ nhớ IPO+ — Phạm vi trách nhiệm

`[Hai thành phố; NB06] → [Tách nhiệm vụ → Theo quy ước → Bàn giao] → [CSV; notebook; báo cáo]`

- **Input:** Phân công Chennai, Hyderabad; dự báo sử dụng dữ liệu chung tám thành phố; tham gia báo cáo.
- **Process:** Tách trách nhiệm → dùng hàm chung → nối dữ liệu → trình bày bằng chứng. Dùng cùng quy ước để sản phẩm cá nhân ghép được với nhóm, không tạo một quy trình riêng không tương thích.
- **Output:** Hai bộ dữ liệu thành phố; Notebook06 và kết quả đánh giá; nội dung báo cáo trong phạm vi đóng góp thực tế.
- **Kiểm soát:** (1) Phân biệt dữ liệu cá nhân phụ trách với dữ liệu tám thành phố dùng huấn luyện. (2) Phân biệt hàm dùng chung với phần mình thực sự viết/kiểm tra. **Tùng cần tự xác nhận phạm vi tác giả**, repo không xác nhận thay.

**Kịch bản nói — sau khi tự xác nhận phân công:**

> “Em là Trần Hoàng Tùng. Em phụ trách tiền xử lý Chennai và Hyderabad, Notebook06 dự báo AQI và tham gia viết báo cáo. Em chia công việc thành hai luồng: làm dữ liệu hai thành phố tương thích với chuẩn nhóm, rồi sử dụng bảng chung tám thành phố cho mô hình. Vì vậy em không nói mô hình chỉ học từ hai thành phố của em. Trách nhiệm em cần bảo vệ là hiểu luồng dữ liệu và kiểm tra được các đầu ra em sử dụng, kể cả khi dùng lại hàm chung hoặc có AI hỗ trợ.”


> “Phần em có hai tầng. Ở tiền xử lý, em phụ trách dữ liệu Chennai và Hyderabad theo quy ước chung để ghép được với sáu thành phố còn lại. Ở phân tích, em phụ trách Notebook 06: kiểm tra liệu thông tin chất ô nhiễm và thời tiết đến ngày hôm nay có giúp dự báo AQI ngày mai tốt hơn cách lấy AQI hôm nay làm dự báo hay không. Em còn tham gia viết báo cáo để nối cách xử lý, kết quả và giới hạn thành một lập luận nhất quán.”

Không nói Notebook 06 chỉ huấn luyện trên Chennai–Hyderabad: **mô hình chung dùng tám thành phố**. Không nhận công thu thập ERA5 hoặc mọi hàm chung là do mình viết nếu không có bằng chứng phân công/lịch sử tương ứng. Trách nhiệm dùng lại hàm là phải hiểu đầu vào, biến đổi, đầu ra và kiểm tra của nó.

## 1. Dữ liệu em nhận

CSV `data/raw/city_day.csv`: **29.531 dòng, 16 cột**, là dữ liệu ngày của các thành phố, nguồn CPCB qua bộ dữ liệu Kaggle mà nhóm sử dụng. Không phải em tự đặt máy đo.

16 cột: `City`, `Date`, 12 chất PM2.5, PM10, NO, NO2, NOx, NH3, CO, SO2, O3, Benzene, Toluene, Xylene; `AQI`, `AQI_Bucket`.

- Nồng độ phần lớn dùng µg/m³; CO dùng mg/m³ theo từ điển dự án. AQI là chỉ số, không có đơn vị µg/m³.
- AQI đã có sẵn trong nguồn. Notebook 06 dự báo AQI nguồn ở ngày kế tiếp; **không tự cộng các nồng độ để tạo AQI**.
- Một dòng là một thành phố–ngày, không phải một bệnh nhân, trạm đo riêng hoặc một phép đo giờ.

| Phạm vi cá nhân | Số dòng raw | Khoảng ngày | Trùng City–Date |
|---|---:|---|---:|
| Chennai | 2.009 | 01/01/2015–01/07/2020 | 0 |
| Hyderabad | 2.006 | 04/01/2015–01/07/2020 | 0 |
| Tổng | 4.015 | Hai khoảng khởi đầu khác nhau | 0 trong từng thành phố |

Hyderabad ít hơn ba dòng vì bắt đầu muộn ba ngày, **không phải em xóa ba dòng để làm sạch**. Số dòng không đồng nghĩa số quan sát dùng được cho mọi chất: một ngày có thể có AQI nhưng thiếu PM10.

---

# PHẦN II — MISSING: CỤ THỂ EM DỌN CÁI GÌ?

### Thẻ nhớ IPO+ — Missing

`[4.015 dòng raw] → [Kiểm kê → Nhận diện zero → Gắn cờ → Nội suy] → [Giữ ngày; còn NaN]`

- **Input:** Chennai2.009 dòng, Hyderabad2.006; Chennai PM10 thiếu1.707 ô và Xylene thiếu2.009 ô; các cột thiếu không đều nhau.
- **Process:** Đếm ô/đoạn thiếu → đổi runzero≥3 thành NaN → tạo cờ → nội suy đoạn trong≤14 ngày. Không điền khối dài vì không có cơ sở tin đường thẳng kéo dài là dữ liệu thật.
- **Output:** Bảng có giá trị và cờ thiếu; số ngày không đổi. Ví dụ PM2.5 Chennai25/06/2016 được điền61,985 trong bảng hồi cứu. Clean cuối PM10 Chennai vẫn thiếu1.698 ô, không phải bảng hết missing.
- **Kiểm soát:** (1) Tự tính61,985 từ hai điểm neo và chỉ ra thông tin ngày sau. (2) Đọc điều kiện khôi phục toàn gap>14 về NaN; không dùng `limit=14` để lấp một phần gap dài. **Đây là bài cần tự làm trước khi nói đã kiểm**; lỗi nội suy cũ có bằng chứng trong code, chưa có bằng chứng chính Tùng là người phát hiện.

**Kịch bản nói:**

> “Đầu vào phần em là4.015dòng của Chennai và Hyderabad. Em không bắt đầu bằng điền hết ô trống, mà xem thiếu ở cột nào và có kéo dài liên tục không. Quy trình phân biệt runzero nghi vấn, giữ cờ trước nội suy, rồi chỉ điền đoạn ngắn có hai điểm neo. Ví dụ thật ở Chennai, giữa50,94 và73,03 thì giá trị giữa là61,985. Con số đó là nội suy, không phải quan trắc thật. Điểm kiểm soát em phải nắm là gap dài hơn14ngày phải giữ nguyên cả đoạn, và AQI không được nội suy. Do đó bảng cuối vẫn có missing là chủ đích, không phải em quên xử lý.”

**Nếu đã tự thực hành, bổ sung:** “Em đã tự tính lại ví dụ61,985 và đọc điều kiện giữ toàn gap dài; em không chỉ nhìn số missing giảm để kết luận xử lý đúng.” Nếu chưa thực hành, không đọc câu này như việc đã làm.


## 2. Bước đọc và kiểm kê, trước khi điền bất kỳ ô nào

Trong `notebooks/archive/03_Missing values_chennai_hyderabad_.ipynb`, `load_and_split_city()` đọc CSV, chuyển `Date` sang ngày, lọc đúng tên thành phố, sắp xếp tăng dần và đặt lại chỉ số dòng. Thao tác này **chưa nội suy và chưa loại outlier**.

`audit()` kiểm kiểu dữ liệu, số thiếu, tỷ lệ thiếu, số giá trị khác nhau. Đếm thiếu từng cột:

`missing_count = số ô NaN`; `missing_pct = 100 × missing_count / số dòng thành phố`.

Cần xem cả số đếm và tỷ lệ: cùng thiếu 100 ô sẽ có ý nghĩa khác nếu chuỗi có 200 hay 2.000 ngày.

### Số ô thiếu: raw, checkpoint missing cũ và clean cuối

Các số dưới được đếm trực tiếp từ CSV tại snapshot, không sao chép bảng báo cáo cũ.

| Cột | Chennai raw | Chennai after_missing cũ | Chennai clean cuối | Hyderabad raw | Hyderabad after_missing cũ | Hyderabad clean cuối |
|---|---:|---:|---:|---:|---:|---:|
| PM2.5 | 117 | 84 | 100 | 115 | 91 | 110 |
| PM10 | 1.707 | 1.670 | 1.698 | 355 | 304 | 332 |
| NO | 36 | 3 | 17 | 28 | 5 | 19 |
| NO2 | 36 | 3 | 17 | 28 | 5 | 19 |
| NOx | 36 | 3 | 17 | 7 | 5 | 19 |
| NH3 | 462 | 397 | 411 | 360 | 310 | 338 |
| CO | 25 | 0 | 0 | 5 | 32 | 60 |
| SO2 | 36 | 3 | 17 | 26 | 5 | 19 |
| O3 | 49 | 3 | 17 | 26 | 5 | 19 |
| Benzene | 285 | 107 | 191 | 127 | 101 | 129 |
| Toluene | 253 | 55 | 97 | 127 | 101 | 129 |
| Xylene | 2.009 | Đã bỏ | Đã bỏ | 127 | 101 | Đã bỏ |
| AQI | 125 | 125 | 127 | 126 | 126 | 131 |

**Không giải thích mọi khác biệt giữa after_missing cũ và clean cuối là do outlier.** Có ít nhất hai thay đổi: cách nội suy đã sửa để giữ nguyên toàn bộ gap dài; pipeline cuối còn có luật điểm nghi lỗi. Chỉ nhìn hai bảng không đủ phân rã chính xác mỗi nguyên nhân cho mọi ô.

## 3. Bước chẩn đoán: thiếu rải rác hay thiếu thành khối?

`diagnose_missing()` dựng lịch ngày từ đầu đến cuối để xem độ dài các đoạn NaN liên tiếp.

`block_ratio = độ dài đoạn thiếu dài nhất / tổng số ngày thiếu`.

Ví dụ output lưu: Chennai PM10 thiếu 85%, block_ratio khoảng 95%; Xylene thiếu 100%, block_ratio 100%. Nghĩa là thiếu tập trung vào đoạn dài, không phải cứ vài ngày mất một ô. Hyderabad PM2.5 thiếu 5,7%, nhưng block_ratio khoảng 75%: tỷ lệ tổng nhỏ vẫn có thể chứa một đoạn dài.

Hàm đề xuất: thiếu dưới 2% thì nhãn gợi ý “missing quá ít”; thiếu từ 90% và tập trung khối lớn thì đề xuất drop; khối lớn thì giữ NaN phần dài. **Đó là đề xuất chẩn đoán, không tự ra quyết định xóa cột.** Hàm điền thực tế vẫn áp quy tắc gap ngắn.

Không kết luận “do máy hỏng”, “chưa lắp cảm biến” hoặc “chắc chắn MAR” từ biểu đồ thiếu. Chỉ nói cấu trúc thiếu gắn với thời gian, không có bằng chứng để coi là thiếu ngẫu nhiên hoàn toàn.

## 4. Bước tìm zero flatline

Trong `flag_flatline_zeros()`, mỗi chất được xét riêng:

1. Tạo biến đúng/sai: giá trị có bằng 0 không.
2. Tách các chuỗi liên tiếp khi trạng thái zero đổi.
3. Đếm độ dài mỗi run.
4. Run **ít nhất ba ngày bằng 0 liên tiếp** được đổi toàn run thành NaN.

Ví dụ minh họa quy tắc: `[5, 0, 0, 0, 8] → [5, NaN, NaN, NaN, 8]`. Đây là ví dụ toán học, không gán là chuỗi thật của thành phố.

Output lưu trong notebook:

| Thành phố | Số ngày zero bị đổi theo cột |
|---|---|
| Chennai | CO 40; Benzene 137; Toluene 143 |
| Hyderabad | NOx 18; CO 67; Benzene 23; Toluene 14; Xylene 14 |

Không cộng các số này để gọi là số ngày khác nhau: nhiều chất có thể cùng bị đánh dấu một ngày. Zero một hoặc hai ngày không tự động bị xóa bởi luật này. Đây là **quy ước phát hiện nghi vấn của nhóm**, không chứng minh mọi run zero là lỗi cảm biến.

## 5. Bước giữ dấu vết

Sau khi chuyển flatline thành NaN, code tạo `<chất>_was_missing` và `AQI_was_missing`.

Ý nghĩa chính xác: thiếu **tại thời điểm trước nội suy, sau bước nhận diện flatline**. Vì vậy gọi là “thiếu gốc” phải kèm định nghĩa này; không phải chỉ NaN trong file raw nguyên thủy.

- Cờ true, giá trị hiện có: có thể đã được điền trong hồi cứu.
- Cờ true, giá trị vẫn NaN: có thể gap dài/đầu/cuối chưa được điền.
- Cờ false không phải chứng nhận chất lượng; sau đó điểm còn có thể bị luật nghi lỗi đổi NaN.

Vì sao cần cờ? Để không đánh đồng số đo và số điền; bước dự báo còn dùng nó để mask lại các ô đã nội suy.

## 6. Bước thống nhất Xylene và PM10

- Chennai Xylene không có quan sát nào: 2.009/2.009 ô thiếu. Không thể “nội suy” một biến không có điểm neo.
- Giai đoạn đầu Hyderabad còn giữ Xylene vì có dữ liệu. Sau đó notebook archive ghi nhóm trưởng chốt **bỏ Xylene chung cho tám thành phố**, để đồng nhất schema. Vì thế không nói Hyderabad cũng thiếu Xylene 100%.
- Chennai PM10 thiếu 1.707/2.009 ≈85,0% raw. Giữ cột, không điền hàng nghìn ngày để làm bảng đẹp. Clean cuối còn 1.698/2.009 ≈84,5% thiếu.
- Giữ cột trong bảng phân tích **không buộc** đưa vào mô hình: Notebook 06 không dùng PM10.

## 7. Bước nội suy theo thời gian

Hàm hiện hành `_interpolate_short_gaps()`:

1. Sắp xếp ngày và dùng ngày làm index.
2. Tính nội suy tuyến tính theo thời gian, chỉ bên trong hai điểm neo có dữ liệu (`limit_area='inside'`).
3. Đếm toàn bộ độ dài mỗi run NaN gốc.
4. Run dài hơn 14 ngày được trả lại NaN **toàn run**, không điền 14 ngày đầu của đoạn dài.
5. Không điền phần đầu/cuối thiếu vì không đủ hai điểm neo.
6. Chỉ áp cho chất ô nhiễm, **không áp AQI**.

Công thức giữa hai mốc `(t0,x0)` và `(t1,x1)`:

`x(t) = x0 + (x1−x0) × (t−t0)/(t1−t0)`.

**Ví dụ thật Chennai:** PM2.5 ngày 24/06/2016 là 50,94; 25/06 thiếu; 26/06 là 73,03. Ngày giữa được điền `(50,94+73,03)/2 = 61,985 µg/m³` trong bảng clean hiện tại.

**Ví dụ thật Hyderabad:** 25/04/2015 là 35,61; 26/04 thiếu; 27/04 là 40,78. Kết quả ngày giữa **38,195 µg/m³**.

Điền như vậy không phải đo được nồng độ thật của ngày giữa; đó là ước lượng đường thẳng. Nó làm đường biểu diễn liền và mượt hơn, có nguy cơ làm mất đỉnh ngắn hạn. **14 ngày là quy ước hồi cứu, chưa phải ngưỡng tối ưu hay an toàn realtime.**

Tại sao code cảnh báo lỗi cũ `interpolate(limit=14)`? Vì lệnh ấy vẫn có thể lấp 14 ngày đầu của đoạn dài hơn 14, trái yêu cầu “giữ nguyên khối dài”. Checkpoint after_missing cũ có nhiều ô được điền hơn. Không lấy nó làm số cuối.

## 8. Vì sao missing đôi lúc tăng sau làm sạch?

Hyderabad CO từ 5 ô thiếu raw lên 60 ở clean cuối. Không phải xử lý hỏng chỉ vì missing tăng. Run zero nghi vấn được đổi NaN; đoạn dài không được bịa số để lấp. Hyderabad NOx cũng từ 7 lên 19.

Mục tiêu là **trung thực và giữ dấu vết**, không phải tối thiểu hóa số ô trống bằng mọi giá. Ngược lại, giảm missing cũng chưa chứng minh điền đúng: phải xét gap, nguồn và tác động lên kết quả.

---

# PHẦN III — OUTLIER VÀ “AFTER”: KHÔNG PHẢI THẤY CAO LÀ XÓA

### Thẻ nhớ IPO+ — Outlier và bàn giao after/clean

`[Sau missing] → [IQR tháng → Gắn cờ → Điều tra riêng → Chuẩn hóa] → [Clean 40 cột]`

- **Input:** Nồng độ có đỉnh cao và checkpoint cũ; cao bất thường chưa chắc là lỗi.
- **Process:** Tính IQR theo tháng → chỉ gắn cờ → điều tra nghi lỗi bằng luật riêng → thống nhất schema. **Sơ đồ là các khối tư duy; thứ tự chạy pipeline cuối là missing→suspect→IQR**, không lấy thứ tự khối trình bày thay cho thứ tự code.
- **Output:** Chennai2.009×40, Hyderabad2.006×40 trong CSV clean cuối. Luật suspect đổi ô PM2.5/AQI ở hai ngày Chennai, năm ngày Hyderabad; không xóa bảy dòng. Cờ IQR hiện tại PM2.5 lần lượt64/93.
- **Kiểm soát:** (1) Tìm trong hàm IQR xem có sửa giá trị không, rồi đối chiếu một ô raw–clean ở bước suspect. (2) Kiểm nguồn bảng: output archive66/98 khác CSV checkpoint72/98 và merged64/93. **Chênh nguồn được RA/AI kiểm tra chéo phát hiện; không nhận là phát hiện cá nhân nếu chưa tự kiểm.**

**Kịch bản nói:**

> “Ở outlier, em phân biệt phát hiện bất thường với kết luận dữ liệu sai. IQR tính riêng theo tháng để giảm việc đánh dấu nhầm nền mùa; hàm này chỉ thêm cờ. Bước suspect riêng mới có hành động đặtNaN, dựa trên ngữ cảnh và tính nhất quán PM2.5/PM10. Với phần hai thành phố, bảy ngày có ô bị đổi, nhưng số dòng vẫn giữ. Khi bàn giao em phải kiểm cả tên cột và phiên bản nguồn, vì output notebook cũ, checkpoint và clean cuối không hoàn toàn giống nhau. Em không dùng số66/98 của output archive để gọi đó là số cờ cuối64/93.”

**Nếu đã tự thực hành, bổ sung:** “Em đã mở ngày21/02/2016 ở Hyderabad: PM2.5 raw525,09 và PM10 94 cho tỷ số khoảng5,59; sau đó em đối chiếu ô PM2.5/AQI và cờ suspect ở bảng cuối.” Điều này chứng minh đọc được hành động của luật, không chứng minh thiết bị thật sự lỗi.


## 9. Hai khái niệm phải tách

**IQR outlier:** giá trị lệch khỏi phân bố tháng; chỉ gắn cờ. **Suspect sensor error:** một luật điều tra khác tổng hợp ngữ cảnh và tính nhất quán, có thể đổi một ô thành NaN. Không gọi cả hai chung là “lọc ngoại lai rồi xóa”.

## 10. IQR theo tháng làm từng bước

`flag_outliers_iqr()` trong `src/utils.py`:

1. Làm riêng từng thành phố, từng chất; AQI không nằm trong danh sách mặc định này.
2. Nhóm theo **tháng dương lịch 1–12, gộp các năm**. Tháng 1/2015 và 1/2016 cùng nhóm; không phải một ngưỡng chung cả năm và không phải mỗi tháng–năm một nhóm.
3. Với giá trị không thiếu, tính Q1 (25%), Q3 (75%), `IQR=Q3−Q1`.
4. Cận dưới `Q1−1,5×IQR`; cận trên `Q3+1,5×IQR`.
5. Ngoài cận và nhóm có ít nhất **10 quan sát** thì cờ true. Thiếu dữ liệu hoặc nhóm quá ít không bị kết luận là outlier.
6. Thêm `<chất>_is_outlier`, giữ nguyên giá trị và số dòng.

Ví dụ minh họa: Q1=20, Q3=40 → IQR=20, cận [−10;70]; 80 bị gắn cờ. **Không phải quartile thật của Chennai.**

Tại sao theo tháng? Nền nồng độ có mùa; so ngày mùa cao với toàn năm dễ đánh dấu quá mức. Nhưng gộp mọi năm vẫn có thể bỏ qua thay đổi dài hạn, và ngưỡng dùng dữ liệu tương lai là phù hợp mô tả hồi cứu hơn là phát hiện realtime.

### Số cờ IQR in trong output notebook archive

| Chất | Chennai | Hyderabad |
|---|---:|---:|
| PM2.5 | 66 | 98 |
| PM10 | 15 | 31 |
| NO | 95 | 71 |
| NO2 | 79 | 23 |
| NOx | 76 | 52 |
| NH3 | 122 | 88 |
| CO | 248 | 57 |
| SO2 | 70 | 128 |
| O3 | 35 | 35 |
| Benzene | 207 | 60 |
| Toluene | 160 | 106 |

Bảng này lấy từ output lưu trong `notebooks/archive/06_outliers_chennai_hyderabad.ipynb`, cell 6, không phải đếm từ CSV `*_after_outliers.csv`. CSV checkpoint đang lưu có số khác: Chennai PM2.5/PM10 là 72/20; Hyderabad là 98/32. Không dùng hai nguồn thay thế nhau hoặc tự suy thời điểm/lý do lệch khi chưa có bằng chứng. Các cờ hiện tại ở merged vẫn cùng số trong bảng output archive trên ngoại trừ PM2.5: **Chennai 64, Hyderabad 93**. Không báo số cũ 66/98 là số cuối. Tổng cờ các cột không phải tổng số dòng độc lập.

## 11. Đọc hình outlier thực sự thấy gì?

Hình trong notebook archive có hai panel, đã mở xem trong lượt soạn:

- Trên: Chennai–Benzene, đường xanh và chấm đỏ IQR, **207 ngày**. Phần lớn nền thấp, một số đỉnh rất cao năm 2015; có đỉnh gần 392 và cụm giảm dần sau một đỉnh. Các đoạn thẳng còn có thể liên quan nội suy, không thể coi mọi chấm đỏ là số đo độc lập. Khoảng trống là thiếu, không phải nồng độ bằng 0.
- Dưới: Hyderabad–PM2.5, **98 ngày** theo checkpoint cũ. Có các đỉnh vượt 500 chủ yếu 2015–2016; phần sau có dao động thấp hơn. Đây là dấu hiệu cần điều tra, chưa tự chứng minh chính sách môi trường khiến không khí sạch hơn hay cảm biến sai.

Hình này minh họa phát hiện nghi vấn, **không phải hình chứng minh đã xóa sạch outlier**, cũng không phản ánh đầy đủ pipeline nghi lỗi cuối. Khi dùng slide phải gắn nhãn checkpoint cũ hoặc thay hình cuối có kiểm tra, không đổi nhãn âm thầm.

## 12. Luật nghi lỗi trong pipeline cuối

`src/pipeline.py` gọi `apply_suspect_rule()` sau missing, trước IQR. Nó xét **top 5 PM2.5 và top 5 AQI** mỗi thành phố, bổ sung ngày PM2.5 nghi lỗi khi điều tra AQI; không quét rồi xác nhận mọi điểm trên toàn chuỗi.

Ngữ cảnh được tính bởi `contextual_ratio()` trong `src/gap_utils.py`: giá trị ngày đang xét / trung vị lân cận trong cửa sổ 15 dòng, bỏ chính ngày đó, tối đa 7 ngày mỗi phía; cần ít nhất 4 lân cận hữu hạn. Nếu trung vị không dương thì tỷ số không xác định.

Thứ tự luật có ý nghĩa:

1. AQI cùng ngày PM2.5 đã nghi lỗi, nếu PM10 không có bằng chứng tăng đủ mạnh → nghi lỗi theo PM2.5.
2. Với PM2.5, nếu PM2.5/PM10 >1,5 → nghi lỗi theo tỷ số.
3. Nếu tháng 10–2 và tỷ số ngữ cảnh <3 → gợi ý giữ vì mùa cao điểm.
4. AQI có PM2.5/PM10 tăng theo ngữ cảnh, hoặc ít nhất ba chất khác tăng ≥1,5 lần → gợi ý giữ.
5. Ngoài tháng 10–2 mà ngữ cảnh ≥4 → nghi lỗi đỉnh cô lập/trái mùa.
6. Còn lại chưa rõ → giữ và gắn cờ.

Các ngưỡng là **heuristic của dự án, không phải kết luận lỗi thiết bị đã được CPCB xác nhận**. Cửa sổ căn giữa dùng tương lai và luật mùa áp chung có thể chưa phù hợp khí hậu từng thành phố. Đặc biệt “PM2.5 > PM10” là cảnh báo nhất quán, không tự chứng minh lỗi khi dữ liệu có thể tổng hợp khác nguồn/thời điểm.

Pipeline đổi **ô PM2.5/AQI liên quan** thành NaN, không xóa cả ngày, không nội suy lại các ô này; AQI_Bucket được bỏ nếu AQI bỏ, và `suspect_sensor_error=True`.

### Những điểm thực tế bị bỏ ở hai thành phố

| Thành phố/ngày | PM2.5 raw | AQI raw | Hành động cuối |
|---|---:|---:|---|
| Chennai 10/03/2017 | 227,17 | 148 | Hai ô → NaN |
| Chennai 16/03/2017 | 286,08 | 350 | Hai ô → NaN |
| Hyderabad 02/06/2015 | 539,13 | 661 | Hai ô → NaN |
| Hyderabad 24/06/2015 | 467,67 | 348 | Hai ô → NaN |
| Hyderabad 30/10/2015 | 516,20 | 487 | Hai ô → NaN |
| Hyderabad 21/02/2016 | 525,09 | 442 | Hai ô → NaN |
| Hyderabad 16/06/2016 | 571,02 | 737 | Hai ô → NaN |

Hai ngày Hyderabad 30/10 và 21/02 có PM2.5/PM10 lần lượt khoảng 6,22 và 5,59; nhánh tỷ số được xét trước nhánh mùa. Chennai hai đỉnh PM2.5 có tỷ số ngữ cảnh khoảng 6,1 và 8,3. Nguồn hành động: `reports/suspect_points_8cities.csv`; số gốc đầy đủ từ raw.

Cờ kiểm tra `pm25_gt_pm10_flag` ở merged dùng **1,2×PM10**, khác ngưỡng nghi lỗi **1,5×** ở trên. Một cái là cờ rà soát rộng, một cái là nhánh hành động; không đọc nhầm thành một luật duy nhất.

## 13. Từng file “after” là gì?

| Sản phẩm | Chennai | Hyderabad | Ý nghĩa và lưu ý |
|---|---:|---:|---|
| raw lọc thành phố | 2.009×16 | 2.006×16 | Chưa xử lý |
| after_missing CSV đang lưu | 2.009×28 | 2.006×29 | Checkpoint cũ, thêm cờ thiếu; Hyderabad còn Xylene |
| after_outliers CSV đang lưu | 2.009×39 | 2.006×39 | Bỏ Xylene, thêm 11 cờ IQR; checkpoint cũ |
| clean CSV hiện tại | 2.009×40 | 2.006×40 | Pipeline cuối, có thêm cờ suspect; không dùng số checkpoint cũ thay thế |
| Phần tương ứng trong merged | 2.009×40 | 2.006×40 | Cùng số đếm đang xét; có cờ PM2.5/PM10 và schema chung |

Vì sao after_missing Chennai 28 cột? Từ 16 thêm 13 cờ cho 12 chất và AQI, rồi bỏ giá trị Xylene: 28. Cờ Xylene có thể còn ở checkpoint cũ. Bảng cuối loại cả họ Xylene và chuẩn hóa schema. Không suy “mỗi bước chỉ cộng đúng một nhóm cột” mà bỏ qua cột bị loại.

Notebook archive có lệnh xuất `after_w4`, nhưng không thấy hai file Chennai/Hyderabad after_w4 trong cây file snapshot đã xét. **Có lệnh ghi không đồng nghĩa file đó được commit hoặc là nguồn cuối**.

Notebook archive còn in clean 39 cột; CSV cuối đang có 40. Đây là ví dụ output lưu không được xem là trạng thái hiện hành.

## 14. Kiểm validity/consistency sau xử lý

Notebook có kiểm nồng độ âm, ngày tương lai, nhãn AQI_Bucket theo khoảng; kiểm kiểu Date, nhất quán tên City, trùng City–Date. Output archive ghi không có vấn đề và 0 trùng; lượt này đã đếm trực tiếp lại 0 trùng và số dòng, **chưa chạy lại toàn bộ validity function**.

Để gộp: so tập tên cột với Delhi, không chỉ số lượng cột. Archive ghi không có cột lệch và gộp thử 4.015 dòng. Cuối cùng bảng tám thành phố có schema chung để notebook sau dùng được.

Không có vi phạm kiểm tra không có nghĩa mọi số đo đúng. Nó chỉ nghĩa chưa vi phạm các luật đã kiểm.

## 15. Kết quả sau xử lý tốt hay xấu?

| Chỉ tiêu toàn chuỗi riêng mỗi thành phố | Chennai raw → cuối | Hyderabad raw → cuối |
|---|---|---|
| PM2.5 trung bình | 50,426 → 50,113 | 47,035 → 45,766 |
| PM2.5 trung vị | 45,545 → 45,200 | 42,000 → 41,995 |
| PM2.5 lớn nhất | 293,43 → 293,43 | 571,02 → 363,14 |
| AQI trung bình | 114,503 → 114,360 | 109,207 → 108,072 |
| AQI trung vị | 100 → 100 | 104 → 104 |
| AQI lớn nhất | 449 → 449 | 737 → 510 |

Đơn vị PM2.5 là µg/m³; AQI là điểm chỉ số. Trung bình tính trên các ô không thiếu ở mỗi phiên bản, **mẫu số đã đổi**. Không đọc chênh lệch raw–clean là cải thiện môi trường thật. Nội suy và bỏ điểm nghi lỗi đều có thể góp phần.

Chennai có trung bình AQI cao hơn Hyderabad nhưng trung vị thấp hơn: phân bố lệch/đuôi và tập quan sát khác nhau; không thể xếp hạng toàn diện từ một số trung bình. Muốn so thành phố trong nghiên cứu cần cùng khoảng thời gian, cùng định nghĩa valid, số quan sát và tỷ lệ ngày nặng.

Điểm tốt: giữ số dòng/ngày, có cờ, không ép lấp khối dài, không xóa mọi đỉnh. Điểm yếu: PM10 Chennai vẫn quá thiếu; luật nghi lỗi có tính chủ quan; nội suy hồi cứu và lựa chọn theo toàn chuỗi không an toàn để tự nhận forecasting causal.

---

# PHẦN IV — NOTEBOOK 06: DỰ BÁO KHÔNG PHẢI ĐOÁN BỪA

### Thẻ nhớ IPO+ — Tạo dự báo

`[AQI; chất; weather] → [Ghép ngày → Tạo feature → Fit train → Exp dự báo] → [AQI t+1]`

- **Input:** Bảng chất lượng không khí ngày của tám thành phố và weather daily; cần AQI(t) và AQI(t+1) để đánh giá.
- **Process:** Ghép City–Date → tạo lag và mask/ffill → fit preprocessing/Ridge trong train → exp về điểmAQI. Chọnalpha bằng validation thời gian, không tối ưu trên test.
- **Output:** Một sốAQI cho từng cặp ngày. Ví dụ Chennai19→20/11/2019: L3=71,591371, thực tế47. Không phải tổng tùy ý của nhiệt độ và AQI.
- **Kiểm soát:** (1) Tự dựng bảy AQI trước19/11 và tính598/7, xác nhận không lẫn ngày đích. (2) Chỉ đúng chỗ `.fit` imputer/scaler nằm trong fold; phân biệt kiểm builder với kiểm causal toàn pipeline. **Chưa tái tạo phép nhân từ fitted Ridge trong tài liệu này.**

**Kịch bản nói:**

> “Một mẫu của em là thành phố ở ngày hôm nay, nhãn là AQI ngày lịch kế tiếp. Em kiểm tra chuỗi ngày trước khi shift để không nhầm ‘dòng sau’ với ‘ngày mai’. L1 dùng lịch sửAQI và mùa, L2 thêm năm chất, L3 thêm chín biến weather đến hết ngày hôm nay. Mọi bước học trung vị, chuẩn hóa và mô hình được fit trong train. Ridge học trên logAQI rồi lấyexp để trả về điểmAQI. Em so các mức để biết thêm một nhóm thông tin đóng góp bao nhiêu, chứ không đưa mọi cột vào rồi chỉ báo một số điểm tốt.”

**Câu đào sâu cần nhớ:** “Ở Chennai19/11, bảy ngày trước có tổng598 nên feature tuần là ln(598/7), không phải ln của trung bình có cả AQI hôm nay63, càng không có nhãn ngày mai47.”


## 16. Câu hỏi cần trả lời

> “Nếu chỉ lấy AQI hôm nay làm dự báo ngày mai thì đã khá tốt. Em kiểm tra xem thêm lịch sử, các chất và thời tiết có giảm sai số hơn cách đó không; đồng thời xem có phát cảnh báo trước ngày AQI thực tế ≥201 được không.”

Đây là **hồi quy** ra số AQI, rồi **áp ngưỡng** lên số dự báo để cảnh báo; không phải nhất thiết một bộ phân loại học riêng. Vai trò dự báo là phần bổ sung trong đề tài, không thay thế toàn bộ EDA thời tiết–ô nhiễm.

## 17. Đường đi dữ liệu vào mô hình

`src/model_utils.py` → `make_features()` gọi `load()` ở `eda_utils.py` để đọc **`data/processed/air_quality_8cities.csv`**, và đọc `weather_daily_8cities.csv`; ghép City–Date. Notebook mô tả nguồn bảng ghép weather; cần nhớ feature builder còn đọc weather daily riêng, không chỉ một CSV duy nhất.

Thời tiết từ ERA5 qua Open-Meteo là **tái phân tích lịch sử dạng lưới**, không phải dự báo thời tiết vận hành đã phát hành tại ngày đó. Trong `weather_utils.py`, dữ liệu giờ được tổng hợp ngày:

- Nhiệt độ, độ ẩm, áp suất, tốc độ gió, lớp biên: trung bình ngày.
- Mưa: tổng ngày.
- Không lấy trung bình số học góc gió (359° và 1° không thể cho 180°). Chuyển từng giờ `u=−speed×sin(direction)`, `v=−speed×cos(direction)`, rồi trung bình u/v.
- Ghép `validate='m:1'` để tránh nhân bản hàng AQ do nhiều bản ghi weather cho một khóa.

Đây là phần nền nhóm đã cung cấp; nếu không trực tiếp phụ trách thu thập thì nói “em sử dụng và kiểm tra đầu vào”, không nói tự thu thập tất cả.

## 18. Xác định đúng t và t+1 trước khi shift

1. Sắp xếp City–Date.
2. Assert chênh ngày trong mỗi thành phố bằng một ngày; nếu ngày lịch đứt thì shift theo dòng có thể sai.
3. Trong mỗi City, `AQI.shift(-1)` làm nhãn ngày mai; không shift xuyên từ thành phố này sang thành phố khác.
4. `Date_target=Date+1 ngày`.
5. Giữ mẫu khi có cả AQI(t), AQI(t+1), ngày đầu vào trong khoảng chung và ngày đích không vượt cuối kỳ.
6. Sắp lại theo Date_target–City để chia theo thời gian.

Ví dụ raw có 2.009 ngày không thể tạo 2.009 cặp ngày mai: ngày cuối không có nhãn tiếp theo, ngày AQI thiếu và ngày liền trước nó có thể không dùng được. Đó là **lọc cặp đánh giá**, khác việc xóa toàn bộ ngày raw.

## 19. Tạo từng biến lịch sử AQI

- `aqi_0 = ln(AQI_t)`.
- `aqi_1 = ln(AQI_{t−1})`.
- `aqi_2 = ln(AQI_{t−2})`.
- `aqi_wk = ln(mean(AQI_{t−7},...,AQI_{t−1}))`, cần ít nhất ba quan sát không thiếu trong cửa sổ; không gồm hôm nay.
- Mục tiêu `y_log = ln(AQI_{t+1})`.

Log tự nhiên, không phải log10; cần AQI dương. Log giúp giảm ảnh hưởng thang đo lớn và mô hình hóa thay đổi tương đối. Không nhầm `mean(log AQI)` với `log(mean AQI)`.

### Ví dụ thật ngày t=19/11/2019

| Thành phố | AQI t | AQI t−1 | AQI t−2 | Bảy AQI từ t−7 tới t−1 | Trung bình bảy ngày | Nhãn t+1 |
|---|---:|---:|---:|---|---:|---:|
| Chennai | 63 | 90 | 122 | 77,76,92,84,57,122,90 | 598/7=85,428571 | 47 |
| Hyderabad | 165 | 145 | 131 | 104,123,125,127,141,131,145 | 896/7=128 | 181 |

Vậy Chennai có `aqi_0=ln63`, `aqi_1=ln90`, `aqi_2=ln122`, `aqi_wk=ln85,428571`; nhãn là ln47, không được đem ln47 vào feature.

## 20. Tạo biến chất ô nhiễm

Năm chất: **PM2.5, NO2, CO, SO2, O3**. Không tự thêm PM10, Xylene hoặc AQI_Bucket của ngày mai.

Với mỗi chất:

1. Lấy giá trị ở ngày t.
2. Nếu cờ was_missing true và hiện có số, mask về NaN để không dùng trực tiếp số hồi cứu nội suy bằng ngày tương lai.
3. Forward-fill trong từng thành phố tối đa hai ngày, chỉ lấy quá khứ (`ffill`, không phải `bfill`).
4. Tính `ln(1+x)` để chấp nhận giá trị zero hợp lệ.
5. Phần còn thiếu được pipeline học trung vị từ train và thêm chỉ báo thiếu.

Ví dụ Chennai 25/06/2016 vừa tính: số hồi cứu 61,985 dùng cả 26/06. Để dự báo ở ngày 25/06, không được coi 61,985 là số đã biết. Mask xong có thể dùng số quá khứ 24/06 nếu nằm trong giới hạn ffill; đây là cơ chế, không khẳng định đã trích feature cuối đúng ngày này trong lượt soạn.

## 21. Biến lịch và chín biến thời tiết

Ngày trong năm lấy từ **ngày đích** vì lịch ngày mai biết trước:

`sin(2π×day_of_year/365,25)` và `cos(2π×day_of_year/365,25)`.

Dùng cặp sin/cos để cuối năm và đầu năm gần nhau trong không gian đặc trưng. Đây là lịch, không phải biết trước thời tiết.

L3 thêm: `temp_mean`, `humidity_mean`, `pressure_dev`, `d_pressure`, `wind_speed_mean`, `wind_u`, `wind_v`, `blh_mean`, `precip_log`.

- `d_pressure = pressure_t − pressure_{t−1}`.
- `pressure_dev = pressure_t − mean(pressure_{t−30},...,pressure_{t−1})`, tối thiểu 10 điểm; không gồm t trong trung bình nền.
- `precip_log = ln(1+precip_sum)`.

Áp suất lệch được dùng để bớt trộn ảnh hưởng địa hình thành phố vào diễn giải. Không nói đây là loại bỏ hoàn toàn mọi nhiễu.

## 22. Các mức mô hình: thay đổi đúng một nhóm thông tin

| Mức | Biến số trước imputation | Thành phố | Mục đích |
|---|---:|---|---|
| L1 | 4 lịch sử AQI +2 lịch =6 | One-hot | Nền lịch sử và mùa |
| L2 | L1+5 chất =11 | Như L1 | Đóng góp bổ sung của chất |
| L3 | L2+9 thời tiết =20 | Như L1 | Đóng góp bổ sung của thời tiết |
| L4 | L3+9 weather ngày đích =29 | Như L1 | Tham chiếu hồi cứu biết weather t+1 |

One-hot tám thành phố, bỏ Delhi làm mức tham chiếu → bảy cột thành phố. Imputer còn có thể thêm chỉ báo thiếu, nên 20 **không phải** toàn bộ số cột cuối Ridge L3.

L4 không vận hành được nếu lấy ERA5 của ngày mai. Nó **không phải cận trên được chứng nhận**, và chênh lệch L4−L3 không đảm bảo lợi ích của mọi hệ thống dự báo thời tiết thật.

## 23. Chia dữ liệu: không random train/test

Khoảng chung bắt đầu 14/06/2017; cặp đầu có ngày đích 15/06/2017. Chia theo **Date_target**, không theo ngày feature.

| Tập | Ngày đích | Cặp | Cặp ngày nặng |
|---|---|---:|---:|
| Train | 15/06/2017–30/06/2019 | 5.741 | 1.432 |
| Test | 01/07/2019–29/02/2020 | 1.947 | 389 |
| Holdout bổ sung | 01/03/2020–01/07/2020 | 975 | 18 |

Tổng mô hình 8.663 cặp. Đây không phải số dòng bảng raw hoặc tổng ngày lịch chung nhân tám, vì còn điều kiện có AQI cả hai ngày.

| Thành phố phụ trách | Train (n/nặng) | Test (n/nặng) | Holdout (n/nặng) |
|---|---|---|---|
| Chennai | 740/24 | 244/10 | 123/0 |
| Hyderabad | 737/1 | 244/0 | 123/0 |

Random split sẽ để ngày tương lai xuất hiện trong train khi dự báo quá khứ, không mô phỏng việc dự báo theo thời gian. Holdout không dùng để chọn ngưỡng hoặc chọn lại mô hình. Khoảng tháng 3–7/2020 **không hoàn toàn là thời gian phong tỏa**; có đoạn 01–24/03 trước mốc 25/03.

## 24. Validation bên trong train diễn ra ra sao?

`TimeSeriesSplit(n_splits=4,gap=16)` trên bảng sắp Date_target–City, train mở rộng dần. Bỏ 16 **dòng**, xấp xỉ hai ngày nếu đủ tám thành phố; không đảm bảo luôn đúng hai ngày hoặc không cắt một ngày giữa các thành phố.

| Fold | n fit | n validation | Khoảng ngày đích validation |
|---|---:|---:|---|
| 1 | 1.133 | 1.148 | 20/11/2017–19/04/2018 |
| 2 | 2.281 | 1.148 | 19/04/2018–14/09/2018 |
| 3 | 3.429 | 1.148 | 15/09/2018–06/02/2019 |
| 4 | 4.577 | 1.148 | 07/02/2019–30/06/2019 |

Ngày biên có thể trùng trong fit/validation do split theo dòng thành phố. Không nói gap bảo đảm tách tuyệt đối theo ngày. Những giới hạn đó không bị xóa bởi tên hàm TimeSeriesSplit.

## 25. Pipeline học tham số gì?

Mỗi fold tạo pipeline mới:

1. `SimpleImputer(strategy='median',add_indicator=True)` fit trên phần fit của fold.
2. `StandardScaler` fit trên phần ấy: `z=(x−μ_train)/σ_train` (scikit-learn dùng chuẩn hóa độ lệch chuẩn quần thể).
3. Mã hóa City theo danh sách chung, Delhi tham chiếu.
4. Ridge fit trên log AQI.
5. Predict validation, đổi lại thang AQI bằng `exp`, tính MAE trên điểm AQI.

Không tính trung vị/mean/std từ toàn bộ dữ liệu rồi mới chia. Khi dự báo test, dùng tham số đã fit toàn train; không fit lại scaler trên test.

Ridge giải bài toán dạng:

`min_{b,w} Σ_i [ln(y_i)−b−wᵀz_i]² + αΣ_j w_j²`.

Bình phương sai số log đo độ khớp; phạt hệ số lớn giúp ổn định khi đặc trưng tương quan cao. Intercept không bị phạt theo cách fit Ridge mặc định. Alpha lớn hơn thường co hệ số mạnh hơn; không phải phần trăm chính xác.

Sau fit: `η=b+Σw_jz_j+hiệu_ứng_thành_phố`, `AQI_hat=exp(η)`. Đổi exp bảo đảm dự báo dương. `exp(E[lnY|X])` không bằng `E[Y|X]` nói chung; code không thêm smearing correction. Không quảng cáo đây là dự báo trung bình không chệch.

## 26. Chọn alpha và mô hình đối chứng

Grid Ridge: **0,1;1;10;30;100;300**. Tính MAE validation bốn fold sau exp, chọn MAE trung bình thấp nhất:

| Mức | Alpha | MAE validation |
|---|---:|---:|
| L1 | 10 | 25,52 |
| L2 | 0,1 | 23,73 |
| L3 | 30 | 22,33 |
| L4 | 10 | 22,16 |

HGB thử depth 2/3, max_iter 100/200; learning rate 0,05, min_samples_leaf 40, random_state 42. L3 chọn depth2/200, MAE validation **22,28**, gần Ridge22,33. Đây là gradient boosting trên phần dư/loss, không phải mô hình tạo sinh và không “tự đoán theo cảm tính”.

Ridge giữ làm chính vì validation gần ngang và dễ trình bày tuyến tính; không vì Ridge tốt nhất mọi thước đo. Không thay mô hình chính sau khi thấy test HGB tốt hơn rồi vẫn gọi test hoàn toàn nguyên vẹn.

## 27. Ba baseline được tính thế nào?

1. **Trung bình theo thành phố:** từ y trong train (hoặc fold fit) của thành phố đó, dự báo cố định.
2. **Khí hậu tháng:** trung vị y theo City × tháng của ngày đích trong train; nếu nhóm tháng không có thì fallback trung vị thành phố.
3. **Persistence:** `AQI_hat(t+1)=AQI(t)`, không học hệ số.

Baseline persistence mạnh vì AQI có tính liên tục theo thời gian. Nếu mô hình không hơn baseline này thì độ phức tạp chưa mang lại lợi ích rõ.

Không lẫn validation với test: baseline trung bình **60,49 là validation;64,47 là test**. Khí hậu **55,82 validation;43,41 test**.

## 28. Ví dụ dự báo thật và phép tính em phải làm được

Artifact R2_B04 tại 13e93ae, đầu vào 19/11/2019, đích 20/11/2019:

| Thành phố | AQI hôm nay | L3 dự báo | Thực tế ngày đích | Sai số tuyệt đối L3 | Sai số tuyệt đối persistence |
|---|---:|---:|---:|---:|---:|
| Chennai | 63 | 71,591371 | 47 | 24,591371 | 16 |
| Hyderabad | 165 | 157,120167 | 181 | 23,879833 | 16 |

**Cả hai ví dụ này L3 đều kém baseline**, dù trung bình toàn test L3 tốt hơn. Đây không phải chọn ca xấu để phủ nhận mô hình mà để hiểu “tốt hơn trung bình” không nghĩa thắng từng ngày.

L3 không bằng cách cộng thẳng AQI với nhiệt độ hoặc nhân một tỷ lệ tùy ý. Nó là exp của tổng hệ số đã học × feature đã xử lý. Lượt này chưa xuất fitted Ridge coefficients, imputer median và scaler mean/std của đúng run để tự nhân ra 71,591371; vì vậy **chỉ xác nhận giá trị artifact và phép tính sai số, chưa tự tái tạo số dự báo bằng tay**. Nếu cần kiểm từng phép nhân phải xuất đúng fitted pipeline, không dùng hệ số OLS ở phần diễn giải thế vào Ridge.

---

# PHẦN V — ĐÁNH GIÁ: “CHÍNH XÁC BAO NHIÊU” PHẢI TRẢ LỜI ĐÚNG

### Thẻ nhớ IPO+ — Đánh giá và cảnh báo

`[Dự báo; thực tế] → [Tính lỗi → So baseline → Bootstrap → Xét ngưỡng] → [MAE; TP/FP/FN]`

- **Input:** Test1.947 cặp có cùng khóa cho mọi mô hình,389 cặp nặng; holdout đánh giá riêng.
- **Process:** Tính sai số từng cặp → so cùng baseline → tính bất định theo block → kiểm đánh đổi cảnh báo. Ngưỡng F2 đã chọn trên validation của train.
- **Output:** Test MAE23,47→19,52, giảm16,8%; riêng L2→L3 khoảng1,40điểm. L3≥166 có377TP,113FP,12FN; recall96,9%, precision76,9%.
- **Kiểm soát:** (1) Tự tính sai số ca Chennai:24,591371, kém baseline16; không chỉ chọn ngày mô hình thắng. (2) Xét ngưỡng trên float gốc:165,973826<166 vẫn không báo. Không diễn giảiMAE thành khoảng dự báo hay R² thành accuracy.

**Kịch bản nói:**

> “Em đánh giá bằng sai số so với baseline, không nói chung mô hình chính xác bao nhiêu phần trăm. Trên test, MAE L3 là19,52 so23,47 của cách ngày mai bằng hôm nay. Nhưng riêng weather chỉ đóng góp khoảng1,40điểm khi soL3 vớiL2. Cảnh báo là một bài toán đánh đổi khác: hạ ngưỡngL3 xuống166 bắt được377trong389ca nặng, đồng thời có113báo nhầm. Em phải trình bày cả hai vế. Chính hai ví dụ ngày19/11 của Chennai và Hyderabad đều thua baseline cũng giúp thấy kết quả trung bình không bảo đảm từng ngày đều tốt.”

**Nếu đã tự thực hành, bổ sung:** “Em đã tính377/389 và377/490 để phân biệt recall vớiprecision, và kiểm ca165,973826 trước khi làm tròn.” Không nói đã tự tính toàn bộ bootstrap nếu chỉ đọc artifact.


## 29. Công thức, ý nghĩa, điều không được nói

Với n cặp có thực tế y và dự báo p:

- `MAE = Σ|y−p|/n`: sai lệch tuyệt đối trung bình, điểm AQI.
- `RMSE = sqrt(Σ(y−p)²/n)`: phạt mạnh sai số lớn.
- `R² = 1−Σ(y−p)²/Σ(y−mean(y))²`: so mức sai số bình phương với việc dùng trung bình y trên tập đánh giá làm mốc.
- `% giảm MAE = 100×(MAE_baseline−MAE_model)/MAE_baseline`.

MAE19,52 không có nghĩa mọi ngày đều nằm trong ±19,52; không phải khoảng dự đoán. R²0,91 không phải 91% ngày đúng. Giảm MAE16,8% không phải “độ chính xác83,2%” hay “96,9% chính xác”.

## 30. Kết quả Test chính

| Mô hình | MAE | RMSE | R² |
|---|---:|---:|---:|
| Trung bình thành phố | 64,47 | 85,15 | 0,26 |
| Khí hậu tháng | 43,41 | 64,28 | 0,58 |
| Persistence | 23,47 | 37,61 | 0,86 |
| Ridge L1 | 22,94 | 36,00 | 0,87 |
| Ridge L2 | 20,92 | 31,89 | 0,90 |
| Ridge L3 | 19,52 | 30,23 | 0,91 |
| Ridge L4 tham chiếu | 19,08 | 29,62 | 0,91 |
| HGB L3 đối chứng | 18,03 | 28,55 | 0,92 |

L3 giảm **3,947341 điểm**, khoảng **16,8%** so persistence. Riêng thêm weather L2→L3 giảm khoảng **1,40 điểm**, khoảng **6,7% của MAE L2**. Không quy toàn bộ16,8% là công của weather vì L3 còn thêm chất so với baseline.

Ngày nặng: MAE L3 **39,77**, persistence **47,46**. Ngày khác: **14,46** và **17,48**. Kết luận: giảm sai số ở cả hai, nhưng ngày quan trọng về sức khỏe vẫn khó hơn nhiều.

Riêng hai thành phố (output notebook làm tròn): Chennai test244 cặp/10nặng, MAE19,4→17,0, giảm12,4%; Hyderabad244 cặp/0nặng, MAE11,4→9,7, giảm14,9%. Các tỷ lệ giảm được tính từ số chưa làm tròn, không tính ngược chính xác từ hai số in một chữ số. **Không thể dùng test này chứng minh bắt được ngày nặng Hyderabad**. Không lấy số MAE Chennai làm số chung tám thành phố.

## 31. Có chắc hơn hay chỉ chênh ngẫu nhiên?

Dữ liệu ngày gần nhau và các thành phố cùng ngày không độc lập. Code bootstrap theo **khối14 ngày lịch chung cho mọi thành phố**, không bốc từng dòng rời rạc:

1. Tính sai số tuyệt đối hai mô hình trên cùng cặp.
2. Gán block từ khoảng cách ngày so ngày đích nhỏ nhất, chia nguyên14.
3. Cộng sai số và số dòng từng block.
4. Lấy mẫu lại các block có hoàn lại, **4.000 lần**, seed0.
5. Mỗi lần tính hiệu tổng sai số chia tổng số dòng được lấy mẫu.
6. Lấy percentile2,5%/97,5% làm khoảng95%.

Không gọi là trung bình không trọng số của MAE từng block: block thiếu dòng cần được tính đúng số quan sát.

- Test ΔMAE L3−baseline≈−3,95; KTC **[−5,40;−2,56]**.
- Test ΔMAE L3−L2≈−1,40; KTC **[−1,93;−0,93]**.
- L1−baseline≈−0,53; KTC **[−1,19;+0,08]**, chưa đủ bằng chứng hơn.

Khoảng chứa/toàn âm trả lời độ không chắc **của hiệu số metric**, không phải độ không chắc cho một dự báo ngày mai và không sửa được leakage có hệ thống.

## 32. Biến dự báo thành cảnh báo

Nhãn thật: `heavy = AQI(t+1)≥201`. Có hai chế độ so sánh:

- Chung201: cảnh báo nếu dự báo≥201, persistence dùng AQI(t)≥201.
- Ngưỡng ưu tiên recall: chọn từng mô hình trên **dự báo ngoài fold của train**, không chọn trên test. L3≥166, baseline≥160.

Tại sao cảnh báo166 mà nhãn thật201? Vì ngưỡng phát tín hiệu có thể hạ để giảm bỏ sót khi dự báo có sai số. Không đổi định nghĩa ngày nặng thành166.

Code `best_threshold()` duyệt80..300, bước1, tối đa:

`F2 = 5TP/(5TP+4FN+FP)`.

`β=2` làm bỏ sót có trọng số mạnh hơn trong mục tiêu này; không nghĩa recall lúc nào cũng đúng gấp bốn precision. Nếu nhiều ngưỡng cùng tối đa, `argmax` chọn ngưỡng đầu trong grid tăng dần.

## 33. TP/FP/FN/TN và phép thay số

- TP: có cảnh báo, thực tế nặng.
- FP: có cảnh báo, thực tế không nặng.
- FN: không cảnh báo, thực tế nặng.
- TN: không cảnh báo, thực tế không nặng.

`Recall=TP/(TP+FN)`; `Precision=TP/(TP+FP)`; `F1=2TP/(2TP+FP+FN)`.

| Test | TP | FP | FN | TN | Recall | Precision |
|---|---:|---:|---:|---:|---:|---:|
| L3≥166 | 377 | 113 | 12 | 1.445 | 96,9% | 76,9% |
| Baseline≥160 | 374 | 143 | 15 | 1.415 | 96,1% | 72,3% |
| L3≥201 | 346 | 40 | 43 | 1.518 | 88,9% | 89,6% |
| Baseline≥201 | 333 | 59 | 56 | 1.499 | 85,6% | 84,9% |

L3 F2: recall377/389; precision377/490. Có490 cảnh báo, **không phải490 ngày nặng**. Hạ ngưỡng tăng recall nhưng FP113 thay vì40 ở ngưỡng201. Không trình bày lợi ích mà giấu đánh đổi.

So hai ngưỡng F2 công bằng: chênh recall khoảng0,8 điểm phần trăm, KTC chứa0; **không khẳng định recall L3 hơn có ý nghĩa thống kê**. Notebook cho precision/F1 tốt hơn trong phép so sánh này. Riêng L3 so L2 ở ngưỡng chọn, cảnh báo chưa có cải thiện rõ; weather giúp MAE không tự động giúp mọi chỉ số cảnh báo.

Không ưu tiên accuracy vì tập nhiều ngày không nặng: mô hình không bao giờ cảnh báo cũng có vẻ đúng nhiều nhưng recall0.

**Ca sát ngưỡng:** Amritsar t03/01/2020→t+104/01, p165,973826<166; thực tế221. Phải FN, dù hiển thị làm tròn166. Luôn so float gốc rồi mới định dạng.

## 34. Holdout cần nói thận trọng

975cặp,18nặng; MAE L3 **13,783362**, baseline **14,803077**. Δ≈−1,019714; dùng khoảng artifact đã chốt **[−2,702124;+0,483098]**. Chưa đủ bằng chứng kết luận giảm MAE trên giai đoạn này; không phải đã chứng minh hai mô hình tương đương.

MAE thấp hơn test không tự chứng minh mô hình tốt lên: phân bố AQI và tần suất nặng khác. Không quy nhân quả toàn bộ thay đổi cho phong tỏa; giai đoạn còn có mùa, thay đổi phát thải và đoạn trước phong tỏa.

Vì chỉ18nặng, không quảng cáo tỷ lệ cảnh báo holdout như kết quả ổn định. Có thể tính số đếm để minh họa replay nhưng phải ghi mẫu nhỏ. Với Hyderabad không có ca nặng ở test/holdout thì recall không có mẫu số, không được viết100%.

---

# PHẦN VI — TRƯỚC KHI TIN MÔ HÌNH, EM CẦN HIỂU CÁC CHẨN ĐOÁN

### Thẻ nhớ IPO+ — Chẩn đoán và giới hạn

`[Residual; feature] → [Xem hình → Kiểm giả định → Thử độ bền → Khoanh giới hạn] → [Kết luận có điều kiện]`

- **Input:** Chẩn đoán OLS trên5.118 dòng train đủfeature, kết quả Ridge và các phép kiểm độ bền lưu sẵn.
- **Process:** Đọc residual → xem VIF/phụ thuộc thời gian → so phép kiểm độ bền → rà phạm vi leakage. Dùng nhiều bằng chứng vì một metric đẹp có thể che sai sót.
- **Output:** Log giảm dạng phễu nhưng không chữa mọi giả định; dùngSE bền/block để diễn giải. Kết quả dự báo là hồi cứu; F01 chưa đóng.
- **Kiểm soát:** (1) Phân biệt hệ sốOLS với fittedRidge, không dùng sai mô hình để giải thích một số dự báo. (2) Nhận ra cắt bảngclean không kiểm được tác động nhìn tương lai trong cleaner. Đây là kết luận đã có của phiên rà soát, không xác nhận Tùng tự phát hiện đầu tiên.

**Kịch bản nói:**

> “Em không dừng ởMAE thấp. Em còn phải xem residual có phình theo mứcAQI không, có tự tương quan không và các biến có tương quan cao không. Log giúp giảm hình phễu nhưng không làm mọi giả định tự nhiên đạt. Em cũng táchOLS dùng diễn giải vớiRidge dùng dự báo. Quan trọng nhất là phép thửas-of cũ chỉ cắt bảng đãclean: nếu cleaner trước đó nhìn cả tương lai thì phép thử ấy chưa đủ. Vì vậy em không nói hệ thống đã an toànrealtime hoặc F01 đã đóng.”

**Câu trả lời khi chưa tự chạy chẩn đoán:** “Các con số này có trong output lưu; em đã học cách đọc và giới hạn của chúng, chưa nhận đã tự chạy lại toàn bộ kiểm định.”


## 35. OLS diễn giải không phải Ridge dự báo

Notebook fit OLS ở L3 trên **5.118/5.741 dòng train đủ feature**, khoảng89%; Ridge dự báo dùng pipeline impute. Hai mô hình không cùng chính xác hệ số. Không đem bảng OLS vào giải thích phép nhân ra dự báo Ridge từng ngày.

- Residual = y−fitted. Với AQI gốc, độ lớn residual tăng theo fitted, hình có dạng phễu; Spearman(|residual|,fitted) **0,23**.
- Với log AQI còn **−0,03**: giảm rõ dạng phễu, nhưng không chứng minh phương sai hoàn toàn đều.
- Breusch–Pagan LM408,51→311,11; notebook vẫn dùng sai số chuẩn cluster theo khối14 ngày thay vì tin SE thường. Không so hai con số LM như tỷ lệ phần trăm đã chữa hết.
- Q–Q plot kiểm đuôi residual so chuẩn; lệch ở đuôi là cảnh báo về giả định, không tự động bắt xóa điểm.
- Residual trung bình tuần quanh0 là điều nên xem; có đoạn lệch kéo dài thì mô hình chưa bắt hết cấu trúc thời gian.
- ACF lag1 theo thành phố: Chennai0,12; Hyderabad0,34 trong output lưu. Có phụ thuộc theo thời gian, lý do không dùng giả định dòng độc lập đơn giản.
- VIF lịch sử AQI: aqi_0=14,5;aqi_1=12,2;aqi_wk=10,9;temp8,8. Không diễn giải một hệ số lag riêng thành tác động nhân quả.
- Cook:343 dòng vượt4/n,6,7%, max0,078. Đây là chỉ báo ảnh hưởng; không phải lệnh xóa343 dòng.

## 36. Hệ số thời tiết em được nói đến mức nào?

Từ OLS log trên train, với sai số chuẩn bền và giữ các biến khác không đổi:

- Độ ẩm +10 điểm% đi cùng AQI ngày mai khoảng−1,2%.
- Gió +1m/s đi cùng khoảng−1,9%.
- Mưa10mm so0mm đi cùng khoảng−9,2%.

Với biến x tuyến tính, thay đổi Δx: `% thay đổi =100×(exp(βΔx)−1)`. Với mưa log1p, từ0 lên10 dùng `exp(β×ln11)−1`. Không nhân β trực tiếp với10mm nếu mô hình dùng log mưa.

Đây là liên hệ có điều kiện, không phải bằng chứng “em tăng độ ẩm là chắc chắn giảm ô nhiễm”. Không có bằng chứng rõ cho nhiệt độ/áp suất/lớp biên sau điều chỉnh không nghĩa những yếu tố đó vô tác dụng trong tự nhiên.

## 37. Độ bền kết quả đã có trong output, chưa chạy lại ở đây

- Bỏ ngẫu nhiên10% dòng train, lặp100 lần: ΔMAE L3−baseline khoảng−4,02 đến−3,81. Không gọi đây là KTC của test.
- Bỏ Gurugram để giảm gần trùng thời tiết Delhi: MAE baseline21,51,L3 18,16. Chỉ hỗ trợ độ bền dưới phép bỏ cụ thể này.
- Giữ/bỏ mask nội suy ở builder: MAE đổi nhỏ trong notebook. **Không suy ra F01 vô hại**, vì phép ấy không kiểm toàn bộ cleaner/suspect/cohort.
- Bỏ sin/cos: MAE L1 23,14,L3 19,60; weather vẫn có lợi thế ở phép thử đó.
- Nhiều phân tích đã dùng test: không còn mô tả test là tập hoàn toàn chưa từng bị dùng để suy nghĩ/chọn phân tích.

### 37a. Phần G của Notebook 06: kiểm lại phát hiện từ Notebook 05

Đây là phân tích liên hệ cùng ngày, **khác tập cặp t→t+1 của hồi quy**. Vì thế một số số dòng khác bảng mô hình là hợp lý, không tự xem là sai số đếm.

1. Đọc AQ ghép weather trong khoảng chung; giữ ngày có AQI.
2. Chọn năm thành phố đủ ca nặng theo quy ước EDA. Chennai/Hyderabad không tự động có mặt chỉ vì là phần cá nhân.
3. Tách giai đoạn theo Date quan sát, không Date_target.
4. Trong mỗi giai đoạn, trừ trung vị City×Month để tạo anomaly AQI, độ ẩm, nhiệt độ. Việc này giảm mùa/thành phố trong so sánh, không loại mọi confounder.
5. Tính Spearman của các anomaly và khoảng bootstrap theo block.
6. Chia độ ẩm thành ba nhóm (tertile) trong từng City×Month; so tỷ lệ AQI≥201 giữa nhóm ẩm thấp/cao, dùng đúng số ngày trong từng nhóm làm mẫu số.
7. Tính khoảng của chênh lệch tỷ lệ bằng bootstrap block, không coi mỗi ngày độc lập.

Kết quả output: tương quan độ ẩm âm ở cả hai giai đoạn và cả năm thành phố; train khoảng−0,10..−0,39, test−0,15..−0,32. Khoảng loại0 ở8/10 trường hợp, hai trường hợp Lucknow chưa rõ. Delhi ẩm thấp/cao: train67,07%/48,79%, test62,35%/43,75%; chênh train18,28điểm% KTC[3;33], test18,60 KTC[−6;41]. Chiều giống nhau nhưng độ lớn test còn chưa chắc.

Notebook05 đã nhìn cả giai đoạn test để khám phá nên **không gọi phép này là tái lập độc lập hoàn toàn ngoài mẫu**. Đây là kiểm sự nhất quán mô tả sau chia giai đoạn. Nó không chứng minh “độ ẩm gây giảm ô nhiễm”.

### 37b. Bản đồ các hình dự báo: nhìn để trả lời câu gì?

Ngoài hình outlier đã trực tiếp mở, các mô tả dưới dựa trên code vẽ và output, không phải xác nhận độ đọc của hình trong bản Docs cuối:

- **model_01_residual_diagnostics:** bốn ô; residual–fitted ở hai thang, Q–Q, residual trung bình tuần. Đọc hình phễu/đuôi/lệch kéo dài; mục tiêu là nhận ra giả định chưa hoàn hảo, không khoe hình “đẹp”.
- **model_02_mae_by_model:** thanh ngang MAE, vạch baseline, L3 nhấn màu và L4 gạch sọc. Thanh ngắn hơn tốt hơn trên cùng test; không đọc thành phần trăm accuracy. L4 gạch sọc để tách tham chiếu biết weather ngày mai.
- **model_03_mae_by_city:** mỗi thành phố hai thanh baseline/L3; nhãn kèm số ngày nặng. L3 ngắn hơn ở từng thành phố trong output, nhưng không dùng mức thấp ở Hyderabad để suy bắt ngày nặng tốt khi số ca thật bằng0.
- **Hình đánh đổi cảnh báo:** đọc recall cùng precision theo ngưỡng; hạ ngưỡng không phải cải thiện miễn phí. Phải kiểm tra điểm baseline đã được chọn ngưỡng công bằng hay chưa.
- **Hình kiểm lại weather:** dùng tỷ lệ và khoảng bất định theo từng giai đoạn; một chênh lệch dương có khoảng chứa0 không phải bằng chứng chắc chắn về độ lớn.

Nếu giám khảo chỉ vào hình bất kỳ, trả lời theo thứ tự: đơn vị mỗi chấm/thanh → trục và mẫu số → khoảng thời gian → mẫu hình → so baseline/nhóm → giới hạn. Không chỉ đọc tiêu đề kết luận.

## 38. Tại sao phép thử as-of cũ đạt mà F01 vẫn mở?

Notebook cắt bảng **đã làm sạch** và weather ở một số ngày rồi tính lại features; so feature của ngày t giữa bản cắt và đầy đủ. Nó kiểm builder ở những mốc đó, **không dựng lại toàn bộ raw→clean theo thông tin có sẵn từng ngày**.

Các điểm lọt qua phép thử:

- Cờ flatline nhận diện toàn run có thể phụ thuộc việc ngày thứ ba xuất hiện, ảnh hưởng cách nhìn hai ngày đầu.
- Luật nghi lỗi dùng lân cận cả trước/sau và top của cả chuỗi.
- AQI đã bị loại bởi luật hồi cứu có thể đổi nhãn/điều kiện giữ mẫu.
- Pipeline fit-train đúng không tự chữa những biến đổi upstream đã nhìn tương lai.

Vì vậy lời bảo vệ đúng là: “Em có các biện pháp giảm rò rỉ ở feature/pipeline, nhưng kiểm tra cũ chưa đủ để xác nhận toàn chuỗi causal. Em trình bày kết quả như thí nghiệm hồi cứu và không nhận đã đóngF01.” Thiết kế sửa dự kiến dùng nhãn raw và feature snapshot chỉ từ quá khứ là **hướng sửa**, không thay kết quả đã nghiệm thu bằng số thử nghiệm mới.

---

# PHẦN VII — AI GIÚP GÌ, EM THỰC SỰ KIỂM CHỨNG ĐẾN ĐÂU?

### Thẻ nhớ IPO+ — Sử dụng AI và trách nhiệm cá nhân

`[Code; gợi ý AI] → [Đọc luồng → Tính mẫu → So nguồn → Ghi giới hạn] → [Hiểu và kiểm được]`

- **Input:** Công cụAI, code chung, artifact và trách nhiệm cá nhân.
- **Process:** Xác định điều cần hiểu → tự kiểm mẫu nhỏ → so nguồn → công khai phần chưa kiểm. AI hỗ trợ không thay cho bằng chứng.
- **Output:** Một danh sách cụ thể các kiểm tra cá nhân thực sự đã làm; chưa thực hành thì trạng thái là chưa làm, không phải đã đạt.
- **Kiểm soát:** Chọn1–2 phép trong mục41 để tự mở file và tính trước mặt người khác. Chỉ chuyển câu “cần kiểm” thành “đã kiểm” sau khi làm, lưu tênfile/khóa/ngày/kết quả; không cần tạo thêm hồ sơaudit lớn.

**Kịch bản nói — bản trung thực trước khi hoàn tất thực hành:**

> “Em có sử dụngAI hỗ trợ, nhưng không dùng việcAI trả lời trôi chảy để kết luận code đúng. Em phân biệt những kết quả nhóm đã lưu và việc em tự kiểm. Với phần em chưa tự thực hiện, em nói rõ. Để làm chủ phần này, em cần tự tính được nội suy, lagAQI, sai số một ngày vàrecall/precision; đồng thời chỉ đúng giới hạn của kiểm rò rỉ. Những phép kiểm nhỏ nhưng cụ thể có ý nghĩa hơn câu ‘em đã kiểm tra hết’.”

**Mẫu chỉ điền sau thực hành:** “AI hỗ trợ em ở [việc thật]. Em tự kiểm [file/khóa] bằng [phép tính/thao tác], kết quả [số thực tế]. Qua đó em xác nhận được [phạm vi hẹp], còn [giới hạn] em chưa xác nhận.” Không bịa tình huống mình đổi thuật toán hoặc sửa lỗiAI chỉ để có câu chuyện độc lập.


## 39. Không viết lại lịch sử đóng góp cho đẹp

Repo và output không đủ chứng minh ai gõ từng dòng hay cá nhân đã tự xem từng bảng. Có thể nói AI hỗ trợ đề xuất cấu trúc code, giải thích thống kê, soạn nháp diễn giải và rà tính nhất quán **nếu đúng với quá trình cá nhân**. Không khẳng định tất cả chi tiết đó là lịch sử đã xác minh.

> “Em có dùng AI hỗ trợ phần code và giải thích khó. Em không coi output của AI là bằng chứng đúng. Điều em phải nắm là một dòng vào mô hình chứa gì, dữ liệu nào không được phép biết, vì sao baseline mạnh và metric được tính từ những số nào. Với những kiểm tra em chưa tự làm, em nói rõ thay vì nhận là đã tự kiểm hết.”

## 40. Phân tầng bằng chứng hiện có

| Công đoạn | Bằng chứng thực sự hiện có | Chưa được suy thành |
|---|---|---|
| Missing/outlier | Code, CSV, output archive | Tùng tự kiểm tay mọi ô |
| Dự báo | Output NB06, artifact dự báo đã lưu | Lượt này train lại thành công |
| Số liệu trong tài liệu này | RA đếm CSV raw/interim/clean/merged; đối chiếu ví dụ bằng Python chuẩn | Kiểm toàn bộ môi trường hoặc tính đúng cảm biến |
| Hình outlier | RA mở hình nhúng trong archive | Đã xem mọi hình bản báo cáo mới |
| Demo | RA đã kiểm dữ liệu trong phiên trước; Dev báo browser đạt | Tùng trực tiếp thao tác browser đó |
| F01 | Có bằng chứng giới hạn và hồ sơ mở | Pipeline đã được chứng nhận realtime |

## 41. Bài thực hành cá nhân trước bảo vệ — chưa đánh dấu hoàn tất thay em

1. Mở raw, lọc City: đọc được2.009 và2.006; tự giải thích khác ba ngày.
2. Tự đếm thiếu PM10/Xylene Chennai; kiểm Xylene Hyderabad không thiếu100%.
3. Mở `flag_flatline_zeros`; chỉ ra điều kiện≥3 và thời điểm tạo cờ.
4. Tính tay ví dụ nội suy61,985 và38,195; chỉ ra dữ liệu ngày sau được dùng ở đâu.
5. Mở `_interpolate_short_gaps`; giải thích vì sao phải trả lại toàn gap>14.
6. Mở `flag_outliers_iqr`; tìm nhóm tháng,1,5IQR,min_group_n10; chứng minh không có lệnh xóa giá trị ở hàm ấy.
7. Tìm một ngày nghi lỗi Hyderabad trong raw và bảng cuối; so cả PM2.5/AQI/Bucket/cờ suspect.
8. Từ bảy AQI Chennai19/11 tự tính mean85,428571; nói vì sao không gồm63 của hôm nay.
9. Mở `make_pipe`; tìm imputer/scaler/Ridge; phân biệt fit và transform.
10. Từ artifact tự tính sai số Chennai24,591371 và baseline16; chấp nhận mô hình có ngày thua.
11. Tính377/389,377/490; giải thích490 khác389 thế nào.
12. Chỉ đúng phép thử as-of và giải thích phần upstream nó không kiểm.

Sau khi tự làm, có thể nói đúng sự thật: “Em đã kiểm các mốc ... bằng ...”. Chưa làm thì dùng “em hiểu cách kiểm và sẽ thực hiện”, không nói đã hoàn tất.

---

# PHẦN VIII — VIẾT BÁO CÁO VÀ ĐỐI CHIẾU YÊU CẦU

### Thẻ nhớ IPO+ — Báo cáo và yêu cầu nhóm

`[Kết quả; yêu cầu] → [Chọn nguồn → Nối lập luận → Đối chiếu bảng → Ghi hạn chế] → [Báo cáo nhất quán]`

- **Input:** Kết quả nhiều notebook/phiên bản và bản báo cáo mới, không chỉ một bảngmetric.
- **Process:** Chọn đúng phiên bản → giải thích phương pháp → đối chiếu số/lời → ghi giới hạn. Báo cáo giúp người đọc hiểu tại sao kết luận được phép rút ra.
- **Output:** Chuỗi lập luận dữ liệu→phương pháp→kết quả→giới hạn; trách nhiệm viết cụ thể cần Tùng xác nhận. Không mặc định một mình viết toàn bộ.
- **Kiểm soát:** (1) Phân biệt60,49/55,82validation với64,47/43,41test. (2) Không gọiL4 là cận trên được chứng nhận, không quy toàn bộ16,8% cho weather. BảnDocs mới chỉ được bên kiểm tra chéo đối chiếu chọn lọc sáu mốc, chưa chứng nhận toàn văn.

**Kịch bản nói — cần tự xác nhận phần viết:**

> “Trong phạm vi báo cáo em tham gia, em cần làm rõ dữ liệu đã qua bước nào và mỗi kết quả trả lời câu hỏi gì. Ví dụ bảngtest phải dùng sốtest, không lấy sốvalidation vì trông thuận mắt. Khi viết vềweather, em phải soL3 vớiL2 để không nhận cả lợi ích của chất ô nhiễm là lợi ích thời tiết. Em cũng giữ các hạn chế ngay cạnh kết luận, đặc biệt là dữ liệu hồi cứu vàF01. Phần em trực tiếp viết là [nêu đúng chương/mục đã làm]; phần khác em chỉ tham gia đối chiếu hoặc phối hợp.”

Không đọc nguyên chỗngoặc như câu hoàn chỉnh. Xác nhận phạm vi trước khi dùng kịch bản để trình bày đóng góp.


## 42. Viết báo cáo không phải chỉ dán output

Trách nhiệm cần bảo vệ gồm:

1. Nối vấn đề sức khỏe/ô nhiễm với câu hỏi đo được, không để phần mô hình lấn át câu hỏi chính.
2. Mô tả nguồn AQ và weather, mức ngày, đơn vị và phạm vi.
3. Tách cách xử lý khỏi kết quả: quy tắc missing/outlier trước; số thay đổi và hạn chế sau.
4. Chọn hình trả lời câu hỏi; giải thích trục, mẫu số, giai đoạn, phần tăng/giảm, ngoại lệ.
5. Giữ số liệu test khác validation; không ghép60,49/55,82 vào bảng test.
6. Với mô hình, trình bày baseline trước rồi L1/L2/L3, tách weather thêm được gì.
7. Nêu giới hạn: chọn tám thành phố không đại diện ngẫu nhiên; thời tiết tái phân tích; nội suy hồi cứu; luật nghi lỗi; mẫu ngày nặng nhỏ; F01.
8. Đồng bộ bảng và lời kết: không dùng R² như accuracy, không gọi L4 cận trên chắc chắn, không biến liên hệ thành nhân quả.
9. Dùng báo cáo mới làm bản trình bày cuối; báo cáo cũ chỉ giúp truy vết, không phủ định dữ liệu mới đã kiểm.

Ở lượt này chưa có bằng chứng đủ để nói Tùng một mình viết toàn bộ chương hoặc đã đối chiếu toàn bộ bản Docs cuối. Cần cá nhân xác nhận phạm vi viết thực tế.

## 43. Khớp yêu cầu nhóm trưởng đến đâu?

Đối chiếu dưới đây với quy ước nhóm được ghi trong notebook archive và brief/checklist dự án; **không coi toàn bộ checklist BA là mệnh lệnh cá nhân trực tiếp của nhóm trưởng**, cũng không tự tính phần trăm điểm học phần.

| Yêu cầu/quy ước có thể truy vết | Mức đáp ứng | Bằng chứng | Giới hạn |
|---|---|---|---|
| Phụ trách hai thành phố | ✅ Có sản phẩm | Raw lọc4.015 dòng, hai clean CSV | Phân công cá nhân theo người dùng cung cấp |
| Zero run≥3→NaN, có cờ | ✅ Có triển khai | utils.py; output archive | Heuristic hồi cứu |
| Chỉ điền gap≤14 | ⚠️ Code hiện tại phù hợp; checkpoint cũ lệch | `_interpolate_short_gaps`; bảng số thiếu | Không lấy checkpoint cũ làm kết quả cuối |
| Không nội suy AQI | ✅ Đúng bước missing | AQI không trong cols nội suy | Pipeline nghi lỗi vẫn có loại một số AQI |
| Xylene đồng nhất | ✅ Bảng cuối bỏ chung | pipeline.py; archive ghi quyết định nhóm trưởng | Checkpoint Hyderabad cũ còn cột |
| IQR tháng chỉ gắn cờ | ✅ Đúng ở hàm IQR | flag_outliers_iqr | Luật suspect là bước khác có đổi ô |
| Schema ghép chung | ✅ Có sản phẩm | Hai clean40 cột, merged40 | Output cũ39 cột cần gắn phiên bản |
| Mô hình tuyến tính và baseline | ✅ Có | NB06, model_utils.py | Không đồng nghĩa mọi giả định đạt |
| Chia thời gian, fit preprocessing train | ✅ Ở builder/pipeline đã đọc | NB06 fold; make_pipe | Gap16 dòng không bảo đảm lịch tuyệt đối |
| Hồi quy và cảnh báo, metric phù hợp | ✅ Có | MAE/RMSE/R²; confusion/recall/precision | Weather không cải thiện rõ mọi metric cảnh báo |
| Dự báo không rò rỉ toàn pipeline | ⚠️ Chưa chứng minh | F01, giới hạn cleaner/as-of | Không nhận hoàn thành yêu cầu realtime |
| Báo cáo mới đồng bộ toàn bộ | ❓ Chưa kiểm toàn văn lượt này | Cần bản Docs cuối | Không tự đánh đạt100% |

Kết luận nên nói: “Các sản phẩm chính có đủ để trình bày quá trình và kết quả hồi cứu; phần đảm bảo causal/realtime còn giới hạn. Em không quy đổi thành100% hoàn thành khi chưa có nghiệm thu cho giới hạn đó.”

---

# PHẦN IX — LUYỆN VẤN ĐÁP BẰNG HIỂU BIẾT

### Thẻ nhớ IPO+ — Trả lời hội đồng

`[Câu hỏi] → [Xác định phạm vi → Nêu cách làm → Dẫn số → Giới hạn] → [Trả lời có bằng chứng]`

- **Input:** Một câu hỏi có thể nhắm vào thao tác, công thức, kết quả hoặc tính trung thực.
- **Process:** Nói đúng câu đang hỏi → giải thích lựa chọn → đưa một ví dụ → nêu giới hạn liên quan. Không kéo mọi câu về lời giới thiệu đã học thuộc.
- **Output:** Câu trả lời ngắn đủ ý, có thể mở sâu bằng bảng/code đã dẫn trong tài liệu.
- **Kiểm soát:** Nếu quên số chính xác, nói rõ và xin đối chiếu bảng; không đoán. Nếu câu hỏi vượt phần tự kiểm, phân biệt kết quả artifact với bằng chứng cá nhân.

**Kịch bản chuyển ý khi được hỏi sâu:**

> “Em xin tách câu này thành đầu vào, cách xử lý, kết quả và điểm em cần kiểm soát. Ở đầu vào…, nhóm chọn cách… vì… Kết quả em đối chiếu ở… Điểm không được kết luận quá mức là… Nếu thầy/cô muốn, em có thể mở đúng hàm hoặc ví dụ để giải thích tiếp.”

**Ví dụ đầy đủ — ‘Vì sao không xóa hết outlier?’:**

> “Đầu vào là chuỗi nồng độ có đỉnh cao, mà đỉnh có thể là ô nhiễm thật. Quy trìnhIQR của nhóm chỉ xác định điểm lệch so tháng rồi thêm cờ; luật nghi lỗi là bước riêng. Đầu ra vì vậy vẫn giữ ngày và phần lớn giá trị cao. Điểm kiểm soát là phải xem hành động nằm ở hàm nào, không nhầm cờoutlier với lệnhxóa. Em cũng không gọi luật nghi lỗi là xác nhận cảm biến hỏng.”


## 44. Những câu dễ bị hỏi xoáy

**Hỏi: Sao làm sạch xong vẫn thiếu?**

“Vì em chỉ điền đoạn ngắn có hai điểm neo, không giả lập dữ liệu cho hàng tháng trống. Missing tăng ở một số cột còn do nhận diện runzero nghi vấn. Em đánh giá chất lượng bằng quy tắc và dấu vết, không chỉ phần trăm đầy bảng.”

**Hỏi: Sao không bỏ PM10 Chennai?**

“Nhóm giữ schema và phần quan sát còn có ích cho một số phân tích, nhưng phải ghi thiếu khoảng84,5%. Mô hình06 không dùng PM10 nên không ép một biến quá thiếu vào chỉ để đủ cột.”

**Hỏi: Sao cứ ba ngày0 là lỗi?**

“Đó là heuristic để đánh dấu nghi vấn, không xác nhận thiết bị hỏng. Em hiểu nó có thể nhầm zero hợp lệ và còn gây rủi ro nhìn tương lai khi nhận diện toàn run. Vì vậy không nhận đây là quy tắc vật lý tuyệt đối.”

**Hỏi: Em xóa bao nhiêu outlier?**

“IQR chỉ gắn cờ, không xóa. Bước suspect riêng đặtNaN hai ngày ở Chennai và năm ngày ở Hyderabad cho PM2.5/AQI liên quan. Không xóa cả dòng, và chưa được xem các nghi vấn ấy là lỗi cảm biến chắc chắn.”

**Hỏi: Nội suy có nhìn tương lai không?**

“Có, nội suy tuyến tính hồi cứu dùng điểm sau. Feature builder mask lại theo cờ và ffill quá khứ≤2ngày, nhưng upstream còn có rủi ro; do đó F01 chưa đóng.”

**Hỏi: Dự báo có bừa không?**

“Không. Có nhãn ngày kế tiếp, feature xác định, Ridge tối ưu loss có regularization, chọnalpha bằng validation thời gian, rồi tính sai số trên test. Nhưng có quy trình không tự bảo đảm đúng; phải xem baseline, chẩn đoán và leakage.”

**Hỏi: Độ chính xác bao nhiêu?**

“Ở thí nghiệm test1.947cặp, L3 MAE19,52điểm, RMSE30,23; giảm MAE16,8% so persistence. Khi cảnh báo ngưỡng166, recall96,9% và precision76,9%. Mỗi số trả lời câu hỏi khác nhau, em không gộp thành một phần trăm chính xác.”

**Hỏi: Weather giúp được bao nhiêu?**

“So L3 với L2 cùng mô hình: MAE giảm khoảng1,40điểm, khoảng6,7%. Không lấy toàn bộ3,95điểm so persistence gán cho weather. Cảnh báo ở ngưỡng tối ưu không cho thấy weather cải thiện rõ mọi metric.”

**Hỏi: Sao dùng Ridge khi HGB test tốt hơn?**

“Validation L3 gần ngang22,33/22,28 nên giữ mô hình tuyến tính chính để giải thích. Test HGB18,03 tốt hơn Ridge19,52 được báo công khai, không đổi lựa chọn rồi làm như đã chọn trước test.”

**Hỏi: Hyderabad test không có ngày nặng thì có ích gì?**

“Vẫn đánh giá được sai số hồi quy và báo nhầm, nhưng không ước lượng recall với mẫu số0. Không có bằng chứng test riêng cho khả năng bắt ngày nặng ở Hyderabad.”

**Hỏi: AI làm hết thì em làm gì?**

“Em phải chịu trách nhiệm về phần em nhận, không lấy việc AI viết code làm lý do không hiểu. Em có thể chỉ ra từng bước, tự tính các ví dụ và nói rõ kiểm tra nào em tự làm. Chỗ chưa kiểm em không nhận thay. Dùng AI không thay trách nhiệm giải thích và kiểm chứng.”

## 45. Mở đầu ngắn sau khi đã học kỹ

“Em là Trần Hoàng Tùng, phụ trách Chennai, Hyderabad, Notebook06 và tham gia báo cáo. Em bắt đầu từ4.015dòng của hai thành phố. Em không dọn theo cách xóa hết thiếu và ngoại lai, mà phân biệt thiếu rải rác, khối dài, zero nghi vấn và đỉnh nồng độ thật có thể có. Sau đó em dùng dữ liệu chung tám thành phố để dự báo AQI ngày kế tiếp, so với baseline ngày mai bằng hôm nay. Kết quả L3 giảm MAE test từ23,47 xuống19,52điểm; riêng thời tiết thêm vào giảm khoảng1,40điểm so L2. Em cũng trình bày đánh đổi cảnh báo và giới hạn rò rỉ hồi cứu, vì kết quả tốt phải đi cùng phạm vi kết luận đúng.”

Đoạn mở không thay thế giải thích từng bước phía trên. Nếu được hỏi sâu, quay lại code, bảng và ví dụ thay vì lặp slogan.

---

# PHỤ LỤC A — BẢN ĐỒ BẰNG CHỨNG CHO AI KIỂM TRA CHÉO

**Snapshot code/data:** `0337513d389ed46f371c1f59f1f747c462e62c13`.

| Nội dung cần kiểm | File/hàm/cell |
|---|---|
| Quy trình missing cá nhân lịch sử | `notebooks/archive/03_Missing values_chennai_hyderabad_.ipynb`, cell4/6/9/11 |
| Outlier, validity, schema lịch sử | `notebooks/archive/06_outliers_chennai_hyderabad.ipynb`, cell6/8/12/18/20/21 |
| Missing code hiện hành | `src/utils.py`: flag_flatline_zeros, diagnose_missing, _interpolate_short_gaps, impute_time_series |
| IQR và validity | `src/utils.py`: flag_outliers_iqr, validity_checks, check_consistency, check_duplicates |
| Luật nghi lỗi và schema cuối | `src/pipeline.py`: investigate, run_rule, apply_suspect_rule, clean_city, merge_cities |
| Tỷ số ngữ cảnh | `src/gap_utils.py`: contextual_ratio |
| Dữ liệu gốc và các checkpoint | `data/raw/city_day.csv`; `data/interim/{chennai,hyderabad}_after_{missing,outliers}.csv` |
| Sản phẩm cuối | `data/processed/{chennai,hyderabad}_clean.csv`; `data/processed/air_quality_8cities.csv` |
| Điểm nghi lỗi và nhật ký | `reports/suspect_points_8cities.csv`; `reports/cleaning_log_8cities.md` |
| Không dùng làm số cuối | `reports/cleaning_log_chennai_hyderabad.csv` và output archive không đồng bộ |
| Weather giờ→ngày | `src/weather_utils.py`: hourly_to_daily, build_daily, merge_weather |
| Features/split/pipeline/metrics | `src/model_utils.py`: make_features, build_dataset, make_pipe, baseline_preds, best_threshold, block_boot |
| Train/test và chẩn đoán | `notebooks/06_predict_aqi.ipynb`, cell3/5/6/9/10/13/18/21/22/27/30/32/34/48/51–55 |
| Giới hạn causal và hướng sửa | `reports/ra/round2/RA_DECISIONS_02.md`, `RA_DECISIONS_03.md`; không biến protocol thành kết quả nghiệm thu |

**Artifact dự báo khác snapshot:** `Air-Project-main/reports/ra/round2/evidence/R2_B04_baseline_predictions.csv` tại commit `13e93ae12c483f01a573ee51ef9562a315e45068`. Dùng khóa City+Date+Date_target+split, không so theo số thứ tự dòng.

**Nguồn khoảng tin cậy holdout:** `Air-Project-main/reports/ra/round2/evidence/R2_B04_baseline_paired_mae.csv` tại cùng commit `13e93ae12c483f01a573ee51ef9562a315e45068`; chọn dòng `baseline`, `holdout`, khối 14 ngày (9 khối), `Ridge L3` so `Ngày mai = hôm nay`: ΔMAE −1,019714, KTC95% [−2,702124; +0,483098]. Không lấy nhầm các dòng khối 7 hoặc 28 ngày.

**Link nguồn code/data:** https://github.com/HTung0511/Air_Project_Test/tree/0337513d389ed46f371c1f59f1f747c462e62c13/Air-Project-main

**Link artifact:** https://github.com/HTung0511/Air_Project_Test/blob/13e93ae12c483f01a573ee51ef9562a315e45068/Air-Project-main/reports/ra/round2/evidence/R2_B04_baseline_predictions.csv

# PHỤ LỤC B — YÊU CẦU KIỂM TRA CHÉO, KHÔNG MỞ RỘNG THÀNH AUDIT MỚI

Nhờ AI khác kiểm tra tài liệu này theo đúng snapshot, không train lại mô hình:

1. Đối chiếu số dòng/cột/missing giữa raw, checkpoint và clean; đặc biệt chênh lệch số cũ–mới.
2. Kiểm flatline/cờ thiếu/nội suy≤14 và phân biệt IQR với luật suspect; so bảy ngày nghi lỗi đã liệt kê.
3. Kiểm t→t+1, bảy ngày AQI trong ví dụ, chia tập, công thức và các mốc metric.
4. Kiểm cách diễn giải F01, L4, Holdout; không yêu cầu đóngF01 mới cho phép trình bày replay.
5. Đối chiếu báo cáo mới nhất nếu có quyền truy cập; ghi rõ phần chưa đọc được, không tự thay bằng báo cáo cũ.
6. Không xác nhận đóng góp cá nhân chỉ từ lời xưng em. Chỉ ra chỗ cần chính Tùng xác nhận hoặc tự thực hành.

Trả về ngắn: **vị trí | sai/chưa đủ bằng chứng | bằng chứng đối chiếu | câu sửa đề xuất**. Tách lỗi bắt buộc sửa khỏi gợi ý trình bày. Không viết thêm bộ script hay checklist dài, không chạy pipeline mới nếu chưa có yêu cầu.

## Ghi nhận kiểm tra chéo v1 → v1.1

Theo phản hồi AI kiểm tra chéo do người dùng cung cấp, các mốc số đã đối chiếu không phát hiện sai số; báo cáo Docs mới được đối chiếu chọn lọc sáu mốc, không phải toàn văn. Không gọi đây là chứng nhận “sạch 100%” cho tài liệu, pipeline hay dữ liệu đo. RA đã kiểm lại trực tiếp chênh số cờ CSV so output archive và dòng CI holdout nêu trên, rồi sửa truy vết nguồn. Các nội dung bên kiểm tra chéo chưa xác nhận gồm phần trăm diễn giải hệ số thời tiết, phần kiểm lại NB05, toàn văn Docs và hình dự báo; đóng góp cá nhân vẫn cần Tùng xác nhận. Không cần mở thêm vòng audit để xử lý hai chỉnh sửa nguồn này.

## Ghi nhận v1.2

Bổ sung thẻ IPO+ và kịch bản cho cả chín phần, không đổi các bảng số và kết luận đã đối chiếu ởv1.1. Phân biệt hành động của code, kiểm chứng của RA/AI khác và kiểm chứng cá nhân. Các kịch bản mới là nội dung luyện nói, chưa phải lời xác nhận Tùng đã hoàn tất những thực hành được nêu.
