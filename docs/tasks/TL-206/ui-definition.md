# Bài học video: định nghĩa UX và giao diện

Trạng thái: đã duyệt 2026-12-21. Đã dựng các bước 1–3 ở §8 (kiểm tra với mã ngày 2026-12-22); còn đi hết luồng và duyệt lần cuối. Quyết định sản phẩm nằm ở
[TL-205](../TL-205/shadowing-plan.md); file này nói người dùng trải qua những gì và màn hình trông thế nào.

## 1. Ba người dùng, ba mục tiêu

| Ai                 | Muốn gì                                            | Đo bằng                                                          |
| ------------------ | -------------------------------------------------- | ---------------------------------------------------------------- |
| Giáo viên soạn bài | Có link là có bài để giao, không phải làm từng câu | Từ dán link đến giao bài: tối đa 4 lần bấm nếu dùng nguyên gợi ý |
| Học sinh           | Mở ra là biết làm gì tiếp, dừng lúc nào cũng được  | Luôn có đúng 1 nút chính; quay lại đúng câu đang dở              |
| Giáo viên theo dõi | Biết ngay em nào cần nhắc, câu nào cả lớp yếu      | Thấy cả hai mà không cần cuộn, ở màn hình 1440×900               |

**Nguyên tắc UX**

1. **Máy làm trước, người sửa sau.** Câu chính và từ vựng được gợi ý sẵn. Giáo viên bỏ bớt hoặc thêm, không bắt đầu từ danh sách trống.
2. **Mỗi lúc một việc.** Học sinh thấy một câu, một nút chính. Các câu khác thu vào thanh tiến độ.
3. **Không mất công đã làm.** Mỗi câu xong là lưu. Bài đang soạn tự lưu nháp. Lỗi không xoá chữ đã nhập.
4. **Chờ thì nói đang làm gì và được rời đi.** Không để vòng xoay đứng một mình.
5. **Lỗi nào cũng có lối đi tiếp.** Một câu nói chuyện gì xảy ra và một nút để tiếp tục.
6. **Không chặn vì thiết bị.** Không có micro vẫn luyện được: nghe, nói, tự chấm.

## 2. Màn hình hiện tại đang yếu ở đâu

Xem trên bản mock ngày 2026-12-21, 1440 px và 375 px.

| Chỗ                    | Vấn đề                                                                              | Cách sửa                                                          |
| ---------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Tạo bài, bước 1        | Một ô nhập, hơn nửa màn hình trống                                                  | §4.2: hai cách thêm video và thư viện cạnh nhau                   |
| Tạo bài, bước 2        | Chọn 0/12 câu, cột từ vựng trống, không nghe được câu                               | §4.3: gợi ý sẵn, có trình phát                                    |
| Danh sách              | Hai cặp bài cùng một video; thiếu lớp, hạn, ngày tạo. Có lần ảnh video chỉ là ô xám | §4.1 và dữ liệu mẫu mới; tìm nguyên nhân ô xám trước khi sửa      |
| Chi tiết của giáo viên | Các cột của từng học sinh lệch nhau; không thấy câu nào khó                         | §4.4: bảng thẳng cột và khối "Câu cả lớp còn yếu"                 |
| Bài của học sinh       | Dưới video trống. "Tôi đã nói theo" chỉ là một nút bấm                              | §4.6: luyện từng câu, có ghi âm và tự chấm                        |
| Điện thoại             | Danh sách câu dài, phải cuộn khỏi video; tên trang bị cắt "Bài được gi"             | §4.6: video ghim trên, nút ghim dưới; sửa tên trang ở `AppTopBar` |

## 3. Luồng đi

```text
Giáo viên   Dán link ──► Xem lại bài (gợi ý sẵn) ──► Giao lớp ──► Theo dõi ──► Nhắc học sinh
                 └ lỗi ──► tải video hoặc file phụ đề lên ┘
Học sinh    Chuông / Bài được giao ──► Xem ──► Nói theo ──► Nghe chép ──► Kết quả ──► Ôn theo flashcard
```

## 4. Từng màn hình

Mỗi màn có: việc cần làm, bố cục, dữ liệu hiển thị, trạng thái.

### 4.1 Danh sách bài học `/studio/video-lessons`

**Việc cần làm:** tìm bài để giao lại, hoặc thấy bài nào cần để ý.

- **4 ô số:** bài học · đang giao · học sinh hoàn thành (%) · em quá hạn. Bấm ô "đang giao" hoặc "quá hạn" thì lọc danh sách.
- **Thanh công cụ:** tìm theo tên, lọc trạng thái (nháp, chưa giao, đang giao, đã hết hạn), ngôn ngữ, sắp xếp.
- **Thẻ bài:** ảnh và thời lượng; tên; kênh hoặc "Video tải lên"; ngôn ngữ; số câu chính, số từ; lớp đang giao và hạn; thanh hoàn thành "2/6 em"; ngày sửa. Menu: giao bài, sửa, tạo bản sao.
- Chưa giao thì chỗ thanh hoàn thành là nút "Giao bài", không để trống.

**Trống:** ba bước ngắn "Dán link → Xem lại → Giao lớp" và nút tạo bài.

### 4.2 Thêm video `/studio/video-lessons/new`

**Việc cần làm:** đưa video vào trong một lần dán.

```text
┌ Dán link YouTube ─────────────────────────┐ ┌ Có sẵn trong thư viện ────────────┐
│ [ link…                        ] [Tiếp tục]│ │ ảnh  Tên · kênh · ngôn ngữ · 45 câu│
│ ── hoặc ──                                 │ │ ảnh  …                             │
│ Kéo thả video hoặc file phụ đề vào đây     │ │ ảnh  …                             │
└────────────────────────────────────────────┘ └────────────────────────────────────┘
```

- Dán xong là tự kiểm tra; Enter cũng được.
- **Đang chờ:** ảnh, tên và kênh hiện trước, kèm bước đang chạy (tìm video → lấy lời thoại → tách câu). Có dòng "Bạn có thể rời trang, xong sẽ có thông báo".
- **Có sẵn trong thư viện:** vào thẳng bước xem lại.

| Lỗi                       | Người dùng thấy                                       | Lối đi tiếp                          |
| ------------------------- | ----------------------------------------------------- | ------------------------------------ |
| Link sai                  | "Link này không phải video YouTube." ngay dưới ô nhập | Sửa link                             |
| Không có phụ đề           | "Video này chưa có phụ đề."                           | Tải video hoặc file phụ đề lên       |
| Không có ngôn ngữ đã chọn | "Video có phụ đề: Anh, Tây Ban Nha."                  | Chọn một ngôn ngữ                    |
| Riêng tư hoặc đã xoá      | "Video này ở chế độ riêng tư hoặc đã bị xoá."         | Dán link khác                        |
| Cấm phát ở trang khác     | "Chủ video không cho phát ở trang khác."              | Dán link khác; không thể lưu và giao |

### 4.3 Xem lại bài (soạn và sửa)

**Việc cần làm:** kiểm tra nhanh, chỉnh vài chỗ, rồi giao.

```text
┌ Trình phát (dính khi cuộn) ┐ ┌ Lời thoại | Từ vựng (6) ────────────────────┐
│                            │ │ [Tất cả 45] [Câu chính 8] [Nên xem lại 3]    │
├ Tên bài, ngôn ngữ          ┤ │ ☑ ▶ 3:13  Of course you're ready…    [Sửa]   │
│ Chuẩn phát âm (tiếng Trung)│ │ ☐ ▶ 3:44  Nothing to worry about.  [Nên xem] │
└────────────────────────────┘ └──────────────────────────────────────────────┘
 Đã lưu nháp 09:15                                [Lưu bài]  [Lưu và giao bài]
```

- Mở ra đã có 8 câu chính và từ vựng gợi ý, ghi rõ "Gợi ý sẵn, bạn đổi được".
- Bấm một dòng thì video phát đúng câu đó. Bấm "Sửa" thì sửa ngay tại dòng, có nút gộp với câu dưới và tách câu.
- "Nên xem lại" là nhãn chữ, kèm lý do: "nghe chưa rõ" hoặc "câu quá dài". Không bắt buộc sửa.
- Từ "passion" và "passions" gộp thành một.
- Tiếng Trung: chọn phồn thể hoặc giản thể, pinyin hoặc chú âm. Chữ được chuyển đổi có nhãn "đã chuyển".
- **Sửa bài đã giao:** học sinh đang làm giữ bản cũ; bản mới dùng cho lần giao sau. Màn hình nói rõ điều này trước khi lưu.

### 4.4 Chi tiết bài `/studio/video-lessons/[id]`

**Việc cần làm:** biết ai cần nhắc và câu nào cần dạy lại.

```text
Ảnh  Tên bài                                             [Sửa] [Giao bài]
     Blender · 12:14 · Tiếng Anh · 5 câu · 6 từ · sửa 20/12
[Hoàn thành 1/5] [Đang làm 3] [Chưa mở 1] [Nghe chép TB 82%]
┌ Lớp: Saturday reading club ▾ · hạn 9/12 ──┐ ┌ Câu cả lớp còn yếu ───────────┐
│ Học sinh   Xem  Nói  Chép  Điểm  Lần cuối │ │ ▶ "Be tender to her."          │
│ Hana Kim   5/5  5/5  5/5   88%   2/12     │ │   3/4 em tự chấm Khó · chép 61%│
│ Lena       –    –    –     –     chưa mở  │ │ ▶ …                            │
│                  [Nhắc 1 em chưa mở]      │ │                                │
└────────────────────────────────────────────┘ └────────────────────────────────┘
```

- Bảng dùng cột cố định, em cần nhắc xếp trên. Nhiều lần giao thì đổi ở ô chọn lớp.
- Bấm một em mở ngăn bên: từng câu với tự chấm, điểm chép tốt nhất, số lần thử, lần cuối, kết quả đề cuối bài. Có dòng "Bản ghi âm chỉ nằm trên máy học sinh".
- "Nhắc" gửi lời nhắc có sẵn nội dung để sửa; học sinh thấy ở chuông thông báo (tính năng tin nhắn ẩn đến sau go-live).
- **Chưa giao:** khối trái là nội dung bài (câu chính và từ vựng) và nút "Giao bài", không có bảng rỗng.
- **Chưa em nào làm:** cột phải ghi "Hiện khi có ít nhất 3 em luyện xong một câu".

### 4.5 Hộp giao bài

**Việc cần làm:** giao trong một lần, ít phải chọn.

- Điền sẵn: lớp (nếu chỉ có một), mở ngay, hạn 7 ngày, đủ ba bước.
- Dòng tóm tắt đổi theo lựa chọn: "Giao 8 câu cho 6 học sinh · mỗi em khoảng 15 phút · hạn 23:00 thứ Ba 28/12". Số phút ghi là ước tính.
- Giao xong có thông báo ở góc trên phải và về trang chi tiết.

### 4.6 Học sinh làm bài `/learn/assignments/video/[id]`

**Việc cần làm:** đi từ câu đầu đến câu cuối mà không phải tự tìm bước tiếp theo.

```text
Lớp · tên bài                          hạn 23:00 9/12 · còn 2 ngày
[1 Xem ✓]──[2 Nói theo 2/5]──[3 Nghe chép]──[Đề cuối bài]
┌ Video ─────────────────────┐ ┌ Câu 3/5 ─────────────────────────────┐
│                            │ │   She is your passion!               │
│                            │ │   Phiên âm · Dịch · Tốc độ 1×        │
├ Các câu (1✓ 2✓ [3] 4 5) ───┤ │   [ ● Ghi âm câu của bạn ]           │
│ Từ trong câu: passion …    │ │   Nghe gốc · Nghe của bạn            │
└────────────────────────────┘ │   Khó · Ổn · Tốt  → sang câu sau     │
                               └───────────────────────────────────────┘
```

- **Mở bài** là vào đúng câu đang dở: "Tiếp tục từ câu 3".
- **Xem:** phát một mạch đoạn chứa câu chính và tự đánh dấu, không phải bấm từng câu.
- **Nói theo:** nghe → ghi âm → nghe lại hai bản → tự chấm. Chấm xong tự sang câu sau, có nút quay lại. Từ chối micro thì phần ghi âm thay bằng "Nói thành tiếng rồi tự chấm".
- **Nghe chép:** gõ, xem chỗ sai, thử lại hoặc sang câu sau. Giữ điểm cao nhất.
- Tốc độ 0,5–1,5×. Trên máy tính có phím tắt, ghi ngay dưới các nút.
- **Điện thoại:** video thu gọn ghim trên, một câu ở giữa, nút chính ghim dưới trong tầm ngón cái, cao ít nhất 44 px. Ô gõ không bị bàn phím che.

| Trạng thái              | Thấy gì                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------- |
| Chưa mở                 | Giờ mở, số câu, thời gian ước tính, từ vựng để xem trước                                            |
| Quá hạn, chưa xong      | Vẫn làm được, nhãn "Quá hạn"; xong thì thêm nhãn "Nộp muộn"                                         |
| Đủ các bước, đề đã đóng | Nhãn "Thiếu đề" và lý do; không còn nút làm đề                                                      |
| Video không phát được   | Nói lý do; vẫn nghe chép và xem câu bằng giọng đọc của trình duyệt; giáo viên thấy bài bị lỗi video |
| Mất mạng                | Câu vừa làm được giữ lại và gửi lại sau                                                             |

### 4.7 Hoàn thành

**Việc cần làm:** thấy mình đã làm được gì và việc tiếp theo.

- Số câu Tốt / Ổn / Khó, điểm chép trung bình, số từ đã lưu.
- "3 câu sẽ quay lại trong Ôn theo flashcard": hiện đúng 3 câu đó kèm tự chấm và điểm chép; bấm câu nào thì luyện lại câu đó.
- Tối đa 4 từ của bài, từ chưa lưu xếp trước, lưu được ngay tại đây; còn nữa thì có nút xem cả danh sách.
- Một nút chính: làm đề cuối bài nếu có, nếu không thì về bài được giao tiếp theo. Nút phụ: luyện lại câu yếu.

## 5. Quy tắc nghiệp vụ backend sẽ theo

| #   | Quy tắc                                                                                                                                                                                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Bước xong khi mọi câu chính xong: đã phát, đã tự chấm, đã chép ít nhất một lần                                                                                                                              |
| R2  | Câu tự chấm Khó, chép dưới 60%, hoặc hai lần liền chưa chắc thì thành thẻ ôn; mỗi em một thẻ cho một câu (luật của TL-215)                                                                                  |
| R3  | Bài đã giao giữ nguyên bản nội dung lúc giao                                                                                                                                                                |
| R4  | Giáo viên thấy tự chấm, điểm chép và số lần thử; không có bản ghi âm                                                                                                                                        |
| R5  | "Câu cả lớp còn yếu": từ 3 em trở lên đã luyện câu đó và ít nhất 2 em yếu, xếp theo tỉ lệ em có kết quả yếu                                                                                                 |
| R6  | Video cấm phát ở trang khác thì không giao được                                                                                                                                                             |
| R7  | Sau hạn vẫn làm được và được đánh dấu "Nộp muộn". Trễ hay không tính theo việc xong sau cùng: các bước hoặc đề cuối bài                                                                                     |
| R8  | Phiên âm nằm dưới từ, ở mọi màn hình có phiên âm                                                                                                                                                            |
| R9  | Đề cuối bài bị huỷ thì bài học không còn đòi nộp đề. Đề đã đóng mà em làm đủ các bước nhưng chưa nộp thì ghi "Thiếu đề": không tính là xong, không còn trong việc cần làm và không nằm trong danh sách nhắc |
| R10 | Học sinh vào lớp sau được nhận cả bài học video lẫn các đề còn nhận bài của lớp. Đề giao riêng cho vài em thì không                                                                                         |
| R11 | Đề thi nhận bài sau hạn cũng ghi "Nộp muộn", ở cả phía giáo viên và học sinh                                                                                                                                |
| R12 | Số đề đã nộp và số video đã xong đếm riêng. Điểm nghe chép không tính vào điểm trung bình                                                                                                                   |
| R13 | Một ngày có chấm ít nhất một câu nói theo hoặc nghe chép cũng được tính vào chuỗi ngày học. Một lượt ôn bộ đề tự soạn ở "Ôn bài" cũng được tính (2026-12-22)                                                                                              |
| R14 | Giáo viên nhắc làm đề và nhắc làm video bằng cùng một hộp; học sinh thấy ở chuông. Chỉ nhắc được khi đề đang mở, và khách làm bài qua đường dẫn không có chuông                                             |

## 6. Dữ liệu mẫu

- 6 bài, không trùng tên và ảnh: nháp, chưa giao, đang giao, đã hết hạn, video tải lên, tiếng Trung.
- Lớp của Lan Chi có em ở đủ trạng thái: xong, đang làm, chưa mở, quá hạn, nộp muộn. Có ít nhất hai câu cả lớp yếu.
- Mỗi lỗi ở §4.2 có một link mẫu để mở thử, liệt kê trong PR, không để trên màn hình.
- Chỉ dùng video có giấy phép mở và phụ đề đã công bố. Hiện có 2 video; nếu không tìm đủ thì nhiều bài dùng các đoạn khác nhau của cùng phim, tên bài ghi rõ đoạn.
- Mock không chạy nhận dạng giọng nói: video tải lên nhận lời thoại mẫu.

## 7. Lỗi cũ không được lặp lại

Lấy từ những lần bạn đã nhắc. Tôi kiểm tra từng dòng trước khi báo xong.

| Bạn đã nhắc                               | Cách kiểm tra                                                                        |
| ----------------------------------------- | ------------------------------------------------------------------------------------ |
| Thừa khoảng trống, chưa lấp đầy màn hình  | Ở 1440×900 không có vùng trống quá 1/4 khung nội dung; bố cục hai cột từ 1024 px     |
| Nhạt, thiếu dữ liệu                       | Mọi dòng dữ liệu ở §4 đều có; chỗ không có dữ liệu thì ghi lý do hoặc bước tiếp theo |
| Các mục đè nhau, lệch cột                 | Bảng dùng cột cố định; thử tên dài nhất ở 375, 768 và 1440 px                        |
| Từ ngữ cứng, lộ chi tiết kỹ thuật, lộ mã  | Theo bảng từ ở TL-203 §8; không có "mô phỏng", mã nội bộ hay tên biến                |
| Thanh màu ở cạnh thẻ, nền đen, bóng đổ    | Trạng thái dùng nhãn chữ; nền phẳng theo màu chung                                   |
| Toast sai chỗ                             | Dùng toast chung; không viết toast riêng                                             |
| Không có nút quay lại, nhảy sang khu khác | Đi hết liên kết của từng trang với đúng vai                                          |
| Trang lẻ, không cùng khung                | Mọi trang nằm trong khung chung                                                      |
| Vỡ trên điện thoại                        | 375 px không cuộn ngang; bàn phím không che ô nhập                                   |
| Chỉ chạy đường thuận                      | Mở đủ các trạng thái và lỗi ở §4, cả sáng và tối, vi/en/zh                           |

## 8. Thứ tự dựng

| Bước | Làm                                                   | Bạn xem                                  |
| ---- | ----------------------------------------------------- | ---------------------------------------- |
| 1    | Dữ liệu mẫu, §4.4 chi tiết bài, §4.6 học sinh làm bài | **Duyệt kiểu dáng và trải nghiệm ở đây** |
| 2    | §4.2, §4.3, §4.5: thêm video, xem lại, giao bài       |                                          |
| 3    | §4.1, §4.7, thẻ ôn, chuông thông báo                  |                                          |
| 4    | Đi hết luồng với vai Lan Chi và Minh Anh, theo §7     | **Duyệt lần cuối, rồi mới tới TL-207**   |

Xong khi: đi hết luồng §3 không cần hướng dẫn, đủ các dòng ở §7, và các lệnh kiểm tra của repo đều đạt.

## 9. Cần bạn chốt

1. **Sửa bài đã giao** (R3): học sinh đang làm giữ bản cũ. Đề xuất: đúng.
2. **Quá hạn** (R7): vẫn làm được và ghi "Nộp muộn". Đề xuất: đúng.
3. **Video tải lên:** dựng mock ngay để chốt trải nghiệm; backend làm ở giai đoạn sau như TL-205. Đề xuất: đúng.
