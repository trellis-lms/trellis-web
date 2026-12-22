# Nhóm từ đã lưu theo chủ đề

Trạng thái: đã duyệt; mock đã dựng ở `/learn/review/words` (`99262f7`, `206e175`, `4226b35`). Backend chưa làm.

## Quy tắc

- Một danh sách 18 chủ đề cố định, dùng chung cho mọi ngôn ngữ (`review.topics.constants.ts`).
- Chỉ từ có chủ đề. Câu vẫn thuộc về video của nó.
- Từ được xếp tự động theo từ, nghĩa và câu gốc. Không đủ rõ thì vào "chưa có chủ đề", kèm tối đa hai gợi ý.
- Chủ đề do người học chọn không bao giờ bị kết quả tự động ghi đè (`topicChoice`).
- Ôn theo chủ đề dùng cùng lịch và giới hạn mỗi ngày với các buổi ôn khác.

## Thử mô hình xếp chủ đề (2026-12-21)

195 từ kèm nghĩa và câu, 11 ngôn ngữ (en, es, vi, zh, ja, ko, ru, fr, de, pt, it): 179 từ có chủ đề, 16 từ không
thuộc chủ đề nào. Nhãn và câu do người soạn thử tự viết. Chạy trên CPU Apple M1 Pro, từng từ một.

| Mô hình                 | Giấy phép  | Đúng khi xếp hết | Từ nhiều nghĩa (13) | Để lại 20% kém chắc nhất: đúng trong số đã xếp | Thời gian mỗi từ |
| ----------------------- | ---------- | ---------------- | ------------------- | ---------------------------------------------- | ---------------- |
| `multilingual-e5-small` | MIT        | 89,4%            | 10                  | 96,0%                                          | 12 ms            |
| `multilingual-e5-base`  | MIT        | 93,3%            | 11                  | 96,7%                                          | 35 ms            |
| `Qwen3-Embedding-0.6B`  | Apache 2.0 | 97,2%            | 12                  | 100%                                           | 168 ms           |

Chỉ đưa từ mà không đưa câu gốc thì Qwen3 còn 81,6%, nên câu gốc phải được gửi kèm.

Giới hạn: bộ thử nhỏ và câu viết rõ nghĩa hơn phụ đề thật, tiếng Trung chỉ có giản thể, điểm được chỉnh theo trung
bình của chính bộ thử, và cách tốt nhất của mỗi mô hình được chọn trên cùng bộ đó. Trước khi làm backend cần thử lại
trên từ thật lấy từ phụ đề và chốt ngưỡng "chưa rõ" riêng.
